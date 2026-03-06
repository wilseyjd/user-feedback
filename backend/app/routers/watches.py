"""Watch endpoints."""
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db, require_user
from app.models.user import User
from app.services import watch_service
from app.services.feedback_service import get_item_or_404
from app.services.vote_service import get_user_watched_ids

router = APIRouter(tags=["watches"])


@router.post("/feedback/{item_id}/watch", status_code=201)
async def watch_item(
    item_id: uuid.UUID,
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    item = await get_item_or_404(db, item_id)
    if item.is_archived or item.merged_into_id:
        raise HTTPException(status_code=400, detail="Cannot watch archived or merged items")
    try:
        await watch_service.watch_item(db, user, item)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"message": "Watching"}


@router.delete("/feedback/{item_id}/watch", status_code=200)
async def unwatch_item(
    item_id: uuid.UUID,
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    item = await get_item_or_404(db, item_id)
    try:
        await watch_service.unwatch_item(db, user, item)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    return {"message": "Unwatched"}


@router.get("/users/me/watches")
async def get_my_watches(
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    ids = await get_user_watched_ids(db, user.id)
    return {"watched_item_ids": [str(i) for i in ids]}
