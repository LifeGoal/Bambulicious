import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import { getDb, parseJsonField } from "@/db";
import { batchJobs } from "@/db/schema";
import { AdminLogsManager } from "@/components/admin/AdminLogsManager";
import type { BatchJobLogEntry } from "@/types/db";

export const metadata: Metadata = {
    title: "Bambulicious Admin - Loggar",
    description: "Kontrollera och exportera loggar för alla batch-körningar.",
};

export default async function AdminLogsPage() {
    const db = getDb();
    const rows = await db.select().from(batchJobs).orderBy(desc(batchJobs.createdAt)).limit(200);
    const jobs: BatchJobLogEntry[] = rows.map((row) => ({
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

    return <AdminLogsManager initialJobs={jobs} />;
}