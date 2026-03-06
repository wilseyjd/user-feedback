import uuid
from datetime import datetime

from sqlalchemy import Boolean, Enum, ForeignKey, Integer, Text, func
from sqlalchemy.dialects.postgresql import TIMESTAMP, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base

CategoryEnum = Enum("bug", "feature_request", "enhancement", name="category_enum")
StatusEnum = Enum(
    "backlog", "under_review", "planned", "in_progress", "completed", "wont_fix",
    name="status_enum"
)
PriorityEnum = Enum("none", "low", "medium", "high", "critical", name="priority_enum")


class FeedbackItem(Base):
    __tablename__ = "feedback_items"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    app_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("apps.id", ondelete="CASCADE"), nullable=False, index=True
    )
    author_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id"), nullable=False
    )
    title: Mapped[str] = mapped_column(Text, nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    category: Mapped[str] = mapped_column(
        Enum("bug", "feature_request", "enhancement", name="category_enum", create_type=False),
        nullable=False
    )
    status: Mapped[str] = mapped_column(
        Enum(
            "backlog", "under_review", "planned", "in_progress", "completed", "wont_fix",
            name="status_enum", create_type=False
        ),
        default="backlog", nullable=False, index=True
    )
    priority: Mapped[str] = mapped_column(
        Enum("none", "low", "medium", "high", "critical", name="priority_enum", create_type=False),
        default="none", nullable=False
    )
    milestone: Mapped[str | None] = mapped_column(Text, nullable=True)
    is_pinned: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_archived: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    merged_into_id: Mapped[uuid.UUID | None] = mapped_column(
        UUID(as_uuid=True), ForeignKey("feedback_items.id"), nullable=True
    )
    vote_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    watcher_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    comment_count: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    traction_alert_sent: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        TIMESTAMP(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        TIMESTAMP(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    # Relationships
    app: Mapped["App"] = relationship("App", back_populates="feedback_items")  # noqa: F821
    author: Mapped["User"] = relationship("User", foreign_keys=[author_id])  # noqa: F821
    votes: Mapped[list["Vote"]] = relationship(  # noqa: F821
        "Vote", back_populates="feedback_item", lazy="select"
    )
    watches: Mapped[list["Watch"]] = relationship(  # noqa: F821
        "Watch", back_populates="feedback_item", lazy="select"
    )
    comments: Mapped[list["Comment"]] = relationship(  # noqa: F821
        "Comment", back_populates="feedback_item", lazy="select"
    )
    merged_into: Mapped["FeedbackItem | None"] = relationship(
        "FeedbackItem", remote_side="FeedbackItem.id", foreign_keys=[merged_into_id]
    )
