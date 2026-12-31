import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { sendVerify } from "@/lib/mail";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  const { companyName, name, email, password } = await req.json();
  if (!companyName?.trim() || !name?.trim() || !email?.trim() || !password)
    return NextResponse.json(
      { error: "Company, name, email and password required" },
      { status: 400 }
    );

  const cleanEmail = email.toLowerCase().trim();

  const exists = await prisma.user.findUnique({ where: { email: cleanEmail } });
  if (exists)
    return NextResponse.json({ error: "Email already registered" }, { status: 409 });

  const passwordHash = await bcrypt.hash(password, 10);
  const verifyToken = crypto.randomBytes(32).toString("hex");

  // Company + user created together, user linked via companyId
  const user = await prisma.$transaction(async (tx: any) => {
    const company = await tx.company.upsert({
      where: { name: companyName.trim() },
      update: {},
      create: { name: companyName.trim(), email: cleanEmail },
    });

    return tx.user.create({
      data: {
        name: name.trim(),
        email: cleanEmail,
        passwordHash,
        role: "ADMIN",
        companyName: company.name,
        companyId: company.id,
        emailVerified: false,
        verifyToken,
        verifyExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
      include: { company: true },
    });
  });

  // Send verification email BEFORE returning
  try {
    await sendVerify(user.email, verifyToken);
    console.log("Verification email sent to", user.email);
  } catch (err) {
    console.error("EMAIL FAILED:", err);
  }

  return NextResponse.json({
    message: "Company created. Check your email to verify.",
  });
}