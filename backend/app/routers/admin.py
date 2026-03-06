"""Admin dashboard endpoints."""
from datetime import datetime, timedelta, timezone
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from sqlalchemy import desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db, require_admin
from app.models.app import App
from app.models.audit_log import AuditLog
from app.models.comment import Comment
from app.models.feedback_item import FeedbackItem
from app.models.user import User
from app.models.vote import Vote
from app.utils.pagination import PaginatedResponse

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/stats")
async def get_stats(
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Aggregate stats across all apps."""
    statuses = ["backlog", "under_review", "planned", "in_progress", "completed", "wont_fix"]
    counts = {}
    for s in statuses:
        result = await db.execute(
            select(func.count(FeedbackItem.id)).where(
                FeedbackItem.status == s, FeedbackItem.is_archived.is_(False)
            )
        )
        counts[s] = result.scalar_one()

    total_users_result = await db.execute(
        select(func.count(User.id)).where(User.is_deleted.is_(False))
    )
    total_users = total_users_result.scalar_one()

    # Per-app breakdown
    apps_result = await db.execute(select(App))
    apps = apps_result.scalars().all()
    app_stats = []
    for app in apps:
        item_count_result = await db.execute(
            select(func.count(FeedbackItem.id)).where(FeedbackItem.app_id == app.id)
        )
        open_count_result = await db.execute(
            select(func.count(FeedbackItem.id)).where(
                FeedbackItem.app_id == app.id,
                FeedbackItem.status.in_(["backlog", "under_review", "planned", "in_progress"]),
            )
        )
        vote_sum_result = await db.execute(
            select(func.sum(FeedbackItem.vote_count)).where(FeedbackItem.app_id == app.id)
        )
        newest_result = await db.execute(
            select(func.max(FeedbackItem.created_at)).where(FeedbackItem.app_id == app.id)
        )
        app_stats.append({
            "id": str(app.id), "name": app.name, "slug": app.slug,
            "total_items": item_count_result.scalar_one(),
            "open_items": open_count_result.scalar_one(),
            "total_votes": vote_sum_result.scalar_one() or 0,
            "newest_submission": newest_result.scalar_one(),
        })

    return {
        "status_counts": counts,
        "total_users": total_users,
        "apps": app_stats,
    }


@router.get("/activity")
async def get_activity(
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Recent activity: submissions, votes, comments in last 48 hours."""
    cutoff = datetime.now(timezone.utc) - timedelta(hours=48)

    items_result = await db.execute(
        select(FeedbackItem)
        .where(FeedbackItem.created_at >= cutoff)
        .order_by(desc(FeedbackItem.created_at))
        .limit(20)
    )
    votes_result = await db.execute(
        select(Vote).where(Vote.created_at >= cutoff).order_by(desc(Vote.created_at)).limit(20)
    )
    comments_result = await db.execute(
        select(Comment)
        .where(Comment.created_at >= cutoff)
        .order_by(desc(Comment.created_at))
        .limit(20)
    )

    return {
        "recent_submissions": [
            {"id": str(i.id), "title": i.title, "created_at": i.created_at.isoformat()}
            for i in items_result.scalars()
        ],
        "recent_votes": [
            {"feedback_item_id": str(v.feedback_item_id), "created_at": v.created_at.isoformat()}
            for v in votes_result.scalars()
        ],
        "recent_comments": [
            {"id": str(c.id), "feedback_item_id": str(c.feedback_item_id), "created_at": c.created_at.isoformat()}
            for c in comments_result.scalars()
        ],
    }


@router.get("/needs-attention")
async def get_needs_attention(
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    """Items with >3 votes and no status change in >14 days."""
    cutoff = datetime.now(timezone.utc) - timedelta(days=14)
    result = await db.execute(
        select(FeedbackItem)
        .where(
            FeedbackItem.vote_count > 3,
            FeedbackItem.updated_at < cutoff,
            FeedbackItem.status.in_(["backlog", "under_review"]),
            FeedbackItem.is_archived.is_(False),
        )
        .order_by(desc(FeedbackItem.vote_count))
        .limit(20)
    )
    items = result.scalars().all()
    return [
        {
            "id": str(i.id), "title": i.title, "vote_count": i.vote_count,
            "status": i.status, "updated_at": i.updated_at.isoformat(),
        }
        for i in items
    ]


@router.get("/audit-log")
async def get_audit_log(
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
    page: int = 1,
    page_size: int = 50,
):
    page_size = min(page_size, 200)
    count_result = await db.execute(select(func.count(AuditLog.id)))
    total = count_result.scalar_one()

    result = await db.execute(
        select(AuditLog)
        .order_by(desc(AuditLog.created_at))
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    logs = result.scalars().all()

    import math
    return {
        "items": [
            {
                "id": str(l.id), "actor_id": str(l.actor_id),
                "action_type": l.action_type, "target_type": l.target_type,
                "target_id": str(l.target_id), "before_value": l.before_value,
                "after_value": l.after_value, "created_at": l.created_at.isoformat(),
            }
            for l in logs
        ],
        "total": total,
        "page": page,
        "page_size": page_size,
        "pages": math.ceil(total / page_size) if total else 1,
    }
