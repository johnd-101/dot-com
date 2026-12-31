import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";

export async function GET() {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json(
    await (prisma as any).invoice.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { client: true },
    })
  );
}

export async function POST(r: Request) {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const b = await r.json();

  if (b.invoiceId === "") delete b.invoiceId;
  if (b.amount !== undefined) b.amount = Number(b.amount);

  // AUTO-GENERATE invoice number if missing or already used
  let number = String(b.number || "").trim();

  const exists = number
    ? await (prisma as any).invoice.findFirst({
        where: { userId, number },
      })
    : null;

  if (!number || exists) {
    const all = await (prisma as any).invoice.findMany({
      where: { userId },
      select: { number: true },
    });

    const max = all.reduce((m: number, i: any) => {
      const n = parseInt(String(i.number || "").replace(/\D/g, ""), 10);
      return Number.isFinite(n) ? Math.max(m, n) : m;
    }, 0);

    number = "INV-" + String(max + 1).padStart(3, "0");
  }

  b.number = number;

  const row = await (prisma as any).invoice.create({
    data: { ...b, userId },
  });

  return NextResponse.json(row);
}