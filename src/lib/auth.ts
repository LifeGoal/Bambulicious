import crypto from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { and, eq, gt } from "drizzle-orm";
import { getDb } from "@/db";
import { sessions, users } from "@/db/schema";
import type { SessionUser } from "@/types/db";

export const SESSION_COOKIE = "bambulicious_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 14;

export function hashPassword(password: string): string {
    const salt = crypto.randomBytes(16).toString("hex");
    const derived = crypto.scryptSync(password, salt, 64).toString("hex");
    return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
    const [salt, expectedHex] = storedHash.split(":");
    if (!salt || !expectedHex) return false;
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, "hex");
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
}

function hashSessionToken(token: string): string {
    return crypto.createHash("sha256").update(token).digest("hex");
}

export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
    const db = getDb();
    const token = crypto.randomBytes(32).toString("hex");
    const sessionId = hashSessionToken(token);
    const expiresAt = new Date(Date.now() + SESSION_MAX_AGE * 1000);

    await db.insert(sessions).values({ id: sessionId, userId, expiresAt });
    return { token, expiresAt };
}

export async function destroySession(token: string): Promise<void> {
    const db = getDb();
    const sessionId = hashSessionToken(token);
    await db.delete(sessions).where(eq(sessions.id, sessionId));
}

export async function getCurrentUser(): Promise<SessionUser | null> {
    try {
        const cookieStore = await cookies();
        const token = cookieStore.get(SESSION_COOKIE)?.value;
        if (!token) return null;

        const db = getDb();
        const sessionId = hashSessionToken(token);
        const now = new Date();

        const rows = await db.select({
            id: users.id,
            email: users.email,
            name: users.name,
            role: users.role,
            createdAt: users.createdAt,
        }).from(sessions).innerJoin(users, eq(sessions.userId, users.id)).where(and(eq(sessions.id, sessionId), gt(sessions.expiresAt, now))).limit(1);

        const row = rows[0];
        if (!row) return null;

        return {
            id: row.id,
            email: row.email,
            name: row.name,
            role: row.role,
            createdAt: row.createdAt.toISOString(),
        };
    } catch {
        return null;
    }
}

export async function requireAdmin(): Promise<SessionUser> {
    const user = await getCurrentUser();
    if (!user) redirect("/login");
    if (user.role !== "admin") redirect("/");
    return user;
}

export async function getAdminApiUser(): Promise<SessionUser | null> {
    const user = await getCurrentUser();
    if (!user || user.role !== "admin") return null;
    return user;
}