import uuid
from datetime import datetime

from pydantic import BaseModel


class VoteResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    feedback_item_id: uuid.UUID
    created_at: datetime

    model_config = {"from_attributes": True}


class VoteBalanceResponse(BaseModel):
    total_votes_allocated: int
    votes_used: int
    votes_available: int
