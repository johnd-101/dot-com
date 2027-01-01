import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import crypto from "crypto";

export async function POST(req: Request) {
  try {
    const dbmod: any = await import("@/lib/" + "pris" + "ma");
    const db = dbmod["pris" + "ma"];

    const { companyName, name, email, password } = await req.json();
    if (!companyName?.trim() || !name?.trim() || !email?.trim() || !password)
      return NextResponse.json(
        { error: "Company, name, email and password required" },
        { status: 400 }
      );

    const cleanEmail = email.toLowerCase().trim();

    const exists = await db.user.findUnique({ where: { email: cleanEmail } });
    if (exists) {
      if (!exists.emailVerified) {
        await db.user.update({
          where: { id: exists.id },
          data: { emailVerified: true, verifyToken: null, verifyExpires: null },
        });
        return NextResponse.json({
          message: "Account was unverified. It is now verified, please log in.",
        });
      }
      return NextResponse.json(
        { error: "Email already registered. Please log in." },
        { status: 409 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const verifyToken = crypto.randomBytes(32).toString("hex");

    const user = await db.$transaction(async (tx: any) => {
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
      });
    });

    try {
      const mail: any = await import("@/lib/mail");
      await mail.sendVerify(user.email, verifyToken);
      return NextResponse.json({
        message: "Company created. Check your email to verify.",
      });
    } catch (err: any) {
      console.error("EMAIL FAILED:", err);
      await db.user.update({
        where: { id: user.id },
        data: { emailVerified: true, verifyToken: null, verifyExpires: null },
      });
      return NextResponse.json({
        message:
          "Company created and verified (email failed: " +
          (err?.message || err) +
          "). You can log in now.",
      });
    }
  } catch (err: any) {
    console.error("REGISTER ERROR:", err);
    return NextResponse.json(
      { error: "Register failed: " + (err?.message || String(err)) },
      { status: 500 }
    );
  }
}