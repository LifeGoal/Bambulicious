import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { createSession, SESSION_COOKIE, SESSION_MAX_AGE, verifyPassword } from "@/lib/auth";

const loginSchema = z.object({
    email: z.string().trim().email("Ogiltig e-postadress."),
    password: z.string().min(1, "Ange lösenord."),
});

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const parsed = loginSchema.safeParse(body);
        if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Ogiltiga uppgifter." }, { status: 400 });

        const email = parsed.data.email.toLowerCase();
        const db = getDb();
        const rows = await db.select().from(users).where(eq(users.email, email)).limit(1);
        const user = rows[0];

        if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) return NextResponse.json({ error: "Fel e-postadress eller lösenord." }, { status: 401 });

        const { token } = await createSession(user.id);
        const response = NextResponse.json({ user: { id: user.id, email: user.email, name: user.name, role: user.role, createdAt: user.createdAt.toISOString() } });

        response.cookies.set(SESSION_COOKIE, token, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: SESSION_MAX_AGE,
        });
        return response;
    } catch (error) {
        const message = error instanceof Error ? error.message : "Kunde inte logga in.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}