import { NextResponse } from "next/server";

const COOKIE_NAME = "mb_team_session";

function expectedToken(password: string): string {
  let hash = 2166136261;
  const input = `mushroom-bot-v1:${password}`;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `mb_${(hash >>> 0).toString(36)}_${password.length}`;
}

export async function POST(request: Request) {
  const accessPassword = process.env.MUSHROOM_ACCESS_PASSWORD?.trim();
  if (!accessPassword) {
    return NextResponse.json({ ok: true, mode: "open-local" });
  }

  const body = await request.json().catch(() => ({}));
  const password = String(body.password || "").trim();

  if (password !== accessPassword) {
    return NextResponse.json({ error: "密码错误，请重试 / Invalid access password" }, { status: 401 });
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.set(COOKIE_NAME, expectedToken(accessPassword), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 14, // 14 days
  });
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(COOKIE_NAME);
  return res;
}
