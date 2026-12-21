"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Download, Search } from "lucide-react";
import { formatBatchActionType, formatBatchJobStatus } from "@/lib/batch";
import type { AdminLogsManagerProps } from "@/types/components";
import type { BatchActionType, BatchJobStatus } from "@/types/db";

const ACTION_FILTERS: { id: "all" | BatchActionType; label: string }[] = [
    { id: "all", label: "Alla" },
    { id: "PRICE_ADJUST", label: "Pris / Rea" },
    { id: "INVENTORY_ADJUST", label: "Lagersaldo" },
    { id: "COLLECTION_MOVE", label: "Kategori" },
    { id: "TAG_UPDATE", label: "Taggar" },
    { id: "ROLLBACK", label: "Återställning" },
];

function formatDateTime(isoDate: string): string {
    return new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(isoDate));
}

export function AdminLogsManager({ initialJobs }: AdminLogsManagerProps) {
    const [search, setSearch] = useState("");
    const [actionFilter, setActionFilter] = useState<"all" | BatchActionType>("all");
    const [statusFilter, setStatusFilter] = useState<"all" | BatchJobStatus>("all");

    const filteredJobs = useMemo(() => {
        const q = search.trim().toLowerCase();
        return initialJobs.filter((job) => {
            if (actionFilter !== "all" && job.actionType !== actionFilter) return false;
            if (statusFilter !== "all" && job.status !== statusFilter) return false;
            if (!q) return true;
            return job.summary.toLowerCase().includes(q) || (job.note ?? "").toLowerCase().includes(q) || job.executedByName.toLowerCase().includes(q) || job.executedByEmail.toLowerCase().includes(q) || job.id.toLowerCase().includes(q);
        });
    }, [initialJobs, search, actionFilter, statusFilter]);

    return (
        <div className="flex flex-col gap-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="flex flex-col gap-1.5">
                    <h1 className="font-display text-3xl font-normal tracking-tight text-neutral-900 sm:text-4xl">
                        Loggar
                    </h1>
                    <p className="text-sm text-neutral-600">
                        Fullständig historik över batch-körningar och återställningar ({initialJobs.length} loggposter).
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                    <a href="/api/admin/logs?format=csv" className="flex items-center gap-2 rounded-xl bg-neutral-100 px-4 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-200/80">
                        <Download className="size-4" strokeWidth={1.75} />
                        <span>Exportera CSV</span>
                    </a>
                    <a href="/api/admin/logs?format=json" className="flex items-center gap-2 rounded-xl bg-neutral-100 px-4 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-200/80">
                        <Download className="size-4" strokeWidth={1.75} />
                        <span>Exportera JSON</span>
                    </a>
                </div>
            </div>

            <div className="flex flex-col gap-4">
                <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
                    <div className="relative w-full md:max-w-sm">
                        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-500" strokeWidth={1.75} />
                        <input id="admin-logs-search" type="search" aria-label="Sök i batch-loggar" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Sök sammanfattning, anteckning eller användare..." className="w-full rounded-xl bg-neutral-100 py-2.5 pr-4 pl-10 text-sm text-neutral-900 placeholder:text-neutral-500 focus:ring-2 focus:ring-neutral-900 focus:outline-none" />
                    </div>

                    <select id="admin-logs-status-filter" aria-label="Filtrera på status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as "all" | BatchJobStatus)} className="w-fit rounded-xl bg-neutral-100 px-3.5 py-2.5 text-sm font-medium text-neutral-900 focus:ring-2 focus:ring-neutral-900 focus:outline-none">
                        <option value="all">Alla statusar</option>
                        <option value="SUCCESS">Lyckades</option>
                        <option value="PARTIAL">Delvis lyckades</option>
                        <option value="FAILED">Misslyckades</option>
                    </select>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {ACTION_FILTERS.map((item) => (
                        <button key={item.id} type="button" onClick={() => setActionFilter(item.id)} className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${actionFilter === item.id ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200/80 hover:text-neutral-900"}`}>
                            {item.label}
                        </button>
                    ))}
                </div>
            </div>

            {initialJobs.length === 0 ? (
                <div className="flex flex-col items-start gap-4 rounded-2xl bg-neutral-100 p-8">
                    <p className="text-base text-neutral-600">
                        Inga batch-körningar har loggats ännu. När du kör en ändring i Batch-studion sparas den automatiskt här.
                    </p>
                    <Link href="/admin/batch" className="rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800">
                        Gå till Batch-studio
                    </Link>
                </div>
            ) : filteredJobs.length === 0 ? (
                <div className="rounded-2xl bg-neutral-100 p-8 text-sm text-neutral-600">
                    Inga loggposter matchar din sökning eller dina filter.
                </div>
            ) : (
                <div className="flex flex-col gap-3 rounded-2xl bg-neutral-100 p-5 sm:p-6">
                    {filteredJobs.map((job) => (
                        <article key={job.id} className="flex flex-col gap-4 rounded-xl bg-white p-5">
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                                <div className="flex flex-col gap-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="rounded-full bg-neutral-100 px-3 py-1 text-sm font-medium text-neutral-900">
                                            {formatBatchActionType(job.actionType)}
                                        </span>
                                        <span className={`rounded-full px-3 py-1 text-sm font-medium ${job.status === "SUCCESS" ? "bg-neutral-900 text-white" : job.status === "PARTIAL" ? "bg-amber-100 text-amber-900" : "bg-red-50 text-red-700"}`}>
                                            {formatBatchJobStatus(job.status)}
                                        </span>
                                        {job.isRolledBack ? (
                                            <span className="rounded-full border border-neutral-300 px-3 py-1 text-sm font-medium text-neutral-700">
                                                Återställd
                                            </span>
                                        ) : null}
                                    </div>

                                    <h2 className="font-display text-xl font-medium tracking-tight text-neutral-900">
                                        {job.summary}
                                    </h2>

                                    {job.note ? <p className="text-sm text-neutral-600">{job.note}</p> : null}
                                </div>

                                <Link href={`/admin/logs/${job.id}`} className="flex w-fit shrink-0 items-center gap-1.5 rounded-xl bg-neutral-100 px-4 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-900 hover:text-white">
                                    <span>Visa detaljer</span>
                                    <ArrowRight className="size-4" strokeWidth={1.75} />
                                </Link>
                            </div>

                            <dl className="grid grid-cols-2 gap-4 border-t border-neutral-100 pt-4 text-sm sm:grid-cols-4">
                                <div className="flex flex-col gap-0.5">
                                    <dt className="text-neutral-500">Tidpunkt</dt>
                                    <dd className="font-medium text-neutral-900">{formatDateTime(job.createdAt)}</dd>
                                </div>
                                <div className="flex flex-col gap-0.5">
                                    <dt className="text-neutral-500">Körd av</dt>
                                    <dd className="truncate font-medium text-neutral-900">{job.executedByName}</dd>
                                </div>
                                <div className="flex flex-col gap-0.5">
                                    <dt className="text-neutral-500">Resultat</dt>
                                    <dd className="font-medium text-neutral-900">{job.successCount} av {job.totalTargets} lyckades</dd>
                                </div>
                                <div className="flex flex-col gap-0.5">
                                    <dt className="text-neutral-500">Körtid</dt>
                                    <dd className="font-medium text-neutral-900">{job.durationMs} ms</dd>
                                </div>
                            </dl>
                        </article>
                    ))}
                </div>
            )}
        </div>
    );
}