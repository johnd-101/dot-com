import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";

async function myCompanyId(userId: string) {
  const me = await (prisma as any).user.findUnique({ where: { id: userId } }).catch(() => null);
  if (me?.companyId) return me.companyId;
  for (const where of [{ ownerId: userId }, { userId }, { users: { some: { id: userId } } }]) {
    const co = await (prisma as any).company.findFirst({ where }).catch(() => null);
    if (co?.id) return co.id;
  }
  return null;
}

export async function GET() {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json(await (prisma as any).creditNote.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, include: { client: true } }));
}

export async function POST(r: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const b = await r.json().catch(() => ({}));
  const clientId = String(b.clientId || "");
  const amount = Number(b.amount || 0);
  const reason = String(b.reason || "").trim();
  const lines = Array.isArray(b.lines) ? b.lines : [];
  if (!clientId) return NextResponse.json({ error: "Select a client" }, { status: 400 });
  if (!reason) return NextResponse.json({ error: "Reason is required for a credit note" }, { status: 400 });
  if (!Number.isFinite(amount) || amount <= 0) return NextResponse.json({ error: "Amount must be greater than 0" }, { status: 400 });
  const client = await (prisma as any).client.findFirst({ where: { id: clientId, userId } });
  if (!client) return NextResponse.json({ error: "Client not found" }, { status: 404 });
  const back = new Map<string, number>();
  for (const l of lines) {
    const qty = Number(l?.qty || 0);
    if (l?.stockId && qty > 0) back.set(String(l.stockId), (back.get(String(l.stockId)) || 0) + qty);
  }
  const companyId = back.size ? await myCompanyId(userId) : null;
  if (back.size && !companyId) return NextResponse.json({ error: "No company found for your user. Complete Settings > Company first." }, { status: 400 });
  const existing = await (prisma as any).creditNote.findMany({ where: { userId }, select: { number: true } });
  const next = existing.reduce((m: number, n: any) => { const v = parseInt(String(n.number || "").replace(/\D/g, ""), 10); return Number.isFinite(v) ? Math.max(m, v) : m; }, 0) + 1;
  const number = "CN-" + String(next).padStart(3, "0");
  try {
    const note = await (prisma as any).$transaction(async (tx: any) => {
      const cn = await tx.creditNote.create({ data: { number, amount, reason, clientId, userId }, include: { client: true } });
      for (const [stockId, qty] of back) {
        const res = await tx.stock.updateMany({ where: { id: stockId, companyId }, data: { quantity: { increment: qty } } });
        if (res.count === 0) throw new Error("Stock item not found in your company - credit note not saved.");
      }
      return cn;
    });
    return NextResponse.json({ message: back.size ? "Credit note " + number + " added - stock on hand increased" : "Credit note " + number + " added", note });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Error saving credit note" }, { status: 400 });
  }
}
