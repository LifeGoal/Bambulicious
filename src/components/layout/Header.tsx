"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, Search, ShoppingBag, User, X } from "lucide-react";
import type { HeaderProps } from "@/types/components";

export function Header({ shopName, categories, solid = false }: HeaderProps) {
    const [scrolled, setScrolled] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 24);
        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const isSolid = solid || scrolled || mobileMenuOpen;
    const navCategories = categories.slice(0, 3);

    return (
        <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${isSolid ? "bg-white/95 text-neutral-900 shadow-xs backdrop-blur-md" : "bg-transparent text-white"}`}>
            <div className="mx-auto grid w-full max-w-7xl grid-cols-3 items-center px-6 py-5 lg:px-12">
                <div className="flex items-center gap-6">
                    <button type="button" onClick={() => setMobileMenuOpen((open) => !open)} aria-label="Öppna meny" className="flex items-center justify-center lg:hidden">
                        {mobileMenuOpen ? <X className="size-5" strokeWidth={1.5} /> : <Menu className="size-5" strokeWidth={1.5} />}
                    </button>

                    <nav aria-label="Huvudmeny" className="hidden items-center gap-7 text-sm font-normal lg:flex">
                        <Link href="/products" className="whitespace-nowrap transition-opacity hover:opacity-70">
                            Alla produkter
                        </Link>
                        {navCategories.map((category) => (
                            <Link key={category} href={`/products?kategori=${encodeURIComponent(category)}`} className="whitespace-nowrap transition-opacity hover:opacity-70">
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
                    {/* <div className="hidden items-center gap-6 md:flex">
                        <Link href="/admin/batch" className="transition-opacity hover:opacity-70">
                            Admin
                        </Link>
                        <Link href="/admin/logs" className="transition-opacity hover:opacity-70">
                            Loggar
                        </Link>
                    </div>

                    <div className={`hidden h-4 w-px md:block ${isSolid ? "bg-neutral-300" : "bg-white/30"}`} /> */}

                    <div className="flex items-center gap-4">
                        <Link href="/products?sok=1" aria-label="Sök produkter" className="transition-opacity hover:opacity-70">
                            <Search className="size-4" strokeWidth={1.5} />
                        </Link>
                        <Link href="/admin/batch" aria-label="Adminkonto" className="transition-opacity hover:opacity-70">
                            <User className="size-4" strokeWidth={1.5} />
                        </Link>
                        <button type="button" aria-label="Varukorg" className="transition-opacity hover:opacity-70">
                            <ShoppingBag className="size-4" strokeWidth={1.5} />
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