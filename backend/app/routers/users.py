"""User management (admin) endpoints."""
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db, require_admin
from app.models.user import User
from app.schemas.auth import UserResponse

router = APIRouter(prefix="/admin/users", tags=["admin"])


class UserAdminUpdate(BaseModel):
    total_votes_allocated: int | None = None
    is_admin: bool | None = None


@router.get("", response_model=list[UserResponse])
async def list_users(
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    from sqlalchemy import func
    from app.models.vote import Vote
    result = await db.execute(
        select(User).where(User.is_deleted.is_(False)).order_by(User.created_at.desc())
    )
    users = list(result.scalars().all())

    responses = []
    for u in users:
        votes_result = await db.execute(select(func.count(Vote.id)).where(Vote.user_id == u.id))
        votes_used = votes_result.scalar_one()
        responses.append(UserResponse(
            id=u.id, email=u.email, display_name=u.display_name,
            is_admin=u.is_admin, total_votes_allocated=u.total_votes_allocated,
            votes_available=u.total_votes_allocated - votes_used,
            notifications_enabled=u.notifications_enabled,
            comment_notifications=u.comment_notifications,
            created_at=u.created_at,
        ))
    return responses


@router.patch("/{user_id}", response_model=UserResponse)
async def update_user(
    user_id: uuid.UUID,
    body: UserAdminUpdate,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    from sqlalchemy import func
    from app.models.vote import Vote
    from app.services.feedback_service import write_audit_log

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")

    before = {"is_admin": user.is_admin, "total_votes_allocated": user.total_votes_allocated}
    if body.total_votes_allocated is not None:
        user.total_votes_allocated = body.total_votes_allocated
    if body.is_admin is not None:
        user.is_admin = body.is_admin

    after = {"is_admin": user.is_admin, "total_votes_allocated": user.total_votes_allocated}
    await write_audit_log(db, admin.id, "user_role_change", "user", user.id, before, after)
    await db.commit()
    await db.refresh(user)

    votes_result = await db.execute(select(func.count(Vote.id)).where(Vote.user_id == user.id))
    votes_used = votes_result.scalar_one()
    return UserResponse(
        id=user.id, email=user.email, display_name=user.display_name,
        is_admin=user.is_admin, total_votes_allocated=user.total_votes_allocated,
        votes_available=user.total_votes_allocated - votes_used,
        notifications_enabled=user.notifications_enabled,
        comment_notifications=user.comment_notifications,
        created_at=user.created_at,
    )
