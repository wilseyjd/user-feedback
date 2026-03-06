import uuid
from datetime import datetime

from pydantic import BaseModel, EmailStr, field_validator


class MagicLinkRequest(BaseModel):
    email: EmailStr


class MagicLinkVerify(BaseModel):
    token: str

    @field_validator("token")
    @classmethod
    def token_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Token cannot be empty")
        return v.strip()


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    is_new_user: bool = False


class UserResponse(BaseModel):
    id: uuid.UUID
    email: str
    display_name: str | None
    is_admin: bool
    total_votes_allocated: int
    votes_available: int
    notifications_enabled: bool
    comment_notifications: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class NotificationPreferences(BaseModel):
    notifications_enabled: bool | None = None
    comment_notifications: bool | None = None
