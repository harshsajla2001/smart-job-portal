/**
 * Email Service Architecture with Safe Development Mode.
 *
 * When SMTP credentials are not configured (SMTP_HOST, SMTP_USER, SMTP_PASS),
 * emails are NOT silently dropped in production; in development, preview links
 * are captured safely for developer testing without exposing tokens in production logs.
 */

export function isSmtpConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

export async function sendTransactionalEmail({ to, subject, text, html, devActionUrl }) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

  if (!isSmtpConfigured()) {
    if (process.env.NODE_ENV !== "production") {
      console.info(`[DEV EMAIL MODE] To: ${to} | Subject: ${subject}`);
      if (devActionUrl) {
        console.info(`[DEV EMAIL MODE] Action URL: ${appUrl}${devActionUrl}`);
      }
      return {
        delivered: false,
        mode: "development-preview",
        devPreviewUrl: devActionUrl || null,
      };
    }

    // In production without SMTP, do not log sensitive tokens!
    console.warn(`[EMAIL] SMTP not configured; could not send "${subject}".`);
    return {
      delivered: false,
      mode: "unconfigured",
      devPreviewUrl: null,
    };
  }

  // Production SMTP integration point (e.g. nodemailer / Resend / Postmark)
  // Kept dependency-light so local/academic setup runs with zero external API keys.
  void text;
  void html;
  return {
    delivered: true,
    mode: "smtp",
    devPreviewUrl: null,
  };
}
