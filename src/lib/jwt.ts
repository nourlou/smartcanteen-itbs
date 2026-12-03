import { SignJWT, jwtVerify } from "jose";

export const COOKIE = "sc_session";
const secret = new TextEncoder().encode(
  process.env.AUTH_SECRET ?? "dev-only-secret-change-me-in-env-file-0000"
);

export type Session = { uid: string; role: string };

export const signSession = (s: Session) =>
  new SignJWT({ ...s })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(secret);

export async function verifySession(token?: string): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret);
    return { uid: String(payload.uid), role: String(payload.role) };
  } catch {
    return null;
  }
}

export const isStaff = (role?: string) => role === "PERSONNEL" || role === "ADMIN";
