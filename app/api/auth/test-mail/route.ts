import { NextResponse } from "next/server";
import { sendVerificationEmail } from "@/lib/mail";

export async function GET() {
  try {
    await sendVerificationEmail("YOUR-EMAIL@gmail.com", "test123");
    return NextResponse.json({ ok: true });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message, code: e.code }, { status: 500 });
  }
}