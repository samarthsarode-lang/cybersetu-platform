import { APP_CONFIG } from "./constants";

export interface SendEmailOtpResult {
  delivered: boolean;
  provider: "resend" | "dev-console";
  messageId?: string;
  error?: string;
}

/**
 * Sends a 6-digit email verification OTP using Resend REST API (zero extra dependencies).
 * Falls back to server console logging in local dev when RESEND_API_KEY is not set.
 */
export async function sendVerificationEmail(params: {
  to: string;
  otp: string;
  fullName?: string;
}): Promise<SendEmailOtpResult> {
  const { to, otp, fullName } = params;
  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail =
    process.env.RESEND_FROM_EMAIL || `${APP_CONFIG.name} <onboarding@resend.dev>`;

  if (!apiKey || apiKey.trim() === "" || apiKey.includes("re_your_")) {
    console.log(`\n========================================`);
    console.log(`📧 [RESEND DEV FALLBACK] To: ${to} | OTP: ${otp}`);
    console.log(`   Set RESEND_API_KEY in .env to send real emails via Resend`);
    console.log(`========================================\n`);
    return {
      delivered: false,
      provider: "dev-console",
    };
  }

  const greeting = fullName ? `Hi ${fullName},` : "Hello,";

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f7f6f2; padding: 32px 16px; color: #0f223d;">
    <div style="max-width: 480px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 20px; padding: 32px;">
      <div style="font-size: 20px; font-weight: 800; color: #0f223d; margin-bottom: 6px;">
        Cyber<span style="color: #ea580c;">Setu</span>
      </div>
      <div style="font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #64748b; margin-bottom: 24px;">
        Digital Seva, From Home
      </div>
      <p style="font-size: 14px; line-height: 1.6; margin: 0 0 16px;">${greeting}</p>
      <p style="font-size: 14px; line-height: 1.6; margin: 0 0 20px; color: #334155;">
        Use the verification code below to sign in or complete your signup on <strong>${APP_CONFIG.name}</strong>:
      </p>
      <div style="background: #f7f6f2; border: 1px solid #cbd5e1; border-radius: 14px; padding: 18px; text-align: center; margin-bottom: 20px;">
        <span style="font-family: monospace; font-size: 32px; font-weight: 800; letter-spacing: 8px; color: #0f223d;">
          ${otp}
        </span>
      </div>
      <p style="font-size: 12px; color: #64748b; line-height: 1.5; margin: 0 0 12px;">
        This code expires in <strong>5 minutes</strong>. If you did not request this email, you can safely ignore it.
      </p>
      <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
      <p style="font-size: 11px; color: #94a3b8; margin: 0;">
        DPDP Act 2023 Compliant • ${APP_CONFIG.shopName}
      </p>
    </div>
  </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [to],
        subject: `${otp} is your CyberSetu verification code`,
        html,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      return {
        delivered: false,
        provider: "resend",
        error: data?.message || `Resend API error (${res.status})`,
      };
    }

    return {
      delivered: true,
      provider: "resend",
      messageId: data?.id,
    };
  } catch (err: any) {
    return {
      delivered: false,
      provider: "resend",
      error: err?.message || "Network error calling Resend",
    };
  }
}
