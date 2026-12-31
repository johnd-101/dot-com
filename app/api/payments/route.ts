import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";

export async function GET() {
  const userId = await currentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json(
    await (prisma as any).payment.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { client: true, invoice: true },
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

  const row = await (prisma as any).payment.create({
    data: { ...b, userId },
  });

  if (b.invoiceId) {
    const inv = await prisma.invoice.findUnique({
      where: { id: b.invoiceId },
      include: { payments: true },
    });

    if (inv) {
      const paid = inv.payments.reduce(
        (s: number, p: any) => s + Number(p.amount),
        0
      );

      await prisma.invoice.update({
        where: { id: inv.id },
        data: {
          status:
            paid >= Number(inv.amount)
              ? "PAID"
              : paid > 0
                ? "PARTIAL"
                : "SENT",
        },
      });
    }
  }

  return NextResponse.json(row);
}