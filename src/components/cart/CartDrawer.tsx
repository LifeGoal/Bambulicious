"use client";

import { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "./CartProvider";
import { formatMoney } from "@/lib/shopify/storefront";
import { trackBeginCheckout, trackRemoveFromCart } from "@/lib/analytics/gtm";

export function CartDrawer() {
    const { cart, isOpen, isBusy, error, closeCart, updateQuantity, removeItem } = useCart();

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") closeCart(); };
        document.addEventListener("keydown", onKeyDown);
        document.body.style.overflow = "hidden";
        return () => {
            document.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = "";
        };
    }, [isOpen, closeCart]);

    const lines = cart?.lines ?? [];
    const totalQuantity = cart?.totalQuantity ?? 0;

    return (
        <AnimatePresence>
            {isOpen ? (
                <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Varukorg">
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} onClick={closeCart} className="fixed inset-0 bg-neutral-950/40 backdrop-blur-xs" />

                    <motion.aside initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "tween", duration: 0.25, ease: "easeOut" }} className="relative z-10 flex h-full w-full max-w-md flex-col bg-white text-neutral-900 shadow-2xl">
                        <div className="flex items-center justify-between gap-4 border-b border-neutral-200 px-6 py-5">
                            <div className="flex items-baseline gap-2.5">
                                <h2 className="font-display text-xl font-normal text-neutral-900">Varukorg</h2>
                                <span className="text-sm text-neutral-500">({totalQuantity})</span>
                            </div>
                            <button type="button" onClick={closeCart} aria-label="Stäng varukorg" className="rounded-lg p-1.5 text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900">
                                <X className="size-5" strokeWidth={2} />
                            </button>
                        </div>

                        {error ? (
                            <div className="border-b border-red-200 bg-red-50 px-6 py-3 text-xs text-red-700">
                                {error}
                            </div>
                        ) : null}

                        <div className="flex flex-1 flex-col overflow-y-auto px-6 py-6">
                            {lines.length === 0 ? (
                                <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
                                    <ShoppingBag className="size-8 text-neutral-300" strokeWidth={1.5} />
                                    <div className="flex flex-col gap-1">
                                        <p className="text-sm font-medium text-neutral-900">Tom varukorg</p>
                                        <p className="text-xs text-neutral-500">Lägg till varor i din varukorg.</p>
                                    </div>
                                    <Link href="/products" onClick={closeCart} className="rounded-lg bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800">
                                        Utforska sortimentet
                                    </Link>
                                </div>
                            ) : (
                                <ul className="flex flex-col divide-y divide-neutral-200">
                                    {lines.map((line) => {
                                        const variantLabel = line.merchandise.title !== "Default Title" ? line.merchandise.title : "";
                                        const img = line.merchandise.image;

                                        return (
                                            <li key={line.id} className="flex gap-4 py-5 first:pt-0 last:pb-0">
                                                <Link href={`/products/${line.merchandise.product.handle}`} onClick={closeCart} className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-neutral-100 p-2">
                                                    {img ? (
                                                        <Image src={img.url} alt={img.altText ?? line.merchandise.product.title} width={64} height={64} loading="lazy" className="size-full object-contain" />
                                                    ) : <span className="text-xs text-neutral-600">Bild</span>}
                                                </Link>

                                                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                                                    <div className="flex items-start justify-between gap-3">
                                                        <div className="flex min-w-0 flex-col gap-0.5">
                                                            <Link href={`/products/${line.merchandise.product.handle}`} onClick={closeCart} className="truncate text-sm font-medium text-neutral-900 hover:opacity-70">
                                                                {line.merchandise.product.title}
                                                            </Link>
                                                            {variantLabel ? <span className="truncate text-xs text-neutral-500">{variantLabel}</span> : null}
                                                        </div>
                                                        <span className="shrink-0 whitespace-nowrap text-sm font-medium text-neutral-900">
                                                            {formatMoney(line.cost.totalAmount.amount, line.cost.totalAmount.currencyCode)}
                                                        </span>
                                                    </div>

                                                    <div className="flex items-center justify-between gap-3">
                                                        <div className="flex items-center gap-1 rounded-lg bg-neutral-100 px-1 py-0.5">
                                                            <button type="button" disabled={isBusy} onClick={() => { if (line.quantity <= 1) trackRemoveFromCart(line); updateQuantity(line.id, line.quantity - 1); }} aria-label="Minska antal" className="flex size-7 items-center justify-center rounded-md text-neutral-700 transition-colors hover:bg-neutral-200 disabled:opacity-40">
                                                                <Minus className="size-3.5" strokeWidth={1.5} />
                                                            </button>
                                                            <span className="min-w-6 text-center text-xs font-medium text-neutral-900">{line.quantity}</span>
                                                            <button type="button" disabled={isBusy} onClick={() => updateQuantity(line.id, line.quantity + 1)} aria-label="Öka antal" className="flex size-7 items-center justify-center rounded-md text-neutral-700 transition-colors hover:bg-neutral-200 disabled:opacity-40">
                                                                <Plus className="size-3.5" strokeWidth={1.5} />
                                                            </button>
                                                        </div>

                                                        <button type="button" disabled={isBusy} onClick={() => { trackRemoveFromCart(line); removeItem(line.id); }} aria-label="Ta bort produkt" className="rounded-md p-1.5 text-neutral-600 transition-colors hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-40">
                                                            <Trash2 className="size-4" strokeWidth={1.5} />
                                                        </button>
                                                    </div>
                                                </div>
                                            </li>
                                        );
                                    })}
                                </ul>
                            )}
                        </div>

                        {cart && lines.length > 0 ? (
                            <div className="flex flex-col gap-4 border-t border-neutral-200 px-6 py-5">
                                <div className="flex flex-col gap-1">
                                    <div className="flex items-baseline justify-between gap-4">
                                        <span className="text-sm text-neutral-600">Delsumma</span>
                                        <span className="text-base font-medium text-neutral-900">
                                            {formatMoney(cart.cost.subtotalAmount.amount, cart.cost.subtotalAmount.currencyCode)}
                                        </span>
                                    </div>
                                    <p className="text-xs text-neutral-600">Frakt och eventuella rabatter beräknas i kassan.</p>
                                </div>

                                <div className="flex flex-col gap-2.5">
                                    <a href={cart.checkoutUrl} onClick={() => trackBeginCheckout(cart)} className="flex w-full items-center justify-center rounded-xl bg-neutral-900 px-6 py-3.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800">
                                        Gå till kassan
                                    </a>
                                    <button type="button" onClick={closeCart} className="flex w-full items-center justify-center rounded-xl border border-neutral-300 bg-white px-6 py-3 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-100">
                                        Fortsätt handla
                                    </button>
                                </div>
                            </div>
                        ) : null}
                    </motion.aside>
                </div>
            ) : null}
        </AnimatePresence>
    );
}