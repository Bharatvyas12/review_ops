import "server-only";
import { serverEnv } from "@/lib/env/server";

export type EmailMessage = {
  to: string;
  subject: string;
  text: string;
  html: string;
};

export type EmailSendResult =
  | { delivered: true; provider: string; messageId: string | null }
  | { delivered: false; provider: string; reason: "not_configured" | "failed"; detail?: string };

export interface EmailProvider {
  readonly name: string;
  readonly configured: boolean;
  send(message: EmailMessage): Promise<EmailSendResult>;
}

function maskEmailForLog(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "your email";
  return `${local.slice(0, 2)}***@${domain}`;
}

class ConsoleEmailProvider implements EmailProvider {
  readonly name = "console";
  readonly configured = false;

  async send(message: EmailMessage): Promise<EmailSendResult> {
    if (serverEnv.isProduction) {
      return { delivered: false, provider: this.name, reason: "not_configured" };
    }

    console.warn(
      [
        "",
        "  [email-otp] RESEND_API_KEY is NOT configured - no email was sent.",
        "  [email-otp] Set RESEND_API_KEY and EMAIL_FROM to send real emails.",
        `  [email-otp] DEV ONLY, for ${maskEmailForLog(message.to)}:`,
        `  [email-otp] ${message.subject} -> ${message.text}`,
        "",
      ].join("\n"),
    );

    return { delivered: false, provider: this.name, reason: "not_configured" };
  }
}

class ResendEmailProvider implements EmailProvider {
  readonly name = "resend";
  readonly configured = true;

  constructor(
    private readonly apiKey: string,
    private readonly from: string,
  ) {}

  async send(message: EmailMessage): Promise<EmailSendResult> {
    try {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${this.apiKey}`,
        },
        signal: AbortSignal.timeout(15_000),
        body: JSON.stringify({
          from: this.from,
          to: [message.to],
          subject: message.subject,
          text: message.text,
          html: message.html,
        }),
      });

      if (!response.ok) {
        return {
          delivered: false,
          provider: this.name,
          reason: "failed",
          detail: `provider responded ${response.status}`,
        };
      }

      const payload = (await response.json().catch(() => null)) as { id?: string } | null;
      return { delivered: true, provider: this.name, messageId: payload?.id ?? null };
    } catch (error) {
      return {
        delivered: false,
        provider: this.name,
        reason: "failed",
        detail: error instanceof Error ? error.name : "unknown error",
      };
    }
  }
}

export function createEmailProvider(): EmailProvider {
  const apiKey = serverEnv.resendApiKey;
  if (apiKey) {
    return new ResendEmailProvider(apiKey, serverEnv.emailFrom);
  }
  return new ConsoleEmailProvider();
}
