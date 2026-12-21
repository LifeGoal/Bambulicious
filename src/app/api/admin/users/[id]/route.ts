import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { getAdminApiUser } from "@/lib/auth";
import type { AdminUserRouteContext } from "@/types/components";

const updateUserRoleSchema = z.object({
    role: z.enum(["customer", "admin"]),
});

export async function PATCH(request: Request, context: AdminUserRouteContext) {
    const admin = await getAdminApiUser();
    if (!admin) return NextResponse.json({ error: "Åtkomst nekad." }, { status: 403 });

    try {
        const { id } = await context.params;
        const body = await request.json();
        const parsed = updateUserRoleSchema.safeParse(body);
        if (!parsed.success) return NextResponse.json({ error: "Ogiltig roll." }, { status: 400 });
        if (id === admin.id && parsed.data.role !== "admin") return NextResponse.json({ error: "Du kan inte ta bort din egen administratörsroll." }, { status: 400 });

        const db = getDb();
        const existing = await db.select({ id: users.id }).from(users).where(eq(users.id, id)).limit(1);
        if (existing.length === 0) return NextResponse.json({ error: "Användaren hittades inte." }, { status: 404 });

        await db.update(users).set({ role: parsed.data.role }).where(eq(users.id, id));
        return NextResponse.json({ ok: true, id, role: parsed.data.role });
    } catch (err) {
        const message = err instanceof Error ? err.message : "Kunde inte uppdatera användarroll.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

export async function DELETE(_request: Request, context: AdminUserRouteContext) {
    const admin = await getAdminApiUser();
    if (!admin) return NextResponse.json({ error: "Åtkomst nekad." }, { status: 403 });

    try {
        const { id } = await context.params;
        if (id === admin.id) return NextResponse.json({ error: "Du kan inte ta bort ditt eget konto." }, { status: 400 });

        const db = getDb();
        const existing = await db.select({ id: users.id }).from(users).where(eq(users.id, id)).limit(1);
        if (existing.length === 0) return NextResponse.json({ error: "Användaren hittades inte." }, { status: 404 });

        await db.delete(users).where(eq(users.id, id));
        return NextResponse.json({ ok: true, id });
    } catch (err) {
        const message = err instanceof Error ? err.message : "Kunde inte ta bort användaren.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}