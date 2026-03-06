"""Feedback item endpoints."""
import uuid
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db, get_current_user, require_admin, require_user
from app.models.feedback_item import FeedbackItem
from app.models.user import User
from app.models.vote import Vote
from app.models.watch import Watch
from app.schemas.feedback import (
    FeedbackCreate, FeedbackResponse, FeedbackSimilarItem, FeedbackUpdate
)
from app.services import feedback_service, notification_service
from app.utils.pagination import PaginatedResponse

router = APIRouter(prefix="/feedback", tags=["feedback"])


def _enrich(item: FeedbackItem, user: User | None, voted_ids: set, watched_ids: set) -> FeedbackResponse:
    return FeedbackResponse(
        id=item.id,
        app_id=item.app_id,
        author=item.author,
        title=item.title,
        description=item.description,
        category=item.category,
        status=item.status,
        priority=item.priority,
        milestone=item.milestone,
        is_pinned=item.is_pinned,
        is_archived=item.is_archived,
        merged_into_id=item.merged_into_id,
        vote_count=item.vote_count,
        watcher_count=item.watcher_count,
        comment_count=item.comment_count,
        created_at=item.created_at,
        updated_at=item.updated_at,
        user_has_voted=item.id in voted_ids,
        user_is_watching=item.id in watched_ids,
    )


@router.get("", response_model=PaginatedResponse[FeedbackResponse])
async def list_feedback(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User | None, Depends(get_current_user)],
    app_slug: str | None = None,
    app_id: uuid.UUID | None = None,
    status: list[str] | None = Query(default=None),
    category: list[str] | None = Query(default=None),
    sort: str = "votes",
    page: int = 1,
    page_size: int = 20,
    my_submissions: bool = False,
    my_votes: bool = False,
    my_watches: bool = False,
    recent_updates: bool = False,
):
    page_size = min(page_size, 50)

    if recent_updates:
        from datetime import datetime, timedelta, timezone
        from sqlalchemy import desc
        week_ago = datetime.now(timezone.utc) - timedelta(days=7)
        from sqlalchemy import select as sa_select
        items_q = (
            sa_select(FeedbackItem)
            .where(
                FeedbackItem.updated_at >= week_ago,
                FeedbackItem.merged_into_id.is_(None),
                FeedbackItem.is_archived.is_(False),
            )
            .order_by(desc(FeedbackItem.updated_at))
            .offset((page - 1) * page_size).limit(page_size)
        )
        if app_id:
            items_q = items_q.where(FeedbackItem.app_id == app_id)
        result = await db.execute(items_q)
        items = list(result.scalars().all())
        total = len(items)
    else:
        items, total = await feedback_service.list_feedback(
            db, app_id=app_id, app_slug=app_slug, status=status, category=category,
            sort=sort, page=page, page_size=page_size, current_user=current_user,
            my_submissions=my_submissions, my_votes=my_votes, my_watches=my_watches,
        )

    voted_ids: set = set()
    watched_ids: set = set()
    if current_user:
        from app.services.vote_service import get_user_voted_ids, get_user_watched_ids
        voted_ids = set(await get_user_voted_ids(db, current_user.id))
        watched_ids = set(await get_user_watched_ids(db, current_user.id))

    import math
    return PaginatedResponse(
        items=[_enrich(i, current_user, voted_ids, watched_ids) for i in items],
        total=total,
        page=page,
        page_size=page_size,
        pages=math.ceil(total / page_size) if total else 1,
    )


@router.get("/similar", response_model=list[FeedbackSimilarItem])
async def get_similar(
    q: str,
    app_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    if len(q) < 5:
        return []
    items = await feedback_service.get_similar_items(db, q, app_id)
    return [
        FeedbackSimilarItem(id=i.id, title=i.title, vote_count=i.vote_count, status=i.status)
        for i in items
    ]


@router.get("/{item_id}", response_model=FeedbackResponse)
async def get_feedback(
    item_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User | None, Depends(get_current_user)],
):
    item = await feedback_service.get_item_or_404(db, item_id)

    voted_ids: set = set()
    watched_ids: set = set()
    if current_user:
        from app.services.vote_service import get_user_voted_ids, get_user_watched_ids
        voted_ids = set(await get_user_voted_ids(db, current_user.id))
        watched_ids = set(await get_user_watched_ids(db, current_user.id))

    return _enrich(item, current_user, voted_ids, watched_ids)


@router.post("", response_model=FeedbackResponse, status_code=status.HTTP_201_CREATED)
async def create_feedback(
    body: FeedbackCreate,
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    from app.models.app import App
    app_result = await db.execute(select(App).where(App.id == body.app_id, App.is_active.is_(True)))
    app = app_result.scalar_one_or_none()
    if app is None:
        raise HTTPException(status_code=404, detail="App not found")

    item = await feedback_service.create_feedback(
        db, user, body.app_id, body.title, body.description, body.category
    )
    await db.refresh(item)
    # Load author relationship
    from sqlalchemy.orm import selectinload
    result = await db.execute(
        select(FeedbackItem).options(selectinload(FeedbackItem.author))
        .where(FeedbackItem.id == item.id)
    )
    item = result.scalar_one()
    return _enrich(item, user, {item.id}, set())


@router.patch("/{item_id}", response_model=FeedbackResponse)
async def update_feedback(
    item_id: uuid.UUID,
    body: FeedbackUpdate,
    background_tasks: BackgroundTasks,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(require_user)],
):
    item = await feedback_service.get_item_or_404(db, item_id)

    is_admin = current_user.is_admin
    is_author = item.author_id == current_user.id
    editable_statuses = {"backlog", "under_review"}

    if not is_admin:
        if not is_author:
            raise HTTPException(status_code=403, detail="Not authorized to edit this item")
        if item.status not in editable_statuses:
            raise HTTPException(status_code=400, detail="Item cannot be edited in its current status")
        # Non-admins can only edit title, description, category
        allowed = {"title", "description", "category"}
        update_data = {k: v for k, v in body.model_dump(exclude_unset=True).items() if k in allowed}
    else:
        update_data = body.model_dump(exclude_unset=True)

    old_status = item.status
    new_status = update_data.get("status")

    # Load submitter for notifications
    submitter_result = await db.execute(select(User).where(User.id == item.author_id))
    submitter = submitter_result.scalar_one()

    updated_item = await feedback_service.update_feedback(db, item, current_user, **update_data)

    if new_status and new_status != old_status:
        background_tasks.add_task(
            notification_service.notify_status_change,
            db, updated_item, old_status, new_status, submitter
        )

    from app.services.vote_service import get_user_voted_ids, get_user_watched_ids
    voted_ids = set(await get_user_voted_ids(db, current_user.id))
    watched_ids = set(await get_user_watched_ids(db, current_user.id))
    return _enrich(updated_item, current_user, voted_ids, watched_ids)


@router.post("/{item_id}/pin", response_model=FeedbackResponse)
async def pin_item(
    item_id: uuid.UUID,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    item = await feedback_service.get_item_or_404(db, item_id)
    item.is_pinned = True
    await db.commit()
    await db.refresh(item)
    return _enrich(item, admin, set(), set())


@router.delete("/{item_id}/pin", response_model=FeedbackResponse)
async def unpin_item(
    item_id: uuid.UUID,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    item = await feedback_service.get_item_or_404(db, item_id)
    item.is_pinned = False
    await db.commit()
    await db.refresh(item)
    return _enrich(item, admin, set(), set())


@router.post("/{item_id}/merge")
async def merge_items(
    item_id: uuid.UUID,
    target_id: uuid.UUID,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    source = await feedback_service.get_item_or_404(db, item_id)
    target = await feedback_service.get_item_or_404(db, target_id)
    if source.id == target.id:
        raise HTTPException(status_code=400, detail="Cannot merge item into itself")
    await feedback_service.merge_items(db, source, target, admin)
    return {"message": "Merged successfully", "source_id": str(source.id), "target_id": str(target.id)}


@router.post("/{item_id}/archive")
async def archive_item(
    item_id: uuid.UUID,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    item = await feedback_service.get_item_or_404(db, item_id)
    item.is_archived = True
    from app.services.feedback_service import write_audit_log
    await write_audit_log(db, admin.id, "archive", "feedback_item", item.id)
    await db.commit()
    return {"message": "Archived"}
