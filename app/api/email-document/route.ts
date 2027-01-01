import { NextResponse } from "next/server";
import nodemailer from "nodemailer";
import { currentUserId } from "@/lib/auth";

export async function POST(r: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { to, subject, text, filename, pdfBase64 } = await r.json();
  if (!to) return NextResponse.json({ error: "Client has no email address" }, { status: 400 });

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });

  await transporter.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    attachments: pdfBase64
      ? [{ filename: filename || "document.pdf", content: Buffer.from(pdfBase64, "base64"), contentType: "application/pdf" }]
      : [],
  });

  return NextResponse.json({ message: `Emailed to ${to}` });
}