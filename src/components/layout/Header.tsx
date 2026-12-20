"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronDown, LogOut, Menu, ShieldCheck, ShoppingBag, User, X } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { getFirstName, getUserInitials } from "@/lib/user";
import type { HeaderProps } from "@/types/components";

export function Header({ shopName, categories, solid = false, user }: HeaderProps) {
    const pathname = usePathname();
    const router = useRouter();
    const { cart, openCart } = useCart();
    const [scrolled, setScrolled] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);
    const userMenuRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 24);
        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    useEffect(() => {
        setUserMenuOpen(false);
        setMobileMenuOpen(false);
    }, [pathname]);

    useEffect(() => {
        if (!userMenuOpen) return;
        const handleClickOutside = (event: MouseEvent) => {
            if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) setUserMenuOpen(false);
        };

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setUserMenuOpen(false);
        };

        document.addEventListener("mousedown", handleClickOutside);
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [userMenuOpen]);

    if (pathname.startsWith("/admin")) return null;

    const handleLogout = async () => {
        setLoggingOut(true);
        try {
            await fetch("/api/auth/logout", { method: "POST" });
            setUserMenuOpen(false);
            setMobileMenuOpen(false);
            if (pathname.startsWith("/profile") || pathname.startsWith("/admin")) router.push("/");
            router.refresh();
        } finally {
            setLoggingOut(false);
        }
    };

    const isSolid = solid || pathname !== "/" || scrolled || mobileMenuOpen;
    const navCategories = categories.slice(0, 3);
    const firstName = user ? getFirstName(user.name) : "";
    const initials = user ? getUserInitials(user.name) : "";

    return (
        <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-300 ${isSolid ? "bg-white/95 text-neutral-900 shadow-xs backdrop-blur-md" : "bg-transparent text-white"}`}>
            <div className="mx-auto grid w-full max-w-7xl grid-cols-3 items-center px-6 py-5 lg:px-12">
                <div className="flex items-center gap-6">
                    <button type="button" onClick={() => setMobileMenuOpen((open) => !open)} aria-label="Öppna meny" className="flex items-center justify-center p-1 lg:hidden">
                        {mobileMenuOpen ? <X className="size-5" strokeWidth={2} /> : <Menu className="size-5" strokeWidth={2} />}
                    </button>

                    <nav aria-label="Huvudmeny" className="hidden items-center gap-7 text-sm font-normal lg:flex">
                        <Link href="/products" className="whitespace-nowrap px-3 py-2 transition-opacity hover:opacity-70">
                            Alla produkter
                        </Link>
                        {navCategories.map((category) => (
                            <Link key={category} href={`/products?kategori=${encodeURIComponent(category)}`} className="whitespace-nowrap px-3 py-2 transition-opacity hover:opacity-70">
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

                <div className="flex items-center justify-end gap-3 text-sm font-normal">
                    {user ? (
                        <div ref={userMenuRef} onMouseEnter={() => setUserMenuOpen(true)} onMouseLeave={() => setUserMenuOpen(false)} className="relative">
                            <button type="button" onClick={() => setUserMenuOpen((open) => !open)} aria-haspopup="menu" aria-expanded={userMenuOpen} aria-label={`Kontomeny för ${firstName}`} className="flex items-center gap-2 rounded-full py-1 pr-2 pl-1 transition-opacity hover:opacity-80">
                                <span className={`flex size-7 items-center justify-center rounded-full text-xs font-medium ${isSolid ? "bg-neutral-900 text-white" : "bg-white text-neutral-900"}`}>
                                    {initials}
                                </span>
                                <span className="hidden max-w-28 truncate text-sm font-medium sm:inline">
                                    {firstName}
                                </span>
                                <ChevronDown className={`hidden size-3.5 transition-transform sm:block ${userMenuOpen ? "rotate-180" : ""}`} strokeWidth={2} />
                            </button>

                            {userMenuOpen ? (
                                <div role="menu" className="absolute right-0 top-full w-48 pt-2">
                                    <div className="flex flex-col gap-1 rounded-xl border border-neutral-200 bg-white p-1.5 text-neutral-900 shadow-lg">
                                        <Link href="/profile" role="menuitem" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900">
                                            <User className="size-4" strokeWidth={1.75} />
                                            <span>Profil</span>
                                        </Link>

                                        {user.role === "admin" ? (
                                            <Link href="/admin" role="menuitem" onClick={() => setUserMenuOpen(false)} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900">
                                                <ShieldCheck className="size-4" strokeWidth={1.75} />
                                                <span>Admin</span>
                                            </Link>
                                        ) : null}

                                        <div className="my-1 h-px bg-neutral-200" />

                                        <button type="button" role="menuitem" disabled={loggingOut} onClick={handleLogout} className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-neutral-700 transition-colors hover:bg-neutral-100 hover:text-neutral-900 disabled:opacity-50">
                                            <LogOut className="size-4" strokeWidth={1.75} />
                                            <span>{loggingOut ? "Loggar ut..." : "Logga ut"}</span>
                                        </button>
                                    </div>
                                </div>
                            ) : null}
                        </div>
                    ) : (
                        <Link href="/login" aria-label="Logga in" className="p-1.5 transition-opacity hover:opacity-70">
                            <User className="size-5" strokeWidth={2} />
                        </Link>
                    )}

                    <button type="button" onClick={openCart} aria-label="Öppna varukorg" className="flex items-center gap-1.5 p-1.5 transition-opacity hover:opacity-70">
                        <ShoppingBag className="size-5" strokeWidth={2} />
                        {cart && cart.totalQuantity > 0 ? <span className="text-xs font-medium">{cart.totalQuantity}</span> : null}
                    </button>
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
                    {user ? (
                        <>
                            <Link href="/profile" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2.5 font-medium transition-opacity hover:opacity-70">
                                <span className="flex size-6 items-center justify-center rounded-full bg-neutral-900 text-xs font-medium text-white">
                                    {initials}
                                </span>
                                <span>Profil ({firstName})</span>
                            </Link>
                            {user.role === "admin" ? (
                                <Link href="/admin" onClick={() => setMobileMenuOpen(false)} className="font-medium transition-opacity hover:opacity-70">
                                    Admin
                                </Link>
                            ) : null}
                            <button type="button" disabled={loggingOut} onClick={handleLogout} className="w-fit text-left text-neutral-600 transition-opacity hover:opacity-70 disabled:opacity-50">
                                {loggingOut ? "Loggar ut..." : "Logga ut"}
                            </button>
                        </>
                    ) : (
                        <>
                            <Link href="/login" onClick={() => setMobileMenuOpen(false)} className="font-medium transition-opacity hover:opacity-70">
                                Logga in
                            </Link>
                            <Link href="/register" onClick={() => setMobileMenuOpen(false)} className="transition-opacity hover:opacity-70">
                                Skapa konto
                            </Link>
                        </>
                    )}
                </nav>
            ) : null}
        </header>
    );
}