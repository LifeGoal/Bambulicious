import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { getAdminApiUser } from "@/lib/auth";

export async function GET() {
    const admin = await getAdminApiUser();
    if (!admin) return NextResponse.json({ error: "Åtkomst nekad." }, { status: 403 });

    try {
        const db = getDb();
        const rows = await db.select({
            id: users.id,
            email: users.email,
            name: users.name,
            role: users.role,
            createdAt: users.createdAt,
        }).from(users).orderBy(desc(users.createdAt));

        return NextResponse.json({ users: rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() })) });
    } catch (err) {
        const message = err instanceof Error ? err.message : "Kunde inte hämta användare.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}