import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { currentUserId } from "@/lib/auth";

async function getUser() {
  const id = await currentUserId();
  if (!id) return null;
  return prisma.user.findUnique({ where: { id } });
}

async function ensureCompany(user: any) {
  if (user.companyId) {
    const company = await prisma.company.findUnique({
      where: { id: user.companyId },
    });
    if (company) return company;
  }

  const name = (user.companyName || `${user.name}'s Company`).trim();
  const company = await prisma.company.upsert({
    where: { name },
    update: {},
    create: { name, email: user.email },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { companyId: company.id, companyName: company.name },
  });

  await Promise.all([
    prisma.client.updateMany({
      where: { userId: user.id, companyId: null },
      data: { companyId: company.id },
    }),
    prisma.invoice.updateMany({
      where: { userId: user.id, companyId: null },
      data: { companyId: company.id },
    }),
    prisma.payment.updateMany({
      where: { userId: user.id, companyId: null },
      data: { companyId: company.id },
    }),
    prisma.creditNote.updateMany({
      where: { userId: user.id, companyId: null },
      data: { companyId: company.id },
    }),
    prisma.debitNote.updateMany({
      where: { userId: user.id, companyId: null },
      data: { companyId: company.id },
    }),
  ]);

  return company;
}

export async function GET() {
  const user = await getUser();
  if (!user)
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });

  const company = await ensureCompany(user);
  return NextResponse.json({ company });
}

export async function PUT(req: Request) {
  const user = await getUser();
  if (!user)
    return NextResponse.json({ error: "Not logged in" }, { status: 401 });
  if (user.role !== "ADMIN")
    return NextResponse.json({ error: "Admin only" }, { status: 403 });

  const existing = await ensureCompany(user);
  const b = await req.json();
  const clean = (v: any) => String(v ?? "").trim() || null;

  const company = await prisma.company.update({
    where: { id: existing.id },
    data: {
      name: clean(b.name) || existing.name,
      tradingName: clean(b.tradingName),
      regNo: clean(b.regNo),
      vatNo: clean(b.vatNo),
      taxNo: clean(b.taxNo),
      email: clean(b.email),
      phone: clean(b.phone),
      website: clean(b.website),
      address: clean(b.address),
      city: clean(b.city),
      postalCode: clean(b.postalCode),
      bankName: clean(b.bankName),
      accountName: clean(b.accountName),
      accountNo: clean(b.accountNo),
      branchCode: clean(b.branchCode),
    },
  });

  await prisma.user.updateMany({
    where: { companyId: company.id },
    data: { companyName: company.name },
  });

  return NextResponse.json({ message: "Company info saved", company });
}