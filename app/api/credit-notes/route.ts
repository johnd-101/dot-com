import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";

export async function GET() {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json(
    await (prisma as any).creditNote.findMany({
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

  const b = await r.json().catch(() => ({}));
  const clientId = String(b.clientId || "");
  const amount = Number(b.amount || 0);
  const reason = String(b.reason || "").trim();

  if (!clientId) {
    return NextResponse.json({ error: "Select a client" }, { status: 400 });
  }
  if (!reason) {
    return NextResponse.json(
      { error: "Reason is required for a credit note" },
      { status: 400 }
    );
  }
  if (!Number.isFinite(amount) || amount <= 0) {
    return NextResponse.json(
      { error: "Amount must be greater than 0" },
      { status: 400 }
    );
  }

  // Client must belong to this company
  const client = await (prisma as any).client.findFirst({
    where: { id: clientId, userId },
  });
  if (!client) {
    return NextResponse.json({ error: "Client not found" }, { status: 404 });
  }

  // Auto-generate CN number per company, ignore the one from the page
  const existing = await (prisma as any).creditNote.findMany({
    where: { userId },
    select: { number: true },
  });
  const next =
    existing.reduce((m: number, n: any) => {
      const v = parseInt(String(n.number || "").replace(/\D/g, ""), 10);
      return Number.isFinite(v) ? Math.max(m, v) : m;
    }, 0) + 1;
  const number = "CN-" + String(next).padStart(3, "0");

  const note = await (prisma as any).creditNote.create({
    data: { number, amount, reason, clientId, userId },
    include: { client: true },
  });

  return NextResponse.json({ message: `Credit note ${number} added`, note });
}