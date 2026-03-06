import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, field_validator

CategoryType = Literal["bug", "feature_request", "enhancement"]
StatusType = Literal["backlog", "under_review", "planned", "in_progress", "completed", "wont_fix"]
PriorityType = Literal["none", "low", "medium", "high", "critical"]


class FeedbackCreate(BaseModel):
    app_id: uuid.UUID
    title: str
    description: str | None = None
    category: CategoryType

    @field_validator("title")
    @classmethod
    def title_length(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 10:
            raise ValueError("Title must be at least 10 characters")
        if len(v) > 150:
            raise ValueError("Title must be at most 150 characters")
        return v

    @field_validator("description")
    @classmethod
    def description_length(cls, v: str | None) -> str | None:
        if v and len(v) > 5000:
            raise ValueError("Description must be at most 5000 characters")
        return v


class FeedbackUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    category: CategoryType | None = None
    # Admin-only fields (enforced in route)
    status: StatusType | None = None
    priority: PriorityType | None = None
    milestone: str | None = None
    is_pinned: bool | None = None

    @field_validator("title")
    @classmethod
    def title_length(cls, v: str | None) -> str | None:
        if v is None:
            return v
        v = v.strip()
        if len(v) < 10:
            raise ValueError("Title must be at least 10 characters")
        if len(v) > 150:
            raise ValueError("Title must be at most 150 characters")
        return v

    @field_validator("milestone")
    @classmethod
    def milestone_length(cls, v: str | None) -> str | None:
        if v and len(v) > 100:
            raise ValueError("Milestone must be at most 100 characters")
        return v


class AuthorInfo(BaseModel):
    id: uuid.UUID
    display_name: str | None
    is_admin: bool

    model_config = {"from_attributes": True}


class FeedbackResponse(BaseModel):
    id: uuid.UUID
    app_id: uuid.UUID
    author: AuthorInfo
    title: str
    description: str | None
    category: str
    status: str
    priority: str
    milestone: str | None
    is_pinned: bool
    is_archived: bool
    merged_into_id: uuid.UUID | None
    vote_count: int
    watcher_count: int
    comment_count: int
    created_at: datetime
    updated_at: datetime
    # Viewer-specific (None when unauthenticated)
    user_has_voted: bool = False
    user_is_watching: bool = False

    model_config = {"from_attributes": True}


class FeedbackSimilarItem(BaseModel):
    id: uuid.UUID
    title: str
    vote_count: int
    status: str
