"""Authentication: magic link tokens, JWT issuance and validation."""
import uuid
from datetime import datetime, timedelta, timezone

from jose import JWTError, jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.config import settings
from app.models.magic_link_token import MagicLinkToken
from app.models.token_blocklist import TokenBlocklist
from app.models.user import User
from app.utils.hashing import generate_token, hash_token


# ── Magic link ───────────────────────────────────────────────────────────────

async def create_magic_link_token(
    db: AsyncSession, email: str, ip_address: str | None = None
) -> str:
    """Generate, store, and return the raw token for a magic link."""
    raw_token = generate_token()
    token_hash = hash_token(raw_token)
    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=settings.magic_link_expire_minutes
    )
    token = MagicLinkToken(
        email=email.lower(),
        token_hash=token_hash,
        expires_at=expires_at,
        ip_address=ip_address,
    )
    db.add(token)
    await db.commit()
    return raw_token


async def verify_magic_link_token(
    db: AsyncSession, raw_token: str
) -> MagicLinkToken | None:
    """Validate token: exists, not expired, not already used. Marks used."""
    token_hash = hash_token(raw_token)
    result = await db.execute(
        select(MagicLinkToken).where(MagicLinkToken.token_hash == token_hash)
    )
    token = result.scalar_one_or_none()
    if token is None:
        return None
    if token.used_at is not None:
        return None
    if token.expires_at < datetime.now(timezone.utc):
        return None
    token.used_at = datetime.now(timezone.utc)
    await db.commit()
    return token


# ── User management ───────────────────────────────────────────────────────────

async def get_or_create_user(db: AsyncSession, email: str) -> tuple["User", bool]:
    """Return (user, is_new). Creates user on first login."""
    result = await db.execute(select(User).where(User.email == email.lower()))
    user = result.scalar_one_or_none()
    if user:
        return user, False
    user = User(
        email=email.lower(),
        display_name=email.split("@")[0],
        total_votes_allocated=settings.default_vote_allocation,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user, True


# ── JWT ───────────────────────────────────────────────────────────────────────

def create_jwt(user: User) -> str:
    now = datetime.now(timezone.utc)
    jti = str(uuid.uuid4())
    payload = {
        "sub": str(user.id),
        "jti": jti,
        "iat": now,
        "exp": now + timedelta(days=settings.jwt_expire_days),
        "is_admin": user.is_admin,
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def decode_jwt(token: str) -> dict:
    """Decode and validate JWT. Raises JWTError on failure."""
    return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])


# ── Token blocklist ───────────────────────────────────────────────────────────

async def blocklist_token(db: AsyncSession, token: str, user_id: uuid.UUID) -> None:
    """Add a JWT's jti to the blocklist."""
    try:
        payload = decode_jwt(token)
    except JWTError:
        return  # already invalid; nothing to blocklist
    jti = payload.get("jti")
    if not jti:
        return
    exp = datetime.fromtimestamp(payload["exp"], tz=timezone.utc)
    entry = TokenBlocklist(jti=jti, user_id=user_id, expires_at=exp)
    db.add(entry)
    await db.commit()


async def is_token_blocklisted(db: AsyncSession, jti: str) -> bool:
    result = await db.execute(select(TokenBlocklist).where(TokenBlocklist.jti == jti))
    return result.scalar_one_or_none() is not None


async def invalidate_all_user_tokens(db: AsyncSession, user_id: uuid.UUID) -> None:
    """Used on account deletion. Mark all unexpired JTIs for user."""
    # Since we don't enumerate active JWTs (stateless), we use a user-level flag approach:
    # Simply update the user's `is_deleted` flag — the dependency will reject deleted users.
    pass  # is_deleted flag in get_current_user handles this


# ── Vote balance helper ───────────────────────────────────────────────────────

async def get_vote_balance(db: AsyncSession, user: User) -> int:
    """Return how many votes the user has available."""
    from sqlalchemy import func, select
    from app.models.vote import Vote
    result = await db.execute(
        select(func.count(Vote.id)).where(Vote.user_id == user.id)
    )
    votes_used = result.scalar_one()
    return user.total_votes_allocated - votes_used
