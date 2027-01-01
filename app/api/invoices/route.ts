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
  return NextResponse.json(await (prisma as any).invoice.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, include: { client: true } }));
}

export async function POST(r: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const b = await r.json().catch(() => ({}));
  const lines = Array.isArray(b.lines) ? b.lines : [];
  delete b.lines;
  if (b.invoiceId === "") delete b.invoiceId;
  if (b.amount !== undefined) b.amount = Number(b.amount);
  const clientId = String(b.clientId || "");
  if (!clientId) return NextResponse.json({ error: "Select a client." }, { status: 400 });
  b.clientId = clientId;
  const client = await (prisma as any).client.findFirst({ where: { id: clientId, userId }, select: { id: true } });
  if (!client) return NextResponse.json({ error: "Client not found." }, { status: 400 });
  const need = new Map<string, number>();
  for (const l of lines) {
    const qty = Number(l?.qty || 0);
    if (l?.stockId && qty > 0) need.set(String(l.stockId), (need.get(String(l.stockId)) || 0) + qty);
  }
  const companyId = need.size ? await myCompanyId(userId) : null;
  if (need.size && !companyId) return NextResponse.json({ error: "No company found for your user. Complete Settings > Company first." }, { status: 400 });
  let number = String(b.number || "").trim();
  const exists = number ? await (prisma as any).invoice.findFirst({ where: { userId, number } }) : null;
  if (!number || exists) {
    const all = await (prisma as any).invoice.findMany({ where: { userId }, select: { number: true } });
    const max = all.reduce((m: number, i: any) => { const n = parseInt(String(i.number || "").replace(/\D/g, ""), 10); return Number.isFinite(n) ? Math.max(m, n) : m; }, 0);
    number = "INV-" + String(max + 1).padStart(3, "0");
  }
  b.number = number;
  try {
    const row = await (prisma as any).$transaction(async (tx: any) => {
      const inv = await tx.invoice.create({ data: { ...b, userId } });
      for (const [stockId, qty] of need) {
        const res = await tx.stock.updateMany({ where: { id: stockId, companyId }, data: { quantity: { decrement: qty } } });
        if (res.count === 0) throw new Error("Stock item not found in your company - invoice not saved.");
      }
      return inv;
    });
    return NextResponse.json({ ...row, message: need.size ? "Invoice added - stock on hand reduced" : "Invoice added" });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || "Error saving invoice" }, { status: 400 });
  }
}
