"""App management endpoints."""
import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.dependencies import get_db, require_admin
from app.models.app import App
from app.models.user import User
from app.schemas.app import AppCreate, AppResponse, AppUpdate

router = APIRouter(prefix="/apps", tags=["apps"])


@router.get("", response_model=list[AppResponse])
async def list_apps(db: Annotated[AsyncSession, Depends(get_db)]):
    result = await db.execute(select(App).where(App.is_active.is_(True)).order_by(App.name))
    return list(result.scalars().all())


@router.get("/{slug}", response_model=AppResponse)
async def get_app(slug: str, db: Annotated[AsyncSession, Depends(get_db)]):
    result = await db.execute(select(App).where(App.slug == slug))
    app = result.scalar_one_or_none()
    if app is None:
        raise HTTPException(status_code=404, detail="App not found")
    return app


@router.post("", response_model=AppResponse, status_code=status.HTTP_201_CREATED)
async def create_app(
    body: AppCreate,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    existing = await db.execute(select(App).where(App.slug == body.slug))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=409, detail="Slug already in use")
    app = App(**body.model_dump())
    db.add(app)
    await db.commit()
    await db.refresh(app)
    return app


@router.patch("/{app_id}", response_model=AppResponse)
async def update_app(
    app_id: uuid.UUID,
    body: AppUpdate,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    result = await db.execute(select(App).where(App.id == app_id))
    app = result.scalar_one_or_none()
    if app is None:
        raise HTTPException(status_code=404, detail="App not found")
    for field, value in body.model_dump(exclude_unset=True).items():
        setattr(app, field, value)
    await db.commit()
    await db.refresh(app)
    return app


@router.patch("/{app_id}/deactivate", response_model=AppResponse)
async def deactivate_app(
    app_id: uuid.UUID,
    admin: Annotated[User, Depends(require_admin)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    result = await db.execute(select(App).where(App.id == app_id))
    app = result.scalar_one_or_none()
    if app is None:
        raise HTTPException(status_code=404, detail="App not found")
    app.is_active = False
    await db.commit()
    await db.refresh(app)
    return app
