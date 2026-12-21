"use client";

import { useMemo, useState } from "react";
import { Search, Trash2 } from "lucide-react";
import { UserAvatar } from "@/components/ui/UserAvatar";
import type { AdminUsersManagerProps } from "@/types/components";
import type { AdminUserRow, UserRole } from "@/types/db";

const ROLE_FILTERS = [
    { id: "all", label: "Alla" },
    { id: "admin", label: "Administratörer" },
    { id: "customer", label: "Kunder" },
] as const;

function formatDate(isoDate: string): string {
    return new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "short", day: "numeric" }).format(new Date(isoDate));
}

export function AdminUsersManager({ initialUsers, currentUserId }: AdminUsersManagerProps) {
    const [users, setUsers] = useState<AdminUserRow[]>(initialUsers);
    const [search, setSearch] = useState("");
    const [roleFilter, setRoleFilter] = useState<(typeof ROLE_FILTERS)[number]["id"]>("all");
    const [busyId, setBusyId] = useState<string | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const filteredUsers = useMemo(() => {
        const q = search.trim().toLowerCase();
        return users.filter((user) => {
            if (roleFilter !== "all" && user.role !== roleFilter) return false;
            if (!q) return true;
            return user.name.toLowerCase().includes(q) || user.email.toLowerCase().includes(q);
        });
    }, [users, search, roleFilter]);

    const handleRoleChange = async (userId: string, nextRole: UserRole) => {
        setBusyId(userId);
        setError(null);
        try {
            const res = await fetch(`/api/admin/users/${userId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ role: nextRole }),
            });
            const data = (await res.json()) as { error?: string };
            if (!res.ok) throw new Error(data.error || "Kunde inte uppdatera roll.");

            setUsers((prev) => prev.map((item) => item.id === userId ? { ...item, role: nextRole } : item));
        } catch (err) {
            setError(err instanceof Error ? err.message : "Kunde inte uppdatera roll.");
        } finally {
            setBusyId(null);
        }
    };

    const handleDelete = async (userId: string) => {
        setBusyId(userId);
        setError(null);
        try {
            const res = await fetch(`/api/admin/users/${userId}`, { method: "DELETE" });
            const data = (await res.json()) as { error?: string };
            if (!res.ok) throw new Error(data.error || "Kunde inte ta bort kontot.");

            setUsers((prev) => prev.filter((item) => item.id !== userId));
            setConfirmDeleteId(null);
        } catch (err) {
            setError(err instanceof Error ? err.message : "Kunde inte ta bort kontot.");
        } finally {
            setBusyId(null);
        }
    };

    const adminCount = users.filter((u) => u.role === "admin").length;

    return (
        <div className="flex flex-col gap-8">
            <div className="flex flex-col gap-1.5">
                <h1 className="font-display text-3xl font-normal tracking-tight text-neutral-900 sm:text-4xl">
                    Användare
                </h1>
                <p className="text-sm text-neutral-600">
                    {users.length} registrerade konton ({adminCount} administratör{adminCount === 1 ? "" : "er"}).
                </p>
            </div>

            {error ? (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {error}
                </div>
            ) : null}

            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="relative w-full md:max-w-sm">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-500" strokeWidth={1.75} />
                    <input id="admin-users-search" type="search" aria-label="Sök användare" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Sök namn eller e-postadress..." className="w-full rounded-xl bg-neutral-100 py-2.5 pr-4 pl-10 text-sm text-neutral-900 placeholder:text-neutral-500 focus:ring-2 focus:ring-neutral-900 focus:outline-none" />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {ROLE_FILTERS.map((item) => (
                        <button key={item.id} type="button" onClick={() => setRoleFilter(item.id)} className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${roleFilter === item.id ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200/80 hover:text-neutral-900"}`}>
                            {item.label}
                        </button>
                    ))}
                </div>
            </div>

            {filteredUsers.length === 0 ? (
                <div className="rounded-2xl bg-neutral-100 p-8 text-sm text-neutral-600">
                    Inga användare matchar din sökning.
                </div>
            ) : (
                <div className="flex flex-col gap-3 rounded-2xl bg-neutral-100 p-5 sm:p-6">
                    {filteredUsers.map((user) => {
                        const isSelf = user.id === currentUserId;
                        const isBusy = busyId === user.id;
                        const isConfirming = confirmDeleteId === user.id;

                        return (
                            <div key={user.id} className="flex flex-col justify-between gap-4 rounded-xl bg-white p-4 sm:flex-row sm:items-center sm:p-5">
                                <div className="flex min-w-0 items-center gap-3.5">
                                    <UserAvatar size="md" />
                                    <div className="flex min-w-0 flex-col gap-0.5">
                                        <div className="flex items-center gap-2">
                                            <span className="truncate text-base font-medium text-neutral-900">{user.name}</span>
                                            {isSelf ? <span className="rounded-full bg-neutral-100 px-2.5 py-0.5 text-xs font-medium text-neutral-700">Du</span> : null}
                                        </div>
                                        <span className="truncate text-sm text-neutral-600">
                                            {user.email} / Registrerad {formatDate(user.createdAt)}
                                        </span>
                                    </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                                    <select aria-label={`Roll för ${user.name}`} value={user.role} disabled={isSelf || isBusy} onChange={(e) => handleRoleChange(user.id, e.target.value as UserRole)} className="rounded-xl bg-neutral-100 px-3.5 py-2 text-sm font-medium text-neutral-900 focus:ring-2 focus:ring-neutral-900 focus:outline-none disabled:cursor-not-allowed disabled:opacity-60">
                                        <option value="customer">Kund</option>
                                        <option value="admin">Admin</option>
                                    </select>

                                    {isSelf ? null : isConfirming ? (
                                        <div className="flex items-center gap-2">
                                            <button type="button" disabled={isBusy} onClick={() => handleDelete(user.id)} className="rounded-xl bg-red-600 px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50">
                                                {isBusy ? "Tar bort..." : "Bekräfta"}
                                            </button>
                                            <button type="button" disabled={isBusy} onClick={() => setConfirmDeleteId(null)} className="rounded-xl bg-neutral-100 px-3.5 py-2 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-200/80">
                                                Avbryt
                                            </button>
                                        </div>
                                    ) : (
                                        <button type="button" disabled={isBusy} onClick={() => setConfirmDeleteId(user.id)} aria-label={`Ta bort ${user.name}`} className="flex items-center gap-1.5 rounded-xl bg-neutral-100 px-3.5 py-2 text-sm font-medium text-neutral-700 transition-colors hover:bg-red-50 hover:text-red-700 disabled:opacity-50">
                                            <Trash2 className="size-4" strokeWidth={1.75} />
                                            <span>Ta bort</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}