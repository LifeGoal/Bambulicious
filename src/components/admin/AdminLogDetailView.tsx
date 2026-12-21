"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, RotateCcw } from "lucide-react";
import { formatBatchActionType, formatBatchJobStatus, formatBatchState } from "@/lib/batch";
import type { AdminLogDetailViewProps } from "@/types/components";

function formatDateTime(isoDate: string): string {
    return new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(new Date(isoDate));
}

export function AdminLogDetailView({ job }: AdminLogDetailViewProps) {
    const router = useRouter();
    const [confirmRollback, setConfirmRollback] = useState(false);
    const [rollingBack, setRollingBack] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [rollbackJobId, setRollbackJobId] = useState<string | null>(null);
    const canRollback = !job.isRolledBack && !rollbackJobId && job.actionType !== "ROLLBACK" && job.successCount > 0;

    const handleRollback = async () => {
        setRollingBack(true);
        setError(null);
        try {
            const res = await fetch(`/api/admin/logs/${job.id}/rollback`, { method: "POST" });
            const data = (await res.json()) as { error?: string; rollbackJobId?: string };
            if (!res.ok || !data.rollbackJobId) throw new Error(data.error || "Kunde inte återställa körningen.");

            setRollbackJobId(data.rollbackJobId);
            setConfirmRollback(false);
            router.refresh();
        } catch (err) {
            setError(err instanceof Error ? err.message : "Kunde inte återställa körningen.");
        } finally {
            setRollingBack(false);
        }
    };

    return (
        <div className="flex flex-col gap-8">
            <Link href="/admin/logs" className="flex w-fit items-center gap-2 text-sm font-medium text-neutral-600 transition-colors hover:text-neutral-900">
                <ArrowLeft className="size-4" strokeWidth={1.75} />
                <span>Tillbaka till loggar</span>
            </Link>

            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
                <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-neutral-100 px-3.5 py-1 text-sm font-medium text-neutral-900">
                            {formatBatchActionType(job.actionType)}
                        </span>
                        <span className={`rounded-full px-3.5 py-1 text-sm font-medium ${job.status === "SUCCESS" ? "bg-neutral-900 text-white" : job.status === "PARTIAL" ? "bg-amber-100 text-amber-900" : "bg-red-50 text-red-700"}`}>
                            {formatBatchJobStatus(job.status)}
                        </span>
                        {job.isRolledBack || rollbackJobId ? (
                            <span className="rounded-full border border-neutral-300 px-3.5 py-1 text-sm font-medium text-neutral-700">
                                Återställd
                            </span>
                        ) : null}
                    </div>

                    <h1 className="font-display text-3xl font-normal tracking-tight text-neutral-900 sm:text-4xl">
                        {job.summary}
                    </h1>

                    <p className="text-sm text-neutral-600">
                        {formatDateTime(job.createdAt)}
                    </p>

                    {job.note ? <p className="text-base text-neutral-700">{job.note}</p> : null}

                    {job.rolledBackFromJobId ? (
                        <Link href={`/admin/logs/${job.rolledBackFromJobId}`} className="w-fit text-sm font-medium text-neutral-900 underline underline-offset-4 transition-opacity hover:opacity-70">
                            Visa ursprunglig körning
                        </Link>
                    ) : null}
                </div>

                {canRollback ? (
                    confirmRollback ? (
                        <div className="flex flex-wrap items-center gap-2.5">
                            <button type="button" disabled={rollingBack} onClick={handleRollback} className="flex items-center gap-2 rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-50">
                                <RotateCcw className="size-4" strokeWidth={1.75} />
                                <span>{rollingBack ? "Återställer..." : "Bekräfta återställning"}</span>
                            </button>
                            <button type="button" disabled={rollingBack} onClick={() => setConfirmRollback(false)} className="rounded-xl bg-neutral-100 px-4 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-200/80">
                                Avbryt
                            </button>
                        </div>
                    ) : (
                        <button type="button" onClick={() => setConfirmRollback(true)} className="flex w-fit items-center gap-2 rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800">
                            <RotateCcw className="size-4" strokeWidth={1.75} />
                            <span>Återställ ändringar</span>
                        </button>
                    )
                ) : null}
            </div>

            {error ? (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                    {error}
                </div>
            ) : null}

            {rollbackJobId ? (
                <div role="status" className="flex flex-col justify-between gap-4 rounded-2xl bg-neutral-100 p-6 sm:flex-row sm:items-center">
                    <div className="flex flex-col gap-1">
                        <span className="font-display text-lg font-medium text-neutral-900">Ändringarna har återställts i Shopify</span>
                        <span className="text-sm text-neutral-600">En ny loggpost har skapats för återställningen.</span>
                    </div>
                    <Link href={`/admin/logs/${rollbackJobId}`} className="flex w-fit items-center gap-2 rounded-xl bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800">
                        <span>Öppna återställningslogg</span>
                        <ArrowRight className="size-4" strokeWidth={1.75} />
                    </Link>
                </div>
            ) : null}

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="flex flex-col gap-1 rounded-2xl bg-neutral-100 p-5">
                    <span className="text-sm text-neutral-600">Körd av</span>
                    <span className="text-base font-medium text-neutral-900">{job.executedByName}</span>
                    <span className="truncate text-sm text-neutral-600">{job.executedByEmail}</span>
                </div>

                <div className="flex flex-col gap-1 rounded-2xl bg-neutral-100 p-5">
                    <span className="text-sm text-neutral-600">Lyckades</span>
                    <span className="font-display text-3xl font-medium text-neutral-900">{job.successCount} st</span>
                    <span className="text-sm text-neutral-600">Av {job.totalTargets} mål</span>
                </div>

                <div className="flex flex-col gap-1 rounded-2xl bg-neutral-100 p-5">
                    <span className="text-sm text-neutral-600">Misslyckades</span>
                    <span className="font-display text-3xl font-medium text-neutral-900">{job.failureCount} st</span>
                    <span className="text-sm text-neutral-600">Logg-ID: {job.id.slice(0, 8)}</span>
                </div>

                <div className="flex flex-col gap-1 rounded-2xl bg-neutral-100 p-5">
                    <span className="text-sm text-neutral-600">Körtid</span>
                    <span className="font-display text-3xl font-medium text-neutral-900">{job.durationMs} ms</span>
                    <span className="text-sm text-neutral-600">{formatBatchActionType(job.actionType)}</span>
                </div>
            </section>

            <section className="flex flex-col gap-5 rounded-2xl bg-neutral-100 p-6">
                <div className="flex items-baseline justify-between gap-4">
                    <h2 className="font-display text-2xl font-normal tracking-tight text-neutral-900">
                        Ändrade produkter och varianter
                    </h2>
                    <span className="text-sm text-neutral-600">{job.items.length} poster</span>
                </div>

                <ul className="flex flex-col gap-3">
                    {job.items.map((item) => (
                        <li key={item.id} className="flex flex-col justify-between gap-3 rounded-xl bg-white p-4 sm:flex-row sm:items-center sm:p-5">
                            <div className="flex min-w-0 flex-col gap-1.5">
                                <span className="truncate text-base font-medium text-neutral-900">
                                    {item.productTitle}{item.variantTitle ? ` (${item.variantTitle})` : ""}
                                </span>

                                <div className="flex flex-wrap items-center gap-2 text-sm">
                                    <span className="text-neutral-500">{formatBatchState(item.beforeState)}</span>
                                    <ArrowRight className="size-4 shrink-0 text-neutral-400" strokeWidth={2} />
                                    <span className="font-medium text-neutral-900">{formatBatchState(item.afterState)}</span>
                                </div>

                                {item.errorMessage ? <span className="text-sm text-red-700">{item.errorMessage}</span> : null}
                            </div>

                            <span className={`w-fit shrink-0 rounded-full px-3.5 py-1 text-sm font-medium ${item.status === "SUCCESS" ? "bg-neutral-900 text-white" : item.status === "SKIPPED" ? "bg-neutral-100 text-neutral-700" : "bg-red-50 text-red-700"}`}>
                                {item.status === "SUCCESS" ? "Lyckades" : item.status === "SKIPPED" ? "Hoppades över" : "Misslyckades"}
                            </span>
                        </li>
                    ))}
                </ul>
            </section>
        </div>
    );
}