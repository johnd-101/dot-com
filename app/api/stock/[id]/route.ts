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

export async function PUT(r: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const companyId = await myCompanyId(userId);
  if (!companyId) return NextResponse.json({ error: "No company found" }, { status: 400 });
  const { id } = await params;
  const b = await r.json();

  try {
    const res = await (prisma as any).stock.updateMany({
      where: { id, companyId },
      data: {
        name: String(b.name || "").trim(),
        sku: b.sku || null,
        category: b.category || null,
        quantity: Number(b.quantity || 0),
        costPrice: Number(b.costPrice || 0),
        sellingPrice: Number(b.sellingPrice || 0),
        reorderLevel: Number(b.reorderLevel ?? 5),
      },
    });
    if (!res.count) return NextResponse.json({ error: "Stock not found" }, { status: 404 });
    return NextResponse.json({ message: "Stock updated" });
  } catch (e: any) {
    if (e?.code === "P2002")
      return NextResponse.json({ error: "That SKU already exists in your company stock." }, { status: 400 });
    throw e;
  }
}

export async function DELETE(_r: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const companyId = await myCompanyId(userId);
  if (!companyId) return NextResponse.json({ error: "No company found" }, { status: 400 });
  const { id } = await params;

  const res = await (prisma as any).stock.deleteMany({ where: { id, companyId } });
  if (!res.count) return NextResponse.json({ error: "Stock not found" }, { status: 404 });
  return NextResponse.json({ message: "Stock deleted" });
}