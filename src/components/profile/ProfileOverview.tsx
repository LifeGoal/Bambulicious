"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { formatMoney } from "@/lib/shopify/storefront";
import { OrderHistoryList } from "@/components/profile/OrderHistoryList";
import type { ProfileOverviewProps } from "@/types/components";

export function ProfileOverview({ user, orders, ordersError }: ProfileOverviewProps) {
    const router = useRouter();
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

    const memberSince = new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "long", day: "numeric" }).format(new Date(user.createdAt));
    const totalSpent = orders.reduce((sum, order) => sum + (Number.parseFloat(order.totalPrice.amount) || 0), 0);
    const currencyCode = orders[0]?.totalPrice.currencyCode ?? "SEK";

    return (
        <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-12 lg:gap-12">
            <aside className="flex flex-col gap-6 rounded-2xl bg-neutral-100 p-7 lg:sticky lg:top-28 lg:col-span-4">
                <div className="flex items-center gap-4">
                    <UserAvatar size="lg" />
                    <div className="flex min-w-0 flex-col gap-0.5">
                        <h1 className="truncate font-display text-2xl font-medium tracking-tight text-neutral-900">
                            {user.name}
                        </h1>
                        <p className="truncate text-sm text-neutral-600">{user.email}</p>
                    </div>
                </div>

                <dl className="flex flex-col gap-3 border-t border-neutral-200 pt-5 text-sm">
                    <div className="flex items-baseline justify-between gap-4">
                        <dt className="text-neutral-600">Medlem sedan</dt>
                        <dd className="font-medium text-neutral-900">{memberSince}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-4">
                        <dt className="text-neutral-600">Beställningar</dt>
                        <dd className="font-medium text-neutral-900">{orders.length} st</dd>
                    </div>
                    {orders.length > 0 ? (
                        <div className="flex items-baseline justify-between gap-4">
                            <dt className="text-neutral-600">Totalt handlat</dt>
                            <dd className="font-medium text-neutral-900">{formatMoney(String(totalSpent), currencyCode)}</dd>
                        </div>
                    ) : null}
                </dl>

                <button type="button" disabled={loggingOut} onClick={handleLogout} className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-900 hover:text-white disabled:opacity-50">
                    <LogOut className="size-4" strokeWidth={1.75} />
                    <span>{loggingOut ? "Loggar ut..." : "Logga ut"}</span>
                </button>
            </aside>

            <section className="flex flex-col gap-6 lg:col-span-8">
                <div className="flex items-baseline justify-between gap-4">
                    <h2 className="font-display text-3xl font-normal tracking-tight text-neutral-900">
                        Mina beställningar
                    </h2>
                    {orders.length > 0 ? <span className="text-sm text-neutral-600">{orders.length} st</span> : null}
                </div>

                <OrderHistoryList orders={orders} userEmail={user.email} error={ordersError} />
            </section>
        </div>
    );
}