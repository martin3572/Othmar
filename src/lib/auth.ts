import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import type { AppRole } from "@/lib/item-schema";
import { SESSION_COOKIE, createSessionToken, verifySessionToken } from "@/lib/session";

export async function setSession(userId: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, createSessionToken(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getCurrentUser() {
  const store = await cookies();
  const session = verifySessionToken(store.get(SESSION_COOKIE)?.value);
  if (!session) return null;

  return prisma.user.findUnique({
    where: { id: session.userId },
    include: { character: true },
  });
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

export async function requireCharacter() {
  const user = await requireUser();
  if (!user.character) redirect("/create-character");
  return { user, character: user.character };
}

/** Backend role check. Frontend hiding is never the authorization boundary. */
export async function hasRole(role: AppRole): Promise<boolean> {
  const user = await getCurrentUser();
  return user?.role === role;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "admin") redirect("/game");
  return user;
}
