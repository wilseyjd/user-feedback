"""Server-side Markdown sanitization using bleach."""
import bleach

ALLOWED_TAGS = [
    "p", "ul", "ol", "li", "strong", "em", "code", "pre",
    "blockquote", "h3", "h4", "a", "br",
]

ALLOWED_ATTRIBUTES = {
    "a": ["href", "title"],
}


def _check_href(tag: str, name: str, value: str) -> bool:
    if name == "href":
        return value.startswith(("http://", "https://"))
    return True


def sanitize_markdown(content: str) -> str:
    """Strip disallowed HTML tags and attributes."""
    return bleach.clean(
        content,
        tags=ALLOWED_TAGS,
        attributes=ALLOWED_ATTRIBUTES,
        strip=True,
    )


def validate_https_url(url: str | None) -> str | None:
    """Validate that a URL is HTTPS."""
    if url is None:
        return None
    if not url.startswith("https://"):
        raise ValueError("URL must use HTTPS")
    return url
