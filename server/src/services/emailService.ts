import nodemailer from 'nodemailer';
import { env } from '../config/env';
import { logger } from '../config/logger';

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_SECURE,
  auth: env.SMTP_USER && env.SMTP_PASS ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
});

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function wrapTemplate(title: string, bodyHtml: string): string {
  return `<!doctype html>
<html lang="en">
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background:#f8fafc; margin:0; padding:24px; color:#0f172a;">
    <div style="max-width:520px; margin:0 auto; background:#ffffff; border:1px solid #e2e8f0; border-radius:12px; padding:28px;">
      <p style="margin:0 0 12px; font-weight:700; font-size:16px; color:#4f46e5;">Games World</p>
      <h1 style="margin:0 0 16px; font-size:20px; color:#0f172a;">${escapeHtml(title)}</h1>
      ${bodyHtml}
      <p style="margin:24px 0 0; font-size:12px; color:#64748b;">Sent automatically by Games World. If you did not request this email, you can safely ignore it.</p>
    </div>
  </body>
</html>`;
}

async function sendEmail(to: string, subject: string, html: string, text: string): Promise<void> {
  if (env.isTest) return;
  try {
    await transporter.sendMail({
      from: env.EMAIL_FROM,
      to,
      subject,
      text,
      html,
    });
  } catch (err) {
    logger.warn({ err, to, subject }, 'Failed to send email (continuing safely)');
  }
}

export async function sendVerificationEmail(to: string, username: string, rawToken: string): Promise<void> {
  const verifyUrl = `${env.GAMESWORLD_DEV_URL}/verify-email?token=${encodeURIComponent(rawToken)}`;
  const html = wrapTemplate(
    'Verify your Games World email',
    `<p style="line-height:1.6;">Hi ${escapeHtml(username)}, confirm your email address to unlock game publishing on Games World.</p>
     <p style="margin:20px 0;"><a href="${escapeHtml(verifyUrl)}" style="display:inline-block; background:#4f46e5; color:#ffffff; padding:10px 18px; border-radius:8px; text-decoration:none; font-weight:600;">Verify email</a></p>
     <p style="font-size:12px; color:#64748b; word-break:break-all;">Or open: ${escapeHtml(verifyUrl)}</p>`,
  );
  await sendEmail(to, 'Verify your Games World email', html, `Verify your Games World email: ${verifyUrl}`);
}

export async function sendPasswordResetEmail(to: string, rawToken: string): Promise<void> {
  const resetUrl = `${env.GAMESWORLD_PLAYER_URL}/reset-password?token=${encodeURIComponent(rawToken)}`;
  const html = wrapTemplate(
    'Reset your Games World password',
    `<p style="line-height:1.6;">We received a request to reset your password. This link expires in 1 hour.</p>
     <p style="margin:20px 0;"><a href="${escapeHtml(resetUrl)}" style="display:inline-block; background:#4f46e5; color:#ffffff; padding:10px 18px; border-radius:8px; text-decoration:none; font-weight:600;">Reset password</a></p>
     <p style="font-size:12px; color:#64748b; word-break:break-all;">Or open: ${escapeHtml(resetUrl)}</p>`,
  );
  await sendEmail(to, 'Reset your Games World password', html, `Reset your password: ${resetUrl}`);
}

export async function sendGameStatusEmail(
  to: string,
  gameTitle: string,
  status: 'APPROVED' | 'REJECTED' | 'UNPUBLISHED',
  reason?: string,
): Promise<void> {
  const subject = `Games World: "${gameTitle}" is now ${status}`;
  const reasonBlock = reason
    ? `<p style="line-height:1.6; background:#f8fafc; border:1px solid #e2e8f0; border-radius:8px; padding:12px;"><strong>Note from reviewer:</strong> ${escapeHtml(reason)}</p>`
    : '';
  const html = wrapTemplate(
    `Game update: ${gameTitle}`,
    `<p style="line-height:1.6;">Your game <strong>${escapeHtml(gameTitle)}</strong> status changed to <strong>${status}</strong>.</p>${reasonBlock}`,
  );
  await sendEmail(to, subject, html, `${subject}${reason ? `\nReason: ${reason}` : ''}`);
}
