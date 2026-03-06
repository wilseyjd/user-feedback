"""Comment endpoints."""
import uuid
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.dependencies import get_db, get_current_user, require_user
from app.models.comment import Comment
from app.models.feedback_item import FeedbackItem
from app.models.user import User
from app.schemas.comment import CommentCreate, CommentResponse, CommentUpdate
from app.services import notification_service
from app.services.feedback_service import get_item_or_404

router = APIRouter(tags=["comments"])

EDIT_WINDOW_MINUTES = 10


def _can_edit(comment: Comment, user: User | None) -> bool:
    if user is None:
        return False
    if user.is_admin:
        return True
    if comment.author_id != user.id:
        return False
    return datetime.now(timezone.utc) - comment.created_at < timedelta(minutes=EDIT_WINDOW_MINUTES)


def _to_response(comment: Comment, user: User | None) -> CommentResponse:
    return CommentResponse(
        id=comment.id,
        feedback_item_id=comment.feedback_item_id,
        author=comment.author,
        body=comment.body,
        is_admin_comment=comment.is_admin_comment,
        is_admin_question=comment.is_admin_question,
        edited_at=comment.edited_at,
        created_at=comment.created_at,
        can_edit=_can_edit(comment, user),
    )


@router.get("/feedback/{item_id}/comments", response_model=list[CommentResponse])
async def list_comments(
    item_id: uuid.UUID,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User | None, Depends(get_current_user)],
):
    result = await db.execute(
        select(Comment)
        .options(selectinload(Comment.author))
        .where(Comment.feedback_item_id == item_id)
        .order_by(Comment.created_at)
    )
    comments = result.scalars().all()
    return [_to_response(c, current_user) for c in comments]


@router.post("/feedback/{item_id}/comments", response_model=CommentResponse, status_code=201)
async def create_comment(
    item_id: uuid.UUID,
    body: CommentCreate,
    background_tasks: BackgroundTasks,
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    item = await get_item_or_404(db, item_id)
    if item.is_archived or item.merged_into_id:
        raise HTTPException(status_code=400, detail="Cannot comment on archived or merged items")

    comment = Comment(
        feedback_item_id=item_id,
        author_id=user.id,
        body=body.body,
        is_admin_comment=user.is_admin,
        is_admin_question=body.is_admin_question if user.is_admin else False,
    )
    db.add(comment)
    item.comment_count = (item.comment_count or 0) + 1
    await db.commit()

    # Reload with author
    result = await db.execute(
        select(Comment).options(selectinload(Comment.author)).where(Comment.id == comment.id)
    )
    comment = result.scalar_one()

    # Notify submitter
    submitter_result = await db.execute(select(User).where(User.id == item.author_id))
    submitter = submitter_result.scalar_one()
    background_tasks.add_task(
        notification_service.notify_comment_added, db, item, user, submitter
    )

    return _to_response(comment, user)


@router.patch("/comments/{comment_id}", response_model=CommentResponse)
async def update_comment(
    comment_id: uuid.UUID,
    body: CommentUpdate,
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    result = await db.execute(
        select(Comment).options(selectinload(Comment.author)).where(Comment.id == comment_id)
    )
    comment = result.scalar_one_or_none()
    if comment is None:
        raise HTTPException(status_code=404, detail="Comment not found")
    if not _can_edit(comment, user):
        raise HTTPException(status_code=403, detail="Cannot edit this comment")

    comment.body = body.body
    comment.edited_at = datetime.now(timezone.utc)
    await db.commit()
    await db.refresh(comment)

    result = await db.execute(
        select(Comment).options(selectinload(Comment.author)).where(Comment.id == comment.id)
    )
    comment = result.scalar_one()
    return _to_response(comment, user)


@router.delete("/comments/{comment_id}", status_code=204)
async def delete_comment(
    comment_id: uuid.UUID,
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    result = await db.execute(select(Comment).where(Comment.id == comment_id))
    comment = result.scalar_one_or_none()
    if comment is None:
        raise HTTPException(status_code=404, detail="Comment not found")
    if not user.is_admin and comment.author_id != user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    # Decrement count
    item_result = await db.execute(select(FeedbackItem).where(FeedbackItem.id == comment.feedback_item_id))
    item = item_result.scalar_one_or_none()
    if item:
        item.comment_count = max(0, (item.comment_count or 1) - 1)

    await db.delete(comment)
    await db.commit()
