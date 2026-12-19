import nodemailer from "nodemailer";
import { isSmtpConfigured } from "@/lib/config/env";

export interface EmailSendResult {
  delivered: boolean;
  mode: "smtp" | "skipped";
  messageId?: string;
  error?: string;
}

function createTransporter() {
  const port = Number(process.env.SMTP_PORT ?? 587);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

export async function sendPasswordResetEmail(params: {
  to: string;
  resetUrl: string;
}): Promise<EmailSendResult> {
  if (!isSmtpConfigured()) {
    return { delivered: false, mode: "skipped" };
  }

  try {
    const transporter = createTransporter();
    const fromAddress = process.env.SMTP_FROM ?? `Avenir <${process.env.SMTP_USER}>`;
    const info = await transporter.sendMail({
      from: fromAddress,
      to: params.to,
      subject: "Reset your Avenir account password",
      text: [
        "We received a request to reset your Avenir password.",
        "",
        `Open this single-use link (valid for 1 hour): ${params.resetUrl}`,
        "",
        "If you did not request a password reset, you can safely ignore this message.",
      ].join("\n"),
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; color: #171B19; max-width: 520px; margin: 0 auto; padding: 24px;">
          <p style="font-size: 13px; text-transform: uppercase; letter-spacing: 0.14em; color: #705A34; margin: 0 0 12px;">Avenir</p>
          <h1 style="font-size: 22px; margin: 0 0 12px; font-weight: 600;">Reset your password</h1>
          <p style="font-size: 14px; line-height: 1.6; color: #4A524E;">
            We received a request to reset the password for your Avenir account. Use the single-use link below within one hour:
          </p>
          <p style="margin: 24px 0;">
            <a href="${params.resetUrl}" style="display: inline-block; background: #183D32; color: #F7F6F2; text-decoration: none; padding: 12px 20px; border-radius: 8px; font-size: 14px; font-weight: 600;">
              Reset password
            </a>
          </p>
          <p style="font-size: 12px; color: #5B645F;">
            If you did not request this reset, no changes have been made to your account.
          </p>
        </div>
      `,
    });

    return {
      delivered: true,
      mode: "smtp",
      messageId: info.messageId,
    };
  } catch (err) {
    return {
      delivered: false,
      mode: "smtp",
      error: err instanceof Error ? err.message : "Failed to dispatch SMTP email.",
    };
  }
}

export async function sendDeadlineDigestEmail(params: {
  to: string;
  studentName: string;
  items: { title: string; dueDate: string; status: string }[];
}): Promise<EmailSendResult> {
  if (!isSmtpConfigured()) {
    return { delivered: false, mode: "skipped" };
  }

  try {
    const transporter = createTransporter();
    const fromAddress = process.env.SMTP_FROM ?? `Avenir <${process.env.SMTP_USER}>`;
    const listText = params.items
      .map((item) => `- ${item.dueDate}: ${item.title} (${item.status})`)
      .join("\n");
    const info = await transporter.sendMail({
      from: fromAddress,
      to: params.to,
      subject: `Avenir Journey — ${params.items.length} upcoming admissions deadline(s)`,
      text: [
        `Hello ${params.studentName},`,
        "",
        "Here are your upcoming Avenir admissions & scholarship milestones:",
        "",
        listText,
        "",
        "Always confirm final submission cutoffs on official university portals.",
      ].join("\n"),
    });

    return {
      delivered: true,
      mode: "smtp",
      messageId: info.messageId,
    };
  } catch (err) {
    return {
      delivered: false,
      mode: "smtp",
      error: err instanceof Error ? err.message : "Failed to dispatch deadline digest.",
    };
  }
}
