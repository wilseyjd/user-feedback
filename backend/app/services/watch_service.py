"""Watch/follow without spending a vote."""
import uuid

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.feedback_item import FeedbackItem
from app.models.user import User
from app.models.watch import Watch


async def watch_item(db: AsyncSession, user: User, item: FeedbackItem) -> Watch:
    watch = Watch(user_id=user.id, feedback_item_id=item.id)
    db.add(watch)
    try:
        item.watcher_count = (item.watcher_count or 0) + 1
        await db.commit()
        await db.refresh(watch)
    except IntegrityError:
        await db.rollback()
        raise ValueError("Already watching this item")
    return watch


async def unwatch_item(db: AsyncSession, user: User, item: FeedbackItem) -> None:
    result = await db.execute(
        select(Watch).where(Watch.user_id == user.id, Watch.feedback_item_id == item.id)
    )
    watch = result.scalar_one_or_none()
    if watch is None:
        raise ValueError("Not watching this item")
    await db.delete(watch)
    item.watcher_count = max(0, (item.watcher_count or 1) - 1)
    await db.commit()


async def get_watchers(db: AsyncSession, item_id: uuid.UUID) -> list[User]:
    result = await db.execute(
        select(User)
        .join(Watch, Watch.user_id == User.id)
        .where(Watch.feedback_item_id == item_id, User.is_deleted.is_(False))
    )
    return list(result.scalars().all())
