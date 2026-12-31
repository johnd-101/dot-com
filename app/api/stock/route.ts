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
  const companyId = await myCompanyId(userId);
  if (!companyId) return NextResponse.json([]);
  return NextResponse.json(
    await (prisma as any).stock.findMany({
      where: { companyId },
      orderBy: { createdAt: "desc" },
    })
  );
}

export async function POST(r: Request) {
  const userId = await currentUserId();
  if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const companyId = await myCompanyId(userId);
  if (!companyId)
    return NextResponse.json({ error: "No company found for your user. Complete Settings > Company first." }, { status: 400 });

  const b = await r.json();
  if (!String(b.name || "").trim())
    return NextResponse.json({ error: "Item name required" }, { status: 400 });

  try {
    const row = await (prisma as any).stock.create({
      data: {
        companyId,
        name: String(b.name).trim(),
        sku: b.sku || null,
        category: b.category || null,
        quantity: Number(b.quantity || 0),
        costPrice: Number(b.costPrice || 0),
        sellingPrice: Number(b.sellingPrice || 0),
        reorderLevel: Number(b.reorderLevel ?? 5),
      },
    });
    return NextResponse.json(row);
  } catch (e: any) {
    if (e?.code === "P2002")
      return NextResponse.json({ error: "That SKU already exists in your company stock." }, { status: 400 });
    throw e;
  }
}