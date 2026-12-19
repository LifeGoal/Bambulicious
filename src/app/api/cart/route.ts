import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { addCartLines, createCart, getCart, removeCartLines, updateCartLines } from "@/lib/shopify/storefront";

const CART_COOKIE = "bambulicious_cart_id";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 14;

function setCartCookie(response: NextResponse, cartId: string) {
    response.cookies.set(CART_COOKIE, cartId, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: COOKIE_MAX_AGE,
    });
}

export async function GET() {
    try {
        const cookieStore = await cookies();
        const cartId = cookieStore.get(CART_COOKIE)?.value;
        if (!cartId) return NextResponse.json({ cart: null });

        const cart = await getCart(cartId);
        if (!cart) {
            const response = NextResponse.json({ cart: null });
            response.cookies.delete(CART_COOKIE);
            return response;
        }
        return NextResponse.json({ cart });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Kunde inte hämta varukorgen.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

export async function POST(request: Request) {
    try {
        const body = (await request.json()) as { merchandiseId?: string; quantity?: number };
        const merchandiseId = body.merchandiseId?.trim();
        const quantity = Math.max(1, Math.min(99, Math.round(body.quantity ?? 1)));
        if (!merchandiseId) return NextResponse.json({ error: "merchandiseId saknas." }, { status: 400 });

        const cookieStore = await cookies();
        const existingCartId = cookieStore.get(CART_COOKIE)?.value;

        let cart = null;
        if (existingCartId) {
            try {
                cart = await addCartLines(existingCartId, [{ merchandiseId, quantity }]);
            } catch {
                cart = null;
            }
        }
        if (!cart) cart = await createCart([{ merchandiseId, quantity }]);

        const response = NextResponse.json({ cart });
        setCartCookie(response, cart.id);
        return response;
    } catch (error) {
        const message = error instanceof Error ? error.message : "Kunde inte lägga till i varukorgen.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

export async function PATCH(request: Request) {
    try {
        const body = (await request.json()) as { lineId?: string; quantity?: number };
        const lineId = body.lineId?.trim();
        const quantity = Math.round(body.quantity ?? 0);
        if (!lineId) return NextResponse.json({ error: "lineId saknas." }, { status: 400 });

        const cookieStore = await cookies();
        const cartId = cookieStore.get(CART_COOKIE)?.value;
        if (!cartId) return NextResponse.json({ error: "Ingen aktiv varukorg." }, { status: 404 });

        const cart = quantity <= 0 ? await removeCartLines(cartId, [lineId]) : await updateCartLines(cartId, [{ id: lineId, quantity: Math.min(99, quantity) }]);
        return NextResponse.json({ cart });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Kunde inte uppdatera varukorgen.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}

export async function DELETE(request: Request) {
    try {
        const body = (await request.json()) as { lineId?: string };
        const lineId = body.lineId?.trim();
        if (!lineId) return NextResponse.json({ error: "lineId saknas." }, { status: 400 });

        const cookieStore = await cookies();
        const cartId = cookieStore.get(CART_COOKIE)?.value;
        if (!cartId) return NextResponse.json({ error: "Ingen aktiv varukorg." }, { status: 404 });

        const cart = await removeCartLines(cartId, [lineId]);
        return NextResponse.json({ cart });
    } catch (error) {
        const message = error instanceof Error ? error.message : "Kunde inte ta bort produkten.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}