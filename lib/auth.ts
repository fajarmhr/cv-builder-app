import { getIronSession } from "iron-session";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { readJsonWithLimit } from "@/lib/utils/request-body";

export interface SessionData {
  userId?: string;
  loginTime?: number;
}

export const SESSION_COOKIE_NAME = "cv-builder-session";
const sessionCookieOptions = {
  secure: process.env.NODE_ENV === "production",
  httpOnly: true,
  sameSite: "lax" as const,
  path: "/",
};
const AUTH_BODY_LIMIT = 128 * 1024;

function readSession(cookieStore: Awaited<ReturnType<typeof cookies>>) {
  const password = process.env.SESSION_SECRET;
  if (!password || password.length < 32) {
    throw new Error("SESSION_SECRET must be a random string of at least 32 characters");
  }

  return getIronSession<SessionData>(cookieStore, {
    password,
    cookieName: SESSION_COOKIE_NAME,
    cookieOptions: sessionCookieOptions,
  });
}

export async function getSession() {
  return readSession(await cookies());
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", { ...sessionCookieOptions, maxAge: 0 });
}

export async function readAuthBody(request: Request): Promise<Record<string, unknown>> {
  const body = await readJsonWithLimit(request, AUTH_BODY_LIMIT).catch((error: unknown) => {
    if (error instanceof SyntaxError) return null;
    throw error;
  });
  return body !== null && typeof body === "object" ? (body as Record<string, unknown>) : {};
}

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export function verifyPassword(
  password: string,
  hash: string
): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

/** Returns the logged-in user's id, or null if not authenticated. */
export async function getUserId(): Promise<string | null> {
  const user = await getCurrentUser();
  return user?.id ?? null;
}

/** Returns the logged-in user (id, username, fullName, role), or null. */
export async function getCurrentUser() {
  const cookieStore = await cookies();
  if (!cookieStore.has(SESSION_COOKIE_NAME)) return null;

  const { userId } = await readSession(cookieStore);
  if (!userId) return null;
  return prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, username: true, fullName: true, role: true },
  });
}

/** Returns the logged-in user only if they hold the ADMIN role, else null. */
export async function getCurrentAdmin() {
  const user = await getCurrentUser();
  return user?.role === "ADMIN" ? user : null;
}
