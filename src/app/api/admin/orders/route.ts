import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminApiUser } from "@/lib/auth";
import { getAdminOrders, updateAdminOrder } from "@/lib/shopify/admin";

const updateOrderSchema = z.object({
    orderId: z.string().min(1, "Order-ID saknas."),
    note: z.string().max(2000).optional(),
    tags: z.array(z.string().trim().min(1).max(60)).max(30).optional(),
});

export async function GET() {
    const admin = await getAdminApiUser();
    if (!admin) return NextResponse.json({ error: "Åtkomst nekad." }, { status: 403 });

    const result = await getAdminOrders(50);
    if (result.error) return NextResponse.json({ error: result.error, orders: [] }, { status: 502 });

    return NextResponse.json({ orders: result.orders });
}

export async function PATCH(request: Request) {
    const admin = await getAdminApiUser();
    if (!admin) return NextResponse.json({ error: "Åtkomst nekad." }, { status: 403 });

    try {
        const body = await request.json();
        const parsed = updateOrderSchema.safeParse(body);
        if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Ogiltig data." }, { status: 400 });

        const result = await updateAdminOrder(parsed.data.orderId, { note: parsed.data.note, tags: parsed.data.tags });
        if (!result.ok) return NextResponse.json({ error: result.error ?? "Kunde inte uppdatera ordern." }, { status: 400 });

        return NextResponse.json({ order: result.order });
    } catch (err) {
        const message = err instanceof Error ? err.message : "Kunde inte uppdatera ordern.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}