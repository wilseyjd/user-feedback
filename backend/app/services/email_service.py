"""Email delivery via Resend. Never logs email addresses."""
import logging
import uuid

import resend

from app.config import settings

logger = logging.getLogger(__name__)
resend.api_key = settings.resend_api_key


def _send(to: str, subject: str, html: str, text: str) -> None:
    """Send a single email. Logs only user_id, never email address."""
    if not settings.resend_api_key:
        logger.info("Email skipped (no RESEND_API_KEY): subject=%s", subject)
        return
    try:
        resend.Emails.send({
            "from": f"{settings.email_from_name} <{settings.email_from}>",
            "to": [to],
            "subject": subject,
            "html": html,
            "text": text,
        })
    except Exception:
        logger.exception("Failed to send email: subject=%s", subject)


def _unsubscribe_link(user_id: uuid.UUID) -> str:
    """Tokenized one-click unsubscribe URL."""
    return f"{settings.app_url}/unsubscribe?uid={user_id}"


def send_magic_link(to: str, token: str) -> None:
    link = f"{settings.app_url}/auth/callback?token={token}"
    html = f"""
    <p>Click the link below to sign in. This link expires in 15 minutes and can only be used once.</p>
    <p><a href="{link}">Sign in to Feedback Hub</a></p>
    <p>If you didn't request this, you can ignore this email.</p>
    """
    text = f"Sign in to Feedback Hub:\n{link}\n\nExpires in 15 minutes, one-time use."
    _send(to, "Your Feedback Hub sign-in link", html, text)


def send_welcome_email(to: str, user_id: uuid.UUID, vote_count: int) -> None:
    unsubscribe = _unsubscribe_link(user_id)
    html = f"""
    <h2>You're in. Here's how it works.</h2>
    <p>You have <strong>{vote_count} votes</strong> to spend on ideas that matter most to you.</p>
    <p>Votes are returned when an idea ships or is declined — so you're never stuck.</p>
    <p>Start by browsing what others have shared, or submit your own idea.</p>
    <p><a href="{settings.app_url}">Go to Feedback Hub</a></p>
    <hr>
    <p><small><a href="{unsubscribe}">Unsubscribe from emails</a></small></p>
    """
    text = (
        f"You're in!\n\nYou have {vote_count} votes to spend.\n"
        f"Votes are returned when ideas ship.\n\n{settings.app_url}\n\n"
        f"Unsubscribe: {unsubscribe}"
    )
    _send(to, "Welcome to Feedback Hub", html, text)


def send_status_change_email(
    to: str,
    user_id: uuid.UUID,
    item_title: str,
    item_url: str,
    old_status: str,
    new_status: str,
    admin_comment: str | None = None,
) -> None:
    unsubscribe = _unsubscribe_link(user_id)
    admin_block = f"<p><em>Admin note: {admin_comment}</em></p>" if admin_comment else ""
    html = f"""
    <p>Status update for: <strong>{item_title}</strong></p>
    <p>{old_status.replace('_', ' ').title()} → <strong>{new_status.replace('_', ' ').title()}</strong></p>
    {admin_block}
    <p><a href="{item_url}">View item</a></p>
    <hr>
    <p><small><a href="{unsubscribe}">Unsubscribe from emails</a></small></p>
    """
    text = (
        f"Status update: {item_title}\n"
        f"{old_status} → {new_status}\n"
        f"{item_url}\n\n"
        f"Unsubscribe: {unsubscribe}"
    )
    _send(to, f"Status update: {item_title}", html, text)


def send_votes_returned_email(
    to: str,
    user_id: uuid.UUID,
    item_title: str,
    votes_returned: int,
    new_balance: int,
) -> None:
    html = f"""
    <p>Good news! Your vote on <strong>{item_title}</strong> has been returned.</p>
    <p>You now have <strong>{new_balance} votes</strong> to spend.</p>
    <p><a href="{settings.app_url}">Find your next great idea →</a></p>
    """
    text = (
        f"Your vote on '{item_title}' has been returned.\n"
        f"You now have {new_balance} votes.\n\n{settings.app_url}"
    )
    _send(to, f"Your vote on '{item_title}' has been returned", html, text)


def send_completion_celebration_email(
    to: str,
    user_id: uuid.UUID,
    item_title: str,
    item_url: str,
    new_balance: int,
) -> None:
    unsubscribe = _unsubscribe_link(user_id)
    html = f"""
    <p>It shipped! <strong>{item_title}</strong> is now live.</p>
    <p>Thank you for helping prioritize this.</p>
    <p>Your vote has been returned — you now have <strong>{new_balance} votes</strong>.</p>
    <p><a href="{item_url}">Find your next great idea →</a></p>
    <hr>
    <p><small><a href="{unsubscribe}">Unsubscribe from emails</a></small></p>
    """
    text = (
        f"It shipped! '{item_title}' is now live.\n"
        f"Your vote has been returned. You now have {new_balance} votes.\n\n"
        f"{item_url}\n\nUnsubscribe: {unsubscribe}"
    )
    _send(to, f"Shipped: {item_title}", html, text)


def send_traction_alert_email(
    to: str,
    user_id: uuid.UUID,
    item_title: str,
    item_url: str,
    vote_count: int,
) -> None:
    unsubscribe = _unsubscribe_link(user_id)
    html = f"""
    <p>Your idea is gaining traction!</p>
    <p><strong>{item_title}</strong> now has <strong>{vote_count} votes</strong>. The community agrees with you.</p>
    <p><a href="{item_url}">View your idea</a></p>
    <hr>
    <p><small><a href="{unsubscribe}">Unsubscribe from emails</a></small></p>
    """
    text = (
        f"Your idea '{item_title}' now has {vote_count} votes!\n\n{item_url}\n\n"
        f"Unsubscribe: {unsubscribe}"
    )
    _send(to, f"Your idea '{item_title}' is gaining traction!", html, text)


def send_comment_notification_email(
    to: str,
    user_id: uuid.UUID,
    item_title: str,
    item_url: str,
    commenter_name: str,
) -> None:
    unsubscribe = _unsubscribe_link(user_id)
    html = f"""
    <p>New comment on <strong>{item_title}</strong> by {commenter_name}.</p>
    <p><a href="{item_url}">View comment</a></p>
    <hr>
    <p><small><a href="{unsubscribe}">Unsubscribe from emails</a></small></p>
    """
    text = f"New comment on '{item_title}' by {commenter_name}.\n{item_url}\n\nUnsubscribe: {unsubscribe}"
    _send(to, f"New comment on: {item_title}", html, text)
