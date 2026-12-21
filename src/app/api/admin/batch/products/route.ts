import { NextResponse } from "next/server";
import { getAdminApiUser } from "@/lib/auth";
import { getAdminBatchCatalog } from "@/lib/shopify/admin";

export async function GET() {
    const admin = await getAdminApiUser();
    if (!admin) return NextResponse.json({ error: "Åtkomst nekad." }, { status: 403 });

    try {
        const catalog = await getAdminBatchCatalog();
        return NextResponse.json(catalog);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Kunde inte hämta produktkatalog.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}