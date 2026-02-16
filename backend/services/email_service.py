import smtplib
import os
import logging
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart

logger = logging.getLogger(__name__)

SMTP_EMAIL = os.environ.get("SMTP_EMAIL", "")
SMTP_PASSWORD = os.environ.get("SMTP_PASSWORD", "")
SMTP_HOST = os.environ.get("SMTP_HOST", "smtp.gmail.com")
SMTP_PORT = int(os.environ.get("SMTP_PORT", "587"))


def is_smtp_configured() -> bool:
    return bool(SMTP_EMAIL and SMTP_PASSWORD)


def send_invitation_email(
    to_email: str,
    invitee_name: str,
    inviter_name: str,
    organization_name: str,
    role: str,
    invite_link: str,
) -> bool:
    if not is_smtp_configured():
        logger.warning("SMTP not configured — skipping email send")
        return False

    role_label = "Section Head" if role == "section_head" else "Recruiter"

    html_body = f"""
    <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
        <div style="background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 32px 24px; text-align: center;">
            <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 700;">Daleel.ai</h1>
            <p style="color: #e0e7ff; margin: 8px 0 0; font-size: 14px;">Verified Talent Justification Engine</p>
        </div>
        <div style="padding: 32px 24px;">
            <h2 style="color: #1f2937; margin: 0 0 16px; font-size: 22px;">You're Invited!</h2>
            <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 16px;">
                Hi {invitee_name},
            </p>
            <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 24px;">
                <strong>{inviter_name}</strong> has invited you to join
                <strong>{organization_name}</strong> as a <strong>{role_label}</strong> on Daleel.ai.
            </p>
            <div style="background: #f9fafb; border-radius: 8px; padding: 20px; margin: 0 0 24px; border: 1px solid #e5e7eb;">
                <p style="color: #6b7280; font-size: 14px; margin: 0 0 4px;">Your Role</p>
                <p style="color: #1f2937; font-size: 16px; font-weight: 600; margin: 0;">{role_label}</p>
            </div>
            <div style="text-align: center; margin: 32px 0;">
                <a href="{invite_link}"
                   style="display: inline-block; background: linear-gradient(135deg, #6366f1, #8b5cf6); color: #ffffff; text-decoration: none; padding: 14px 36px; border-radius: 8px; font-size: 16px; font-weight: 600; box-shadow: 0 4px 6px rgba(99, 102, 241, 0.3);">
                    Accept Invitation
                </a>
            </div>
            <p style="color: #9ca3af; font-size: 13px; line-height: 1.5; margin: 24px 0 0; text-align: center;">
                This invitation expires in 7 days. If you didn't expect this email, you can safely ignore it.
            </p>
            <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
            <p style="color: #9ca3af; font-size: 12px; line-height: 1.5; margin: 0; text-align: center;">
                If the button doesn't work, copy and paste this link into your browser:<br/>
                <a href="{invite_link}" style="color: #6366f1; word-break: break-all;">{invite_link}</a>
            </p>
        </div>
    </div>
    """

    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"You're invited to join {organization_name} on Daleel.ai"
    msg["From"] = f"Daleel.ai <{SMTP_EMAIL}>"
    msg["To"] = to_email

    text_body = (
        f"Hi {invitee_name},\n\n"
        f"{inviter_name} has invited you to join {organization_name} as a {role_label} on Daleel.ai.\n\n"
        f"Accept your invitation here: {invite_link}\n\n"
        f"This invitation expires in 7 days.\n\n"
        f"- The Daleel.ai Team"
    )

    msg.attach(MIMEText(text_body, "plain"))
    msg.attach(MIMEText(html_body, "html"))

    try:
        with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(SMTP_EMAIL, SMTP_PASSWORD)
            server.sendmail(SMTP_EMAIL, to_email, msg.as_string())
        logger.info(f"Invitation email sent to {to_email}")
        return True
    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {e}")
        raise
