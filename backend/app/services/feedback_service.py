"""Feedback CRUD, merge, status changes, and audit log writes."""
import uuid
from datetime import datetime, timezone

from sqlalchemy import and_, desc, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.audit_log import AuditLog
from app.models.feedback_item import FeedbackItem
from app.models.user import User
from app.models.vote import Vote
from app.models.watch import Watch
from app.utils.sanitize import sanitize_markdown

TERMINAL_STATUSES = {"completed", "wont_fix"}


async def write_audit_log(
    db: AsyncSession,
    actor_id: uuid.UUID,
    action_type: str,
    target_type: str,
    target_id: uuid.UUID,
    before_value: dict | None = None,
    after_value: dict | None = None,
) -> None:
    log = AuditLog(
        actor_id=actor_id,
        action_type=action_type,
        target_type=target_type,
        target_id=target_id,
        before_value=before_value,
        after_value=after_value,
    )
    db.add(log)
    # Don't commit here; caller commits


async def get_item_or_404(db: AsyncSession, item_id: uuid.UUID) -> FeedbackItem:
    result = await db.execute(
        select(FeedbackItem)
        .options(selectinload(FeedbackItem.author), selectinload(FeedbackItem.app))
        .where(FeedbackItem.id == item_id)
    )
    item = result.scalar_one_or_none()
    if item is None:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Feedback item not found")
    return item


async def list_feedback(
    db: AsyncSession,
    app_id: uuid.UUID | None = None,
    app_slug: str | None = None,
    status: list[str] | None = None,
    category: list[str] | None = None,
    sort: str = "votes",
    page: int = 1,
    page_size: int = 20,
    include_archived: bool = False,
    current_user: User | None = None,
    my_submissions: bool = False,
    my_votes: bool = False,
    my_watches: bool = False,
) -> tuple[list[FeedbackItem], int]:
    from app.models.app import App

    query = (
        select(FeedbackItem)
        .options(selectinload(FeedbackItem.author))
        .where(FeedbackItem.merged_into_id.is_(None))
    )
    if not include_archived:
        query = query.where(FeedbackItem.is_archived.is_(False))

    if app_id:
        query = query.where(FeedbackItem.app_id == app_id)
    elif app_slug:
        query = query.join(App, App.id == FeedbackItem.app_id).where(App.slug == app_slug)

    if status:
        query = query.where(FeedbackItem.status.in_(status))
    if category:
        query = query.where(FeedbackItem.category.in_(category))

    if current_user and my_submissions:
        query = query.where(FeedbackItem.author_id == current_user.id)
    if current_user and my_votes:
        voted_ids_result = await db.execute(
            select(Vote.feedback_item_id).where(Vote.user_id == current_user.id)
        )
        voted_ids = list(voted_ids_result.scalars().all())
        query = query.where(FeedbackItem.id.in_(voted_ids))
    if current_user and my_watches:
        watched_ids_result = await db.execute(
            select(Watch.feedback_item_id).where(Watch.user_id == current_user.id)
        )
        watched_ids = list(watched_ids_result.scalars().all())
        query = query.where(FeedbackItem.id.in_(watched_ids))

    # Sort: pinned items always first, then by sort criteria
    sort_clause = {
        "votes": [desc(FeedbackItem.is_pinned), desc(FeedbackItem.vote_count), desc(FeedbackItem.created_at)],
        "newest": [desc(FeedbackItem.is_pinned), desc(FeedbackItem.created_at)],
        "updated": [desc(FeedbackItem.is_pinned), desc(FeedbackItem.updated_at)],
        "comments": [desc(FeedbackItem.is_pinned), desc(FeedbackItem.comment_count)],
    }.get(sort, [desc(FeedbackItem.is_pinned), desc(FeedbackItem.vote_count)])

    count_query = select(func.count()).select_from(query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar_one()

    query = query.order_by(*sort_clause).offset((page - 1) * page_size).limit(page_size)
    result = await db.execute(query)
    items = list(result.scalars().all())
    return items, total


async def create_feedback(
    db: AsyncSession,
    author: User,
    app_id: uuid.UUID,
    title: str,
    description: str | None,
    category: str,
) -> FeedbackItem:
    sanitized_desc = sanitize_markdown(description) if description else None
    item = FeedbackItem(
        app_id=app_id,
        author_id=author.id,
        title=title.strip(),
        description=sanitized_desc,
        category=category,
        vote_count=1,  # auto-vote
    )
    db.add(item)
    await db.flush()  # get item.id

    # Auto-vote from submitter
    vote = Vote(user_id=author.id, feedback_item_id=item.id)
    db.add(vote)
    await db.commit()
    await db.refresh(item)
    return item


async def update_feedback(
    db: AsyncSession,
    item: FeedbackItem,
    actor: User,
    **kwargs,
) -> FeedbackItem:
    before = {"status": item.status, "priority": item.priority, "title": item.title}

    old_status = item.status
    new_status = kwargs.get("status")

    for field, value in kwargs.items():
        if value is not None and hasattr(item, field):
            if field == "description" and value:
                value = sanitize_markdown(value)
            setattr(item, field, value)

    item.updated_at = datetime.now(timezone.utc)
    after = {"status": item.status, "priority": item.priority, "title": item.title}

    await write_audit_log(
        db, actor.id, "status_change" if new_status else "update",
        "feedback_item", item.id, before, after
    )
    await db.commit()
    await db.refresh(item)

    # Handle terminal status: return votes
    if new_status and new_status in TERMINAL_STATUSES and old_status != new_status:
        from app.services.vote_service import return_votes_for_item
        from app.services import email_service
        from app.config import settings
        from sqlalchemy import func as sqlfunc

        returned = await return_votes_for_item(db, item)
        item_url = f"{settings.app_url}/apps/{item.app_id}/feedback/{item.id}"
        for voter, new_balance in returned:
            if new_status == "completed":
                email_service.send_completion_celebration_email(
                    voter.email, voter.id, item.title, item_url, new_balance
                )
            else:
                email_service.send_votes_returned_email(
                    voter.email, voter.id, item.title, 1, new_balance
                )

    return item


async def merge_items(
    db: AsyncSession,
    source: FeedbackItem,
    target: FeedbackItem,
    admin: User,
) -> None:
    """Merge source into target. Source voters' votes are moved to target."""
    before = {"merged_into_id": None, "vote_count": source.vote_count}

    # Move votes from source to target (skip if user already voted on target)
    result = await db.execute(select(Vote).where(Vote.feedback_item_id == source.id))
    source_votes = result.scalars().all()

    for vote in source_votes:
        # Check if already voted on target
        existing = await db.execute(
            select(Vote).where(Vote.user_id == vote.user_id, Vote.feedback_item_id == target.id)
        )
        if existing.scalar_one_or_none() is None:
            vote.feedback_item_id = target.id
            target.vote_count = (target.vote_count or 0) + 1
        else:
            await db.delete(vote)

    source.vote_count = 0
    source.merged_into_id = target.id

    await write_audit_log(
        db, admin.id, "merge", "feedback_item", source.id,
        before, {"merged_into_id": str(target.id), "vote_count": 0}
    )
    await db.commit()


async def get_similar_items(
    db: AsyncSession, query: str, app_id: uuid.UUID, limit: int = 5
) -> list[FeedbackItem]:
    """Return items with similar titles using in-process Levenshtein."""
    from app.utils.similarity import find_similar_titles

    result = await db.execute(
        select(FeedbackItem.id, FeedbackItem.title)
        .where(
            FeedbackItem.app_id == app_id,
            FeedbackItem.merged_into_id.is_(None),
            FeedbackItem.is_archived.is_(False),
        )
    )
    candidates = [(str(row.id), row.title) for row in result]
    similar_ids = find_similar_titles(query, candidates, threshold=0.35, top_n=limit)

    if not similar_ids:
        return []

    id_uuids = [uuid.UUID(sid) for sid in similar_ids]
    result2 = await db.execute(
        select(FeedbackItem).where(FeedbackItem.id.in_(id_uuids))
    )
    return list(result2.scalars().all())
