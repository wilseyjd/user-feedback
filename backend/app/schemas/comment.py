import uuid
from datetime import datetime

from pydantic import BaseModel, field_validator


class CommentCreate(BaseModel):
    body: str
    is_admin_question: bool = False

    @field_validator("body")
    @classmethod
    def body_length(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Comment body cannot be empty")
        if len(v) > 2000:
            raise ValueError("Comment must be at most 2000 characters")
        return v


class CommentUpdate(BaseModel):
    body: str

    @field_validator("body")
    @classmethod
    def body_length(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Comment body cannot be empty")
        if len(v) > 2000:
            raise ValueError("Comment must be at most 2000 characters")
        return v


class CommentAuthor(BaseModel):
    id: uuid.UUID
    display_name: str | None
    is_admin: bool

    model_config = {"from_attributes": True}


class CommentResponse(BaseModel):
    id: uuid.UUID
    feedback_item_id: uuid.UUID
    author: CommentAuthor
    body: str
    is_admin_comment: bool
    is_admin_question: bool
    edited_at: datetime | None
    created_at: datetime
    can_edit: bool = False

    model_config = {"from_attributes": True}
