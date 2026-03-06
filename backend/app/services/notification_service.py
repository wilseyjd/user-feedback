"""Collect recipients, deduplicate, and dispatch notification emails."""
import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.feedback_item import FeedbackItem
from app.models.user import User
from app.models.vote import Vote
from app.models.watch import Watch
from app import services  # avoid circular imports at module level


async def _get_voters(db: AsyncSession, item_id: uuid.UUID) -> list[User]:
    result = await db.execute(
        select(User)
        .join(Vote, Vote.user_id == User.id)
        .where(Vote.feedback_item_id == item_id, User.is_deleted.is_(False))
    )
    return list(result.scalars().all())


async def _get_watchers(db: AsyncSession, item_id: uuid.UUID) -> list[User]:
    result = await db.execute(
        select(User)
        .join(Watch, Watch.user_id == User.id)
        .where(Watch.feedback_item_id == item_id, User.is_deleted.is_(False))
    )
    return list(result.scalars().all())


async def notify_status_change(
    db: AsyncSession,
    item: FeedbackItem,
    old_status: str,
    new_status: str,
    submitter: User,
    admin_comment: str | None = None,
) -> None:
    """Send status change emails to submitter, voters, and watchers."""
    from app.services import email_service

    item_url = f"{__import__('app.config', fromlist=['settings']).settings.app_url}/apps/{item.app_id}/feedback/{item.id}"

    voters = await _get_voters(db, item.id)
    watchers = await _get_watchers(db, item.id)

    # Deduplicate by user_id; submitter always gets notified
    notified: set[uuid.UUID] = set()

    # Always notify submitter
    if not submitter.is_deleted:
        email_service.send_status_change_email(
            submitter.email, submitter.id, item.title,
            item_url, old_status, new_status, admin_comment
        )
        notified.add(submitter.id)

    for user in voters:
        if user.id in notified:
            continue
        if user.notifications_enabled:
            email_service.send_status_change_email(
                user.email, user.id, item.title,
                item_url, old_status, new_status, admin_comment
            )
        notified.add(user.id)

    for user in watchers:
        if user.id in notified:
            continue
        if user.notifications_enabled:
            email_service.send_status_change_email(
                user.email, user.id, item.title,
                item_url, old_status, new_status, admin_comment
            )
        notified.add(user.id)


async def notify_comment_added(
    db: AsyncSession,
    item: FeedbackItem,
    commenter: User,
    submitter: User,
) -> None:
    from app.services import email_service
    from app.config import settings

    item_url = f"{settings.app_url}/apps/{item.app_id}/feedback/{item.id}"
    commenter_name = commenter.display_name or "Someone"

    voters = await _get_voters(db, item.id)
    watchers = await _get_watchers(db, item.id)

    notified: set[uuid.UUID] = {commenter.id}  # don't notify the commenter themselves

    if not submitter.is_deleted and submitter.id not in notified and submitter.comment_notifications:
        email_service.send_comment_notification_email(
            submitter.email, submitter.id, item.title, item_url, commenter_name
        )
        notified.add(submitter.id)

    for user in voters + watchers:
        if user.id in notified:
            continue
        if user.notifications_enabled and user.comment_notifications:
            email_service.send_comment_notification_email(
                user.email, user.id, item.title, item_url, commenter_name
            )
        notified.add(user.id)
