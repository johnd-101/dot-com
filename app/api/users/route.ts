import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";

async function getMe() {
  const id = await currentUserId();
  if (!id) return null;

  return prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      companyId: true,
      companyName: true,
    },
  });
}

export async function GET() {
  const me = await getMe();

  if (!me) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const users = await prisma.user.findMany({
    where: { companyId: me.companyId },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    },
    orderBy: { createdAt: "asc" },
  });

  return NextResponse.json(users);
}

export async function POST(r: Request) {
  const me = await getMe();

  if (!me) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (me.role !== "ADMIN") {
    return NextResponse.json(
      { error: "Only admin can create users" },
      { status: 403 }
    );
  }

  const { name, email, password, role } = await r.json();

  if (!name || !email || !password || password.length < 6) {
    return NextResponse.json(
      { error: "Name, email, 6+ char password required" },
      { status: 400 }
    );
  }

  const cleanEmail = email.toLowerCase().trim();

  if (await prisma.user.findUnique({ where: { email: cleanEmail } })) {
    return NextResponse.json(
      { error: "Email already registered" },
      { status: 409 }
    );
  }

  const user = await prisma.user.create({
    data: {
      name,
      email: cleanEmail,
      passwordHash: await bcrypt.hash(password, 10),
      role: role === "ADMIN" ? "ADMIN" : "USER",
      companyId: me.companyId,
      companyName: me.companyName,
      emailVerified: true,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });

  return NextResponse.json({ message: "User created", user });
}