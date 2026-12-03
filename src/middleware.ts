import { NextRequest, NextResponse } from "next/server";
import { COOKIE, isStaff, verifySession } from "@/lib/jwt";

export async function middleware(req: NextRequest) {
  const s = await verifySession(req.cookies.get(COOKIE)?.value);
  const p = req.nextUrl.pathname;
  const go = (to: string) => NextResponse.redirect(new URL(to, req.url));

  if (p === "/login" || p === "/register") return s ? go(isStaff(s.role) ? "/staff" : "/app") : NextResponse.next();
  if (!s) return go("/login");
  if (p.startsWith("/staff") && !isStaff(s.role)) return go("/app");
  if (p.startsWith("/app") && isStaff(s.role)) return go("/staff");
  return NextResponse.next();
}

export const config = { matcher: ["/app/:path*", "/staff/:path*", "/login", "/register"] };
