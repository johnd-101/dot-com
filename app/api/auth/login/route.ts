import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { setAuth } from "@/lib/auth";

export async function POST(r: Request) {
  try {
    const { email, password } = await r.json();
    const cleanEmail = (email || "").toLowerCase().trim();
    if (!cleanEmail || !password)
      return NextResponse.json({ error: "Email and password required" }, { status: 400 });

    const u = await prisma.user.findUnique({ where: { email: cleanEmail } });
    if (!u || !(await bcrypt.compare(password, u.passwordHash)))
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });

    if (!u.emailVerified)
      return NextResponse.json(
        { error: "Please verify your email first, or register again with the same email to auto-verify." },
        { status: 403 }
      );

    await setAuth(u.id);
    return NextResponse.json({ ok: true, message: "Logged in" });
  } catch (err: any) {
    console.error("LOGIN ERROR:", err);
    return NextResponse.json({ error: "Login failed: " + (err?.message || String(err)) }, { status: 500 });
  }
}