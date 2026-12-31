import nodemailer from "nodemailer";

export async function sendVerify(email: string, token: string) {
  const url =
    (process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000") +
    "/api/auth/verify?token=" + token;

  console.log("sendVerify called:", {
    to: email,
    host: process.env.SMTP_HOST,
    port: process.env.SMTP_PORT,
    user: process.env.SMTP_USER,
    from: process.env.SMTP_FROM,
    passSet: !!process.env.SMTP_PASS,
  });
  console.log("VERIFY LINK:", url);

  if (!process.env.SMTP_USER) {
    console.log("SMTP_USER not set, email NOT sent");
    return;
  }

  const tr = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 465),
    secure: Number(process.env.SMTP_PORT || 465) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  const info = await tr.sendMail({
    from: process.env.SMTP_FROM || process.env.SMTP_USER,
    to: email,
    subject: "Verify your email",
    html: '<a href="' + url + '">Verify email</a><p>' + url + "</p>",
  });

  console.log("EMAIL SENT:", {
    messageId: info.messageId,
    accepted: info.accepted,
    rejected: info.rejected,
    response: info.response,
  });
}

export const sendVerificationEmail = sendVerify;