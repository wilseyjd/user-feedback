import uuid
from datetime import datetime

from pydantic import BaseModel, field_validator

from app.utils.sanitize import validate_https_url


class AppCreate(BaseModel):
    name: str
    slug: str
    description: str | None = None
    icon_url: str | None = None

    @field_validator("slug")
    @classmethod
    def slug_valid(cls, v: str) -> str:
        import re
        if not re.match(r"^[a-z0-9-]+$", v):
            raise ValueError("Slug must contain only lowercase letters, numbers, and hyphens")
        return v

    @field_validator("icon_url")
    @classmethod
    def icon_url_https(cls, v: str | None) -> str | None:
        return validate_https_url(v)


class AppUpdate(BaseModel):
    name: str | None = None
    description: str | None = None
    icon_url: str | None = None

    @field_validator("icon_url")
    @classmethod
    def icon_url_https(cls, v: str | None) -> str | None:
        return validate_https_url(v)


class AppResponse(BaseModel):
    id: uuid.UUID
    name: str
    slug: str
    description: str | None
    icon_url: str | None
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}
