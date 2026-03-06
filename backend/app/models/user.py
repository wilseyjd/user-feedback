import uuid
from datetime import datetime

from sqlalchemy import Boolean, Integer, Text, func
from sqlalchemy.dialects.postgresql import TIMESTAMP, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


class User(Base):
    __tablename__ = "users"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    email: Mapped[str] = mapped_column(Text, unique=True, nullable=False, index=True)
    display_name: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_deleted: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    total_votes_allocated: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    notifications_enabled: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    comment_notifications: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    traction_alert_sent_items: Mapped[list[str]] = mapped_column(
        # store as comma-separated UUIDs; lightweight for MVP
        Text, default="", nullable=False
    )
    created_at: Mapped[datetime] = mapped_column(
        TIMESTAMP(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        TIMESTAMP(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    votes: Mapped[list["Vote"]] = relationship("Vote", back_populates="user", lazy="select")  # noqa: F821
    watches: Mapped[list["Watch"]] = relationship("Watch", back_populates="user", lazy="select")  # noqa: F821
    comments: Mapped[list["Comment"]] = relationship("Comment", back_populates="author", lazy="select")  # noqa: F821
