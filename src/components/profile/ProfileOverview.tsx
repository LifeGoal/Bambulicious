"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { getUserInitials } from "@/lib/user";
import type { ProfileOverviewProps } from "@/types/components";

export function ProfileOverview({ user }: ProfileOverviewProps) {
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

    return (
        <div className="flex flex-col gap-12">
            <div className="flex flex-col justify-between gap-6 border-b border-neutral-200 pb-8 sm:flex-row sm:items-center">
                <div className="flex items-center gap-4">
                    <div className="flex size-14 shrink-0 items-center justify-center rounded-full bg-neutral-900 font-display text-lg font-medium text-white">
                        {getUserInitials(user.name)}
                    </div>
                    <div className="flex flex-col gap-1">
                        <h1 className="font-display text-3xl font-normal tracking-tight text-neutral-900 sm:text-4xl">
                            {user.name}
                        </h1>
                        <p className="text-sm text-neutral-600">
                            {user.email}
                        </p>
                        <p className="text-sm text-neutral-600">
                            Medlem sedan: {memberSince}
                        </p>
                    </div>
                </div>

                <button type="button" disabled={loggingOut} onClick={handleLogout} className="flex w-fit items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-100 disabled:opacity-50">
                    <LogOut className="size-4" strokeWidth={1.75} />
                    <span>{loggingOut ? "Loggar ut..." : "Logga ut"}</span>
                </button>
            </div>

            <section className="flex flex-col gap-6">
                <div className="flex items-baseline justify-between gap-4 border-b border-neutral-200 pb-4">
                    <h2 className="font-display text-2xl font-normal tracking-tight text-neutral-900">
                        Mina beställningar
                    </h2>
                </div>

                <div className="flex flex-col items-start gap-4 rounded-2xl bg-neutral-100 p-8">
                    <p className="text-sm text-neutral-600">
                        Här visas dina beställningar kopplade till din e-postadress: {user.email}.
                    </p>
                    <Link href="/products" className="rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800">
                        Utforska sortimentet
                    </Link>
                </div>
            </section>
        </div>
    );
}