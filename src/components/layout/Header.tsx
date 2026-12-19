"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import type { HeaderProps } from "@/types/components";

export function Header({ shopName, categories, solid = false }: HeaderProps) {
    const pathname = usePathname();
    const { cart, openCart } = useCart();
    const [scrolled, setScrolled] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 24);
        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    if (pathname.startsWith("/admin")) return null;

    const isSolid = solid || pathname !== "/" || scrolled || mobileMenuOpen;
    const navCategories = categories.slice(0, 3);

    return (
        <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${isSolid ? "bg-white/95 text-neutral-900 shadow-xs backdrop-blur-md" : "bg-transparent text-white"}`}>
            <div className="mx-auto grid w-full max-w-7xl grid-cols-3 items-center px-6 py-5 lg:px-12">
                <div className="flex items-center gap-6">
                    <button type="button" onClick={() => setMobileMenuOpen((open) => !open)} aria-label="Öppna meny" className="flex items-center justify-center p-1 lg:hidden">
                        {mobileMenuOpen ? <X className="size-5" strokeWidth={2} /> : <Menu className="size-5" strokeWidth={2} />}
                    </button>

                    <nav aria-label="Huvudmeny" className="hidden items-center gap-7 text-sm font-normal lg:flex">
                        <Link href="/products" className="whitespace-nowrap transition-opacity hover:opacity-70 px-3 py-2">
                            Alla produkter
                        </Link>
                        {navCategories.map((category) => (
                            <Link key={category} href={`/products?kategori=${encodeURIComponent(category)}`} className="whitespace-nowrap transition-opacity hover:opacity-70 px-3 py-2">
                                {category}
                            </Link>
                        ))}
                    </nav>
                </div>

                <div className="flex justify-center">
                    <Link href="/" className="font-display text-base font-medium tracking-[0.22em] uppercase transition-opacity hover:opacity-80 sm:text-lg">
                        {shopName}
                    </Link>
                </div>

                <div className="flex items-center justify-end gap-5 text-sm font-normal">
                    <div className="flex items-center gap-2">
                        <Link href="/admin" aria-label="Adminkonto" className="p-1.5 transition-opacity hover:opacity-70">
                            <User className="size-5" strokeWidth={2} />
                        </Link>
                        <button type="button" onClick={openCart} aria-label="Öppna varukorg" className="flex items-center gap-1.5 p-1.5 transition-opacity hover:opacity-70">
                            <ShoppingBag className="size-5" strokeWidth={2} />
                            {cart && cart.totalQuantity > 0 ? <span className="text-xs font-medium">{cart.totalQuantity}</span> : null}
                        </button>
                    </div>
                </div>
            </div>

            {mobileMenuOpen ? (
                <nav aria-label="Mobilmeny" className="flex flex-col gap-4 border-t border-neutral-200 bg-white px-6 py-5 text-sm text-neutral-900 lg:hidden">
                    <Link href="/products" onClick={() => setMobileMenuOpen(false)} className="font-medium transition-opacity hover:opacity-70">
                        Alla produkter
                    </Link>
                    {categories.map((category) => (
                        <Link key={category} href={`/products?kategori=${encodeURIComponent(category)}`} onClick={() => setMobileMenuOpen(false)} className="transition-opacity hover:opacity-70">
                            {category}
                        </Link>
                    ))}
                    <div className="h-px w-full bg-neutral-200" />
                    {/* Admin-länkar till senare. Tror dock inte jag ska ha dem så här synliga. Kanske om man är inloggad som admin eventuellt dock. */}
                    {/* <Link href="/admin/batch" onClick={() => setMobileMenuOpen(false)} className="transition-opacity hover:opacity-70">
                        Admin
                    </Link>
                    <Link href="/admin/logs" onClick={() => setMobileMenuOpen(false)} className="transition-opacity hover:opacity-70">
                        Loggar
                    </Link> */}
                </nav>
            ) : null}
        </header>
    );
}