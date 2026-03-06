import hashlib
import secrets


def hash_token(token: str) -> str:
    """Return SHA-256 hex digest of a token."""
    return hashlib.sha256(token.encode()).hexdigest()


def generate_token() -> str:
    """Generate a 32-byte URL-safe token."""
    return secrets.token_urlsafe(32)
