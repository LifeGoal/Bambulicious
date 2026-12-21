import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { getDb, parseJsonField } from "@/db";
import { batchJobs } from "@/db/schema";
import { getAdminApiUser } from "@/lib/auth";
import { formatBatchActionType, formatBatchJobStatus } from "@/lib/batch";

function escapeCsvCell(value: string | number | boolean | null | undefined): string {
    const str = String(value ?? "");
    if (str.includes(",") || str.includes("\"") || str.includes("\n")) return `"${str.replace(/"/g, "\"\"")}"`;
    return str;
}

export async function GET(request: Request) {
    const admin = await getAdminApiUser();
    if (!admin) return NextResponse.json({ error: "Åtkomst nekad." }, { status: 403 });

    try {
        const { searchParams } = new URL(request.url);
        const format = searchParams.get("format");

        const db = getDb();
        const rows = await db.select().from(batchJobs).orderBy(desc(batchJobs.createdAt)).limit(200);

        const logs = rows.map((row) => ({
            id: row.id,
            actionType: row.actionType,
            status: row.status,
            summary: row.summary,
            note: row.note,
            parametersJson: parseJsonField(row.parametersJson),
            totalTargets: row.totalTargets,
            successCount: row.successCount,
            failureCount: row.failureCount,
            durationMs: row.durationMs,
            executedByName: row.executedByName,
            executedByEmail: row.executedByEmail,
            rolledBackFromJobId: row.rolledBackFromJobId,
            isRolledBack: row.isRolledBack,
            createdAt: row.createdAt.toISOString(),
        }));

        if (format === "csv") {
            const headers = ["ID", "Tidpunkt", "Åtgärd", "Status", "Sammanfattning", "Anteckning", "Mål", "Lyckades", "Misslyckades", "Körtid (ms)", "Körd av", "E-post", "Återställd"];
            const lines = [
                headers.join(","),
                ...logs.map((log) => [
                    log.id,
                    log.createdAt,
                    formatBatchActionType(log.actionType),
                    formatBatchJobStatus(log.status),
                    log.summary,
                    log.note ?? "",
                    log.totalTargets,
                    log.successCount,
                    log.failureCount,
                    log.durationMs,
                    log.executedByName,
                    log.executedByEmail,
                    log.isRolledBack ? "Ja" : "Nej",
                ].map(escapeCsvCell).join(",")),
            ];

            return new NextResponse(`\uFEFF${lines.join("\n")}`, {
                headers: {
                    "Content-Type": "text/csv; charset=utf-8",
                    "Content-Disposition": "attachment; filename=\"bambulicious-batch-logs.csv\"",
                },
            });
        }

        if (format === "json") {
            return new NextResponse(JSON.stringify(logs, null, 2), {
                headers: {
                    "Content-Type": "application/json; charset=utf-8",
                    "Content-Disposition": "attachment; filename=\"bambulicious-batch-logs.json\"",
                },
            });
        }

        return NextResponse.json({ logs });
    } catch (err) {
        const message = err instanceof Error ? err.message : "Kunde inte hämta loggar.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}