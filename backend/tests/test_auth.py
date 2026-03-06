"""Auth flow tests."""
import pytest
from httpx import AsyncClient


@pytest.mark.asyncio
async def test_health(client: AsyncClient):
    r = await client.get("/health")
    assert r.status_code == 200
    assert r.json()["status"] == "ok"


@pytest.mark.asyncio
async def test_magic_link_request_returns_202(client: AsyncClient):
    r = await client.post(
        "/api/v1/auth/magic-link/request",
        json={"email": "test@example.com"},
    )
    assert r.status_code == 202


@pytest.mark.asyncio
async def test_magic_link_invalid_token(client: AsyncClient):
    r = await client.post(
        "/api/v1/auth/magic-link/verify",
        json={"token": "invalid-token"},
    )
    assert r.status_code == 400


@pytest.mark.asyncio
async def test_me_unauthenticated(client: AsyncClient):
    r = await client.get("/api/v1/auth/me")
    assert r.status_code == 401
