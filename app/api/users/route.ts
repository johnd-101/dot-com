import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";
import bcrypt from "bcryptjs";
const db = () => (prisma as any).user || (prisma as any).appUser;
async function me() {
  const id = await currentUserId().catch(() => null);
  return id ? await db().findUnique({ where: { id } }).catch(() => null) : null;
}
export async function GET() {
  const user = await me();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  const users = await db().findMany({
    where: { companyId: user.companyId },
    select: { id: true, name: true, email: true, role: true, companyId: true },
    orderBy: { name: "asc" },
  });
  return NextResponse.json(users);
}
export async function POST(req: Request) {
  const user = await me();
  if (!user) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  if (user.role !== "ADMIN") return NextResponse.json({ error: "Only a company admin can create users" }, { status: 403 });
  const body = await req.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const password = String(body.password || "");
  const role = body.role === "ADMIN" ? "ADMIN" : "USER";
  if (!name || !email || password.length < 6)
    return NextResponse.json({ error: "Name, email and a password of 6+ characters are required" }, { status: 400 });
  const clash = await db().findFirst({ where: { email } }).catch(() => null);
  if (clash) return NextResponse.json({ error: "Another user already uses that email" }, { status: 409 });
  const hash = await bcrypt.hash(password, 10);
  try {
    await db().create({ data: { name, email, role, companyId: user.companyId, password: hash } });
  } catch (e: any) {
    if (/password/i.test(String(e?.message)))
      await db().create({ data: { name, email, role, companyId: user.companyId, passwordHash: hash } });
    else throw e;
  }
  return NextResponse.json({ message: `User ${name} created` });
}
