import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const num = (v: any) => Number(v || 0);
const txt = (v: any) => (String(v || "").trim() ? String(v).trim() : null);

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const b = await req.json().catch(() => ({}));
  if (!b.name?.trim())
    return NextResponse.json({ error: "Item name required" }, { status: 400 });

  await prisma.stockItem.update({
    where: { id },
    data: {
      name: b.name.trim(),
      sku: txt(b.sku),
      category: txt(b.category),
      quantity: num(b.quantity),
      costPrice: num(b.costPrice),
      sellingPrice: num(b.sellingPrice),
      reorderLevel: num(b.reorderLevel) || 5,
    },
  });
  return NextResponse.json({ message: "Stock updated" });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  await prisma.stockItem.delete({ where: { id } });
  return NextResponse.json({ message: "Stock deleted" });
}