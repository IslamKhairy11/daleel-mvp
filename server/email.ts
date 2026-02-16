import { Resend } from 'resend';

async function getResendCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? 'repl ' + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
    ? 'depl ' + process.env.WEB_REPL_RENEWAL
    : null;

  if (!xReplitToken) {
    throw new Error('Replit token not found');
  }

  const res = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=resend',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  );
  const data = await res.json();
  const connectionSettings = data.items?.[0];

  if (!connectionSettings || !connectionSettings.settings.api_key) {
    throw new Error('Resend not connected');
  }

  return {
    apiKey: connectionSettings.settings.api_key,
    fromEmail: connectionSettings.settings.from_email
  };
}

export async function sendInvitationEmail(options: {
  to: string;
  inviteeName: string;
  inviterName: string;
  organizationName: string;
  role: string;
  inviteLink: string;
}) {
  const { apiKey, fromEmail } = await getResendCredentials();
  const resend = new Resend(apiKey);

  const roleLabel = options.role === 'section_head' ? 'Section Head' : 'Recruiter';
  const fullLink = options.inviteLink;

  const { data, error } = await resend.emails.send({
    from: (fromEmail && !fromEmail.includes('gmail.com') && !fromEmail.includes('yahoo.com') && !fromEmail.includes('hotmail.com'))
      ? fromEmail
      : 'Daleel.ai <onboarding@resend.dev>',
    to: options.to,
    subject: `You're invited to join ${options.organizationName} on Daleel.ai`,
    html: `
      <div style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border-radius: 12px; overflow: hidden; border: 1px solid #e5e7eb;">
        <div style="background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 32px 24px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 28px; font-weight: 700;">Daleel.ai</h1>
          <p style="color: #e0e7ff; margin: 8px 0 0; font-size: 14px;">Verified Talent Justification Engine</p>
        </div>
        
        <div style="padding: 32px 24px;">
          <h2 style="color: #1f2937; margin: 0 0 16px; font-size: 22px;">You're Invited!</h2>
          
          <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 16px;">
            Hi ${options.inviteeName},
          </p>
          
          <p style="color: #4b5563; font-size: 16px; line-height: 1.6; margin: 0 0 24px;">
            <strong>${options.inviterName}</strong> has invited you to join 
            <strong>${options.organizationName}</strong> as a <strong>${roleLabel}</strong> on Daleel.ai.
          </p>

          <div style="background: #f9fafb; border-radius: 8px; padding: 20px; margin: 0 0 24px; border: 1px solid #e5e7eb;">
            <p style="color: #6b7280; font-size: 14px; margin: 0 0 4px;">Your Role</p>
            <p style="color: #1f2937; font-size: 16px; font-weight: 600; margin: 0;">${roleLabel}</p>
          </div>
          
          <div style="text-align: center; margin: 32px 0;">
            <a href="${fullLink}" 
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
            <a href="${fullLink}" style="color: #6366f1; word-break: break-all;">${fullLink}</a>
          </p>
        </div>
      </div>
    `
  });

  if (error) {
    console.error('[Email] Failed to send invitation:', error);
    throw new Error(`Failed to send email: ${error.message}`);
  }

  console.log('[Email] Invitation sent successfully:', data?.id);
  return data;
}
