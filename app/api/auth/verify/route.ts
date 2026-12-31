import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token")?.trim();
  const base = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  if (!token) return NextResponse.redirect(`${base}/?verified=invalid`);

  const user = await prisma.user.findFirst({ where: { verifyToken: token } });
  if (!user) {
    console.log("VERIFY: no user with token", token);
    return NextResponse.redirect(`${base}/?verified=invalid`);
  }
  if (user.verifyExpires && user.verifyExpires < new Date()) {
    console.log("VERIFY: token expired for", user.email);
    return NextResponse.redirect(`${base}/?verified=expired`);
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { emailVerified: true, verifyToken: null, verifyExpires: null },
  });
  return NextResponse.redirect(`${base}/?verified=1`);
}