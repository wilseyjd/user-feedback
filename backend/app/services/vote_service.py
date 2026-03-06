"""Vote casting, retraction, and vote-return on terminal status."""
import uuid

from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.feedback_item import FeedbackItem
from app.models.user import User
from app.models.vote import Vote
from app.models.watch import Watch

RETRACTABLE_STATUSES = {"backlog", "under_review", "planned"}
TERMINAL_STATUSES = {"completed", "wont_fix"}


async def get_votes_used(db: AsyncSession, user_id: uuid.UUID) -> int:
    result = await db.execute(select(func.count(Vote.id)).where(Vote.user_id == user_id))
    return result.scalar_one()


async def cast_vote(
    db: AsyncSession, user: User, item: FeedbackItem
) -> Vote:
    """Cast a vote. Raises ValueError on business rule violations."""
    votes_used = await get_votes_used(db, user.id)
    if votes_used >= user.total_votes_allocated:
        raise ValueError("No votes remaining")

    vote = Vote(user_id=user.id, feedback_item_id=item.id)
    db.add(vote)
    try:
        item.vote_count = (item.vote_count or 0) + 1
        await db.commit()
        await db.refresh(item)
    except IntegrityError:
        await db.rollback()
        raise ValueError("Already voted on this item")

    # Check traction alert threshold
    from app.config import settings
    if (
        item.vote_count >= settings.traction_vote_threshold
        and not item.traction_alert_sent
    ):
        item.traction_alert_sent = True
        await db.commit()
        # Caller responsible for sending email asynchronously

    return vote


async def retract_vote(
    db: AsyncSession, user: User, item: FeedbackItem
) -> None:
    """Retract a vote. Raises ValueError if not allowed."""
    if item.status not in RETRACTABLE_STATUSES:
        raise ValueError(f"Cannot retract vote on item with status '{item.status}'")

    result = await db.execute(
        select(Vote).where(Vote.user_id == user.id, Vote.feedback_item_id == item.id)
    )
    vote = result.scalar_one_or_none()
    if vote is None:
        raise ValueError("No vote to retract")

    await db.delete(vote)
    item.vote_count = max(0, (item.vote_count or 1) - 1)
    await db.commit()


async def return_votes_for_item(
    db: AsyncSession, item: FeedbackItem
) -> list[tuple[User, int]]:
    """Return votes to all voters of a terminal-status item.

    Returns list of (user, new_balance) for notification purposes.
    """
    result = await db.execute(
        select(Vote).where(Vote.feedback_item_id == item.id)
    )
    votes = result.scalars().all()

    returned_users = []
    for vote in votes:
        result2 = await db.execute(select(User).where(User.id == vote.user_id))
        voter = result2.scalar_one_or_none()
        if voter:
            await db.delete(vote)
            votes_used = await get_votes_used(db, voter.id)
            new_balance = voter.total_votes_allocated - (votes_used - 1)  # -1 for this deleted vote
            returned_users.append((voter, new_balance))

    item.vote_count = 0
    await db.commit()
    return returned_users


async def get_user_voted_ids(db: AsyncSession, user_id: uuid.UUID) -> list[uuid.UUID]:
    result = await db.execute(select(Vote.feedback_item_id).where(Vote.user_id == user_id))
    return list(result.scalars().all())


async def get_user_watched_ids(db: AsyncSession, user_id: uuid.UUID) -> list[uuid.UUID]:
    result = await db.execute(select(Watch.feedback_item_id).where(Watch.user_id == user_id))
    return list(result.scalars().all())
