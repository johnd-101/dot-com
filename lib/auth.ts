import { cookies } from "next/headers";
import crypto from "crypto";

function b64urlToBuffer(s: string) {
  return Buffer.from(s.replace(/-/g, "+").replace(/_/g, "/"), "base64");
}

function verifyJwt(token: string): any | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const secret =
    process.env.JWT_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET;

  if (secret) {
    const expected = crypto
      .createHmac("sha256", secret)
      .update(`${parts[0]}.${parts[1]}`)
      .digest();
    const actual = b64urlToBuffer(parts[2]);
    if (
      actual.length !== expected.length ||
      !crypto.timingSafeEqual(actual, expected)
    ) {
      return null;
    }
  }

  try {
    const payload = JSON.parse(b64urlToBuffer(parts[1]).toString("utf8"));
    if (payload.exp && payload.exp * 1000 < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function currentUserId(): Promise<string | null> {
  const store = await cookies();
  const token =
    store.get("token")?.value ||
    store.get("session")?.value ||
    store.get("auth")?.value ||
    store.get("userId")?.value ||
    store.get("uid")?.value;

  if (!token) return null;
  if (!token.includes(".")) return token;

  const payload = verifyJwt(token);
  return payload?.sub || payload?.id || payload?.userId || payload?.user?.id || null;
}

export async function setAuth(userOrId: any) {
  const id = typeof userOrId === "string" ? userOrId : userOrId?.id;
  if (!id) throw new Error("setAuth: no user id");

  const secret =
    process.env.JWT_SECRET ||
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET;

  let token = String(id);

  if (secret) {
    const b64 = (o: any) => Buffer.from(JSON.stringify(o)).toString("base64url");
    const header = b64({ alg: "HS256", typ: "JWT" });
    const payload = b64({
      sub: String(id),
      id: String(id),
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
    });
    const sig = crypto
      .createHmac("sha256", secret)
      .update(`${header}.${payload}`)
      .digest("base64url");
    token = `${header}.${payload}.${sig}`;
  }

  const store = await cookies();
  store.set("token", token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearAuth() {
  const store = await cookies();
  store.delete("token");
  store.delete("session");
  store.delete("auth");
  store.delete("userId");
  store.delete("uid");
}