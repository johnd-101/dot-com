import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";
import bcrypt from "bcryptjs";

const db = () => (prisma as any).user || (prisma as any).appUser;

async function adminAndTarget(id: string) {
  const userId = await currentUserId().catch(() => null);
  if (!userId) return { error: NextResponse.json({ error: "Not logged in" }, { status: 401 }) };

  const me = await db().findUnique({ where: { id: userId } }).catch(() => null);
  if (!me) return { error: NextResponse.json({ error: "Not logged in" }, { status: 401 }) };
  if (me.role !== "ADMIN")
    return { error: NextResponse.json({ error: "Only a company admin can edit or delete users" }, { status: 403 }) };

  const target = await db().findUnique({ where: { id } }).catch(() => null);
  // Same-company check: a user from another company looks like "not found"
  if (!target || !me.companyId || String(target.companyId) !== String(me.companyId))
    return { error: NextResponse.json({ error: "User not found in your company" }, { status: 404 }) };

  return { me, target };
}

async function isLastAdmin(target: any) {
  if (target.role !== "ADMIN") return false;
  const admins = await db().count({ where: { companyId: target.companyId, role: "ADMIN" } });
  return admins <= 1;
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { me, target, error } = await adminAndTarget(id);
  if (error) return error;

  const body = await req.json().catch(() => ({}));
  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const role = body.role === "ADMIN" ? "ADMIN" : "USER";
  const password = String(body.password || "");

  if (!name || !email)
    return NextResponse.json({ error: "Name and email are required" }, { status: 400 });
  if (password && password.length < 6)
    return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
  if (String(target.id) === String(me.id) && role !== "ADMIN")
    return NextResponse.json({ error: "You cannot demote your own account" }, { status: 400 });
  if (role !== "ADMIN" && (await isLastAdmin(target)))
    return NextResponse.json({ error: "Cannot demote the last admin of the company" }, { status: 400 });

  const clash = await db().findFirst({ where: { email, NOT: { id: target.id } } }).catch(() => null);
  if (clash)
    return NextResponse.json({ error: "Another user already uses that email" }, { status: 409 });

  const data: any = { name, email, role };
  if (password) data.password = await bcrypt.hash(password, 10);

  try {
    await db().update({ where: { id: target.id }, data });
  } catch (e: any) {
    // Some schemas name the field passwordHash instead of password
    if (data.password && /password/i.test(String(e?.message))) {
      delete data.password;
      data.passwordHash = await bcrypt.hash(password, 10);
      await db().update({ where: { id: target.id }, data });
    } else throw e;
  }

  return NextResponse.json({ message: `User ${name} updated` });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { me, target, error } = await adminAndTarget(id);
  if (error) return error;

  if (String(target.id) === String(me.id))
    return NextResponse.json({ error: "You cannot delete your own account" }, { status: 400 });
  if (await isLastAdmin(target))
    return NextResponse.json({ error: "Cannot delete the last admin of the company" }, { status: 400 });

  await db().delete({ where: { id: target.id } });
  return NextResponse.json({ message: `User ${target.name} deleted` });
}
