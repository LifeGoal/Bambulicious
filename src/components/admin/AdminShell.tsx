"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, LayoutDashboard, LogOut, Menu, ScrollText, ShoppingBag, SlidersHorizontal, Users, X } from "lucide-react";
import { UserAvatar } from "@/components/ui/UserAvatar";
import type { AdminShellProps } from "@/types/components";

const NAV_ITEMS = [
    { href: "/admin", label: "Översikt", icon: LayoutDashboard, exact: true },
    { href: "/admin/orders", label: "Ordrar", icon: ShoppingBag, exact: false },
    { href: "/admin/users", label: "Användare", icon: Users, exact: false },
    { href: "/admin/batch", label: "Batch Studio", icon: SlidersHorizontal, exact: false },
    { href: "/admin/logs", label: "Loggar", icon: ScrollText, exact: false },
];

export function AdminShell({ user, children }: AdminShellProps) {
    const pathname = usePathname();
    const router = useRouter();
    const [mobileOpen, setMobileOpen] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const handleLogout = async () => {
        setLoggingOut(true);
        try {
            await fetch("/api/auth/logout", { method: "POST" });
            router.push("/");
            router.refresh();
        } finally {
            setLoggingOut(false);
        }
    };

    const isActive = (href: string, exact: boolean) => exact ? pathname === href : pathname.startsWith(href);

    return (
        <div className="flex min-h-screen flex-col bg-white text-neutral-900 lg:flex-row">
            <aside className="hidden w-64 shrink-0 flex-col justify-between border-r border-neutral-200 bg-neutral-100 p-6 lg:sticky lg:top-0 lg:flex lg:h-screen">
                <div className="flex flex-col gap-8">
                    <div className="flex flex-col gap-1 px-2">
                        <Link href="/admin" className="font-display text-base font-medium tracking-[0.22em] text-neutral-900 uppercase transition-opacity hover:opacity-75">
                            Bambulicious
                        </Link>
                        <span className="text-sm text-neutral-600">Adminpanel</span>
                    </div>

                    <nav aria-label="Adminmeny" className="flex flex-col gap-1.5">
                        {NAV_ITEMS.map((item) => {
                            const Icon = item.icon;
                            const active = isActive(item.href, item.exact);
                            return (
                                <Link key={item.href} href={item.href} className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${active ? "bg-neutral-900 text-white" : "text-neutral-700 hover:bg-neutral-200/70 hover:text-neutral-900"}`}>
                                    <Icon className="size-4 shrink-0" strokeWidth={1.75} />
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>
                </div>

                <div className="flex flex-col gap-4 border-t border-neutral-200 pt-5">
                    <Link href="/" className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-neutral-200/70 hover:text-neutral-900">
                        <ArrowLeft className="size-4" strokeWidth={1.75} />
                        <span>Till butiken</span>
                    </Link>

                    <div className="flex items-center gap-3 rounded-xl bg-white p-3">
                        <UserAvatar size="md" />
                        <div className="flex min-w-0 flex-1 flex-col">
                            <span className="truncate text-sm font-medium text-neutral-900">{user.name}</span>
                            <span className="truncate text-xs text-neutral-600">{user.email}</span>
                        </div>
                    </div>

                    <button type="button" disabled={loggingOut} onClick={handleLogout} className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-900 hover:text-white disabled:opacity-50">
                        <LogOut className="size-4" strokeWidth={1.75} />
                        <span>{loggingOut ? "Loggar ut..." : "Logga ut"}</span>
                    </button>
                </div>
            </aside>

            <div className="flex items-center justify-between border-b border-neutral-200 bg-neutral-100 px-6 py-4 lg:hidden">
                <Link href="/admin" className="font-display text-base font-medium tracking-[0.22em] text-neutral-900 uppercase">
                    Bambulicious Admin
                </Link>
                <button type="button" onClick={() => setMobileOpen((open) => !open)} aria-label="Öppna adminmeny" className="flex items-center justify-center rounded-lg p-1.5 text-neutral-900">
                    {mobileOpen ? <X className="size-5" strokeWidth={2} /> : <Menu className="size-5" strokeWidth={2} />}
                </button>
            </div>

            {mobileOpen ? (
                <nav aria-label="Mobil adminmeny" className="flex flex-col gap-2 border-b border-neutral-200 bg-neutral-100 px-6 py-4 lg:hidden">
                    {NAV_ITEMS.map((item) => {
                        const Icon = item.icon;
                        const active = isActive(item.href, item.exact);
                        return (
                            <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${active ? "bg-neutral-900 text-white" : "text-neutral-700 hover:bg-neutral-200/70"}`}>
                                <Icon className="size-4 shrink-0" strokeWidth={1.75} />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                    <div className="my-2 h-px bg-neutral-200" />
                    <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-2.5 px-4 py-2 text-sm font-medium text-neutral-700">
                        <ArrowLeft className="size-4" strokeWidth={1.75} />
                        <span>Till butiken</span>
                    </Link>
                    <button type="button" disabled={loggingOut} onClick={handleLogout} className="flex items-center gap-2.5 px-4 py-2 text-left text-sm font-medium text-neutral-700 disabled:opacity-50">
                        <LogOut className="size-4" strokeWidth={1.75} />
                        <span>{loggingOut ? "Loggar ut..." : "Logga ut"}</span>
                    </button>
                </nav>
            ) : null}

            <div className="flex min-w-0 flex-1 flex-col">
                <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col px-6 py-10 lg:px-12 lg:py-12">
                    {children}
                </div>
            </div>
        </div>
    );
}