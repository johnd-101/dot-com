import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
    const { id } = await params;
    const b = await req.json();
    if (!b.name?.trim()) return NextResponse.json({ error: "Client name is required" }, { status: 400 });
    const updated = await (prisma as any).client.updateMany({
      where: { id, userId },
      data: { name: b.name.trim(), email: b.email?.trim() || null, phone: b.phone?.trim() || null },
    });
    if (!updated.count) return NextResponse.json({ error: "Client not found" }, { status: 404 });
    return NextResponse.json({ message: "Client updated" });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Update failed" }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const userId = await currentUserId();
    if (!userId) return NextResponse.json({ error: "Not logged in" }, { status: 401 });
    const { id } = await params;
    const invoiceCount = await (prisma as any).invoice.count({ where: { clientId: id, userId } });
    if (invoiceCount > 0)
      return NextResponse.json({ error: "Cannot delete: client has invoices" }, { status: 400 });
    const deleted = await (prisma as any).client.deleteMany({ where: { id, userId } });
    if (!deleted.count) return NextResponse.json({ error: "Client not found" }, { status: 404 });
    return NextResponse.json({ message: "Client deleted" });
  } catch (e: any) {
    return NextResponse.json({ error: e.message || "Delete failed" }, { status: 500 });
  }
}