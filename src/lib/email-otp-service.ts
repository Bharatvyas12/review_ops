import "server-only";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { serverEnv } from "@/lib/env/server";
import { createEmailProvider } from "@/lib/email/provider";
import { generateOtpCode, hashOtpCode, otpExpiryFromNow } from "@/lib/otp";

export type EmailOtpPurpose = "register" | "reset_password";

export type IssueEmailOtpResult = {
  issued: boolean;
  delivered: boolean;
  emailConfigured: boolean;
  maskedEmail: string;
  expiresAt: string | null;
  reason: "not_configured" | "failed" | null;
};

export type EmailOtpVerificationStatus =
  | "verified"
  | "invalid"
  | "expired"
  | "too_many_attempts"
  | "missing"
  | "error";

export function maskEmail(email: string | null | undefined): string {
  if (!email) return "your email";
  const trimmed = email.trim();
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0) return "your email";
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}***@${domain}`;
}

function buildEmailOtpContent(
  code: string,
  purpose: EmailOtpPurpose,
  ttlSeconds: number,
): { subject: string; text: string; html: string } {
  const minutes = Math.max(1, Math.round(ttlSeconds / 60));
  const isReset = purpose === "reset_password";
  const title = isReset ? "Reset your ZorShour password" : "Verify your ZorShour account";
  const subtitle = isReset
    ? "Use this 6-digit verification code to set a new password for your ZorShour account."
    : "Enter this 6-digit verification code to verify your email and continue setting up your ZorShour account.";

  const subject = `${code} is your ZorShour ${isReset ? "password reset" : "verification"} code`;
  const text = `${title}\n\n${subtitle}\n\nCode: ${code}\n\nThis code expires in ${minutes} minute${minutes === 1 ? "" : "s"}. Never share this code with anyone.`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 32px 24px; color: #0f172a; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px;">
      <div style="display: inline-block; padding: 6px 12px; border-radius: 999px; background: #0f172a; color: #ffffff; font-size: 12px; font-weight: 700; letter-spacing: 0.08em;">ZORSHOUR</div>
      <h1 style="margin: 20px 0 8px; font-size: 20px; font-weight: 700; color: #0f172a;">${title}</h1>
      <p style="margin: 0 0 24px; font-size: 14px; line-height: 1.6; color: #475569;">${subtitle}</p>
      <div style="margin: 0 0 24px; padding: 18px 24px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; text-align: center;">
        <span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 32px; font-weight: 700; letter-spacing: 0.3em; color: #059669;">${code}</span>
      </div>
      <p style="margin: 0; font-size: 12px; line-height: 1.5; color: #64748b;">
        This code expires in ${minutes} minute${minutes === 1 ? "" : "s"}. If you did not request this, you can safely ignore this email.
      </p>
    </div>
  `.trim();

  return { subject, text, html };
}

export async function issueEmailOtp(
  userId: string,
  email: string,
  purpose: EmailOtpPurpose,
): Promise<IssueEmailOtpResult> {
  const provider = createEmailProvider();
  const maskedEmail = maskEmail(email);

  if (!provider.configured && serverEnv.isProduction) {
    return {
      issued: false,
      delivered: false,
      emailConfigured: false,
      maskedEmail,
      expiresAt: null,
      reason: "not_configured",
    };
  }

  const admin = createAdminSupabaseClient();
  const code = generateOtpCode();
  const codeHash = await hashOtpCode(userId, `${purpose}:${code}`);
  const ttlSeconds = serverEnv.otpTtlSeconds;
  const expiresAt = otpExpiryFromNow(ttlSeconds);

  await admin
    .from("email_verifications")
    .update({ consumed_at: new Date().toISOString() })
    .eq("user_id", userId)
    .eq("purpose", purpose)
    .is("consumed_at", null);

  const { error } = await admin.from("email_verifications").insert({
    user_id: userId,
    email: email.trim().toLowerCase(),
    purpose,
    code_hash: codeHash,
    max_attempts: serverEnv.otpMaxAttempts,
    expires_at: expiresAt.toISOString(),
  });

  if (error) throw error;

  const content = buildEmailOtpContent(code, purpose, ttlSeconds);
  const result = await provider.send({ to: email.trim().toLowerCase(), ...content });

  return {
    issued: true,
    delivered: result.delivered,
    emailConfigured: provider.configured,
    maskedEmail,
    expiresAt: expiresAt.toISOString(),
    reason: result.delivered ? null : result.reason,
  };
}

export async function verifyEmailOtp(
  userId: string,
  purpose: EmailOtpPurpose,
  code: string,
): Promise<EmailOtpVerificationStatus> {
  const admin = createAdminSupabaseClient();
  const codeHash = await hashOtpCode(userId, `${purpose}:${code}`);

  const { data, error } = await admin.rpc("verify_email_otp", {
    p_user_id: userId,
    p_purpose: purpose,
    p_code_hash: codeHash,
  });

  if (error) return "error";
  return (data as EmailOtpVerificationStatus | null) ?? "error";
}
