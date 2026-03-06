"""Auth endpoints: magic link request/verify, logout, me, account deletion."""
import uuid
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db, get_current_user, require_user
from app.models.user import User
from app.models.vote import Vote
from app.schemas.auth import (
    MagicLinkRequest, MagicLinkVerify, NotificationPreferences, TokenResponse, UserResponse
)
from app.services import auth_service, email_service

router = APIRouter(prefix="/auth", tags=["auth"])


@router.post("/magic-link/request", status_code=status.HTTP_202_ACCEPTED)
async def request_magic_link(
    body: MagicLinkRequest,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Send a magic link to the provided email address."""
    ip = request.client.host if request.client else None
    raw_token = await auth_service.create_magic_link_token(db, body.email, ip)
    background_tasks.add_task(email_service.send_magic_link, body.email, raw_token)
    # Always return 202 regardless of whether email exists (prevent enumeration)
    return {"message": "If this email is valid, a sign-in link has been sent."}


@router.post("/magic-link/verify", response_model=TokenResponse)
async def verify_magic_link(
    body: MagicLinkVerify,
    background_tasks: BackgroundTasks,
    db: Annotated[AsyncSession, Depends(get_db)],
):
    token_record = await auth_service.verify_magic_link_token(db, body.token)
    if token_record is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid, expired, or already-used token",
        )

    user, is_new = await auth_service.get_or_create_user(db, token_record.email)
    jwt = auth_service.create_jwt(user)

    if is_new:
        background_tasks.add_task(
            email_service.send_welcome_email,
            user.email,
            user.id,
            user.total_votes_allocated,
        )

    return TokenResponse(access_token=jwt, is_new_user=is_new)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
async def logout(
    request: Request,
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    auth_header = request.headers.get("Authorization", "")
    if auth_header.startswith("Bearer "):
        token = auth_header[7:]
        await auth_service.blocklist_token(db, token, user.id)


@router.get("/me", response_model=UserResponse)
async def get_me(
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    votes_used_result = await db.execute(
        select(func.count(Vote.id)).where(Vote.user_id == user.id)
    )
    votes_used = votes_used_result.scalar_one()
    votes_available = user.total_votes_allocated - votes_used

    return UserResponse(
        id=user.id,
        email=user.email,
        display_name=user.display_name,
        is_admin=user.is_admin,
        total_votes_allocated=user.total_votes_allocated,
        votes_available=votes_available,
        notifications_enabled=user.notifications_enabled,
        comment_notifications=user.comment_notifications,
        created_at=user.created_at,
    )


@router.delete("/me", status_code=status.HTTP_204_NO_CONTENT)
async def delete_account(
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Anonymize account (GDPR erasure). Votes and comments remain attributed to 'Deleted User'."""
    user.email = f"deleted_{user.id}@deleted.invalid"
    user.display_name = "Deleted User"
    user.is_deleted = True
    user.notifications_enabled = False
    await db.commit()


@router.patch("/me/notifications", response_model=UserResponse)
async def update_notifications(
    body: NotificationPreferences,
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    if body.notifications_enabled is not None:
        user.notifications_enabled = body.notifications_enabled
    if body.comment_notifications is not None:
        user.comment_notifications = body.comment_notifications
    await db.commit()
    await db.refresh(user)

    from sqlalchemy import func
    votes_used_result = await db.execute(
        select(func.count(Vote.id)).where(Vote.user_id == user.id)
    )
    votes_used = votes_used_result.scalar_one()
    return UserResponse(
        id=user.id, email=user.email, display_name=user.display_name,
        is_admin=user.is_admin, total_votes_allocated=user.total_votes_allocated,
        votes_available=user.total_votes_allocated - votes_used,
        notifications_enabled=user.notifications_enabled,
        comment_notifications=user.comment_notifications,
        created_at=user.created_at,
    )


@router.get("/me/export")
async def export_my_data(
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """GDPR data portability — export all user data as JSON."""
    from app.models.comment import Comment
    from app.models.feedback_item import FeedbackItem
    from app.models.watch import Watch
    import json

    submissions_result = await db.execute(
        select(FeedbackItem).where(FeedbackItem.author_id == user.id)
    )
    votes_result = await db.execute(
        select(Vote).where(Vote.user_id == user.id)
    )
    watches_result = await db.execute(
        select(Watch).where(Watch.user_id == user.id)
    )
    comments_result = await db.execute(
        select(Comment).where(Comment.author_id == user.id)
    )

    return {
        "user": {"id": str(user.id), "display_name": user.display_name, "created_at": user.created_at.isoformat()},
        "submissions": [{"id": str(i.id), "title": i.title, "created_at": i.created_at.isoformat()} for i in submissions_result.scalars()],
        "votes": [{"feedback_item_id": str(v.feedback_item_id), "created_at": v.created_at.isoformat()} for v in votes_result.scalars()],
        "watches": [{"feedback_item_id": str(w.feedback_item_id), "created_at": w.created_at.isoformat()} for w in watches_result.scalars()],
        "comments": [{"id": str(c.id), "body": c.body, "created_at": c.created_at.isoformat()} for c in comments_result.scalars()],
    }
