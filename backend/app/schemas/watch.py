import uuid
from datetime import datetime

from pydantic import BaseModel


class WatchResponse(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    feedback_item_id: uuid.UUID
    created_at: datetime

    model_config = {"from_attributes": True}
