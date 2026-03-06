"""Vote endpoints."""
import uuid
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db, require_user
from app.models.user import User
from app.schemas.vote import VoteBalanceResponse
from app.services import vote_service
from app.services.auth_service import get_vote_balance
from app.services.feedback_service import get_item_or_404

router = APIRouter(tags=["votes"])


@router.post("/feedback/{item_id}/vote", status_code=201)
async def cast_vote(
    item_id: uuid.UUID,
    background_tasks: BackgroundTasks,
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    item = await get_item_or_404(db, item_id)
    if item.is_archived or item.merged_into_id:
        raise HTTPException(status_code=400, detail="Cannot vote on archived or merged items")

    try:
        await vote_service.cast_vote(db, user, item)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    # Check traction alert
    if item.traction_alert_sent and item.vote_count >= 5:
        from app.services import email_service
        from app.config import settings
        from sqlalchemy import select
        from app.models.user import User as UserModel
        result = await db.execute(select(UserModel).where(UserModel.id == item.author_id))
        submitter = result.scalar_one_or_none()
        if submitter and not submitter.is_deleted:
            item_url = f"{settings.app_url}/apps/{item.app_id}/feedback/{item.id}"
            background_tasks.add_task(
                email_service.send_traction_alert_email,
                submitter.email, submitter.id, item.title, item_url, item.vote_count
            )

    balance = await get_vote_balance(db, user)
    return {"message": "Vote cast", "votes_available": balance}


@router.delete("/feedback/{item_id}/vote", status_code=200)
async def retract_vote(
    item_id: uuid.UUID,
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    item = await get_item_or_404(db, item_id)
    try:
        await vote_service.retract_vote(db, user, item)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    balance = await get_vote_balance(db, user)
    return {"message": "Vote retracted", "votes_available": balance}


@router.get("/users/me/votes")
async def get_my_votes(
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    ids = await vote_service.get_user_voted_ids(db, user.id)
    return {"voted_item_ids": [str(i) for i in ids]}


@router.get("/users/me/vote-balance", response_model=VoteBalanceResponse)
async def get_vote_balance_endpoint(
    user: Annotated[User, Depends(require_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    from sqlalchemy import func, select
    from app.models.vote import Vote
    result = await db.execute(select(func.count(Vote.id)).where(Vote.user_id == user.id))
    votes_used = result.scalar_one()
    return VoteBalanceResponse(
        total_votes_allocated=user.total_votes_allocated,
        votes_used=votes_used,
        votes_available=user.total_votes_allocated - votes_used,
    )
