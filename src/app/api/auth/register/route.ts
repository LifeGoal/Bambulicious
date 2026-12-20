import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { createSession, hashPassword, SESSION_COOKIE, SESSION_MAX_AGE } from "@/lib/auth";

const registerSchema = z.object({
    name: z.string().trim().min(2, "Ange minst 2 tecken för namn.").max(120),
    email: z.string().trim().email("Ogiltig e-postadress.").max(255),
    password: z.string().min(8, "Lösenordet måste vara minst 8 tecken.").max(128),
});

export async function POST(request: Request) {
    try {
        const body = await request.json();
        const parsed = registerSchema.safeParse(body);
        if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Ogiltiga uppgifter." }, { status: 400 });

        const email = parsed.data.email.toLowerCase();
        const db = getDb();
        const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
        if (existing.length > 0) return NextResponse.json({ error: "Det finns redan ett konto med den e-postadressen." }, { status: 409 });

        const id = crypto.randomUUID();
        const now = new Date();
        await db.insert(users).values({
            id,
            email,
            name: parsed.data.name,
            passwordHash: hashPassword(parsed.data.password),
            role: "customer",
        });

        const { token } = await createSession(id);
        const response = NextResponse.json(
            { user: { id, email, name: parsed.data.name, role: "customer", createdAt: now.toISOString() } },
            { status: 201 }
        );

        response.cookies.set(SESSION_COOKIE, token, {
            httpOnly: true,
            sameSite: "lax",
            secure: process.env.NODE_ENV === "production",
            path: "/",
            maxAge: SESSION_MAX_AGE,
        });

        return response;
    } catch (error) {
        const message = error instanceof Error ? error.message : "Kunde inte skapa konto.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}