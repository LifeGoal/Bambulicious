"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { CartContextValue, CartProviderProps } from "@/types/components";
import type { StoreCart } from "@/types/shopify";

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: CartProviderProps) {
    const [cart, setCart] = useState<StoreCart | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [isBusy, setIsBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        let active = true;
        fetch("/api/cart").then((res) => (res.ok ? res.json() : null)).then((data) => { if (active && data?.cart) setCart(data.cart); }).catch(() => {});
        return () => { active = false; };
    }, []);

    const openCart = useCallback(() => setIsOpen(true), []);
    const closeCart = useCallback(() => setIsOpen(false), []);

    const mutateCart = useCallback(async (method: "POST" | "PATCH" | "DELETE", body: Record<string, unknown>, openOnSuccess = false) => {
        setIsBusy(true);
        setError(null);
        try {
            const res = await fetch("/api/cart", {
                method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
            });
            const data = (await res.json()) as { cart?: StoreCart; error?: string };
            if (!res.ok) throw new Error(data.error || "Kunde inte uppdatera varukorgen.");
            if (data.cart) setCart(data.cart);
            if (openOnSuccess) setIsOpen(true);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Något gick fel med varukorgen.");
        } finally {
            setIsBusy(false);
        }
    }, []);

    const addItem = useCallback((merchandiseId: string, quantity = 1) => mutateCart("POST", { merchandiseId, quantity }, true), [mutateCart]);
    const updateQuantity = useCallback((lineId: string, quantity: number) => mutateCart("PATCH", { lineId, quantity }), [mutateCart]);
    const removeItem = useCallback((lineId: string) => mutateCart("DELETE", { lineId }), [mutateCart]);

    return (
        <CartContext.Provider value={{ cart, isOpen, isBusy, error, openCart, closeCart, addItem, updateQuantity, removeItem }}>
            {children}
        </CartContext.Provider>
    );
}

export function useCart(): CartContextValue {
    const context = useContext(CartContext);
    if (!context) throw new Error("useCart måste användas inuti CartProvider.");
    return context;
}