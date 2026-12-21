import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { getDb, parseJsonField } from "@/db";
import { batchJobItems, batchJobs } from "@/db/schema";
import { AdminLogDetailView } from "@/components/admin/AdminLogDetailView";
import type { AdminLogRouteContext } from "@/types/components";
import type { BatchJobDetail } from "@/types/db";

export const metadata: Metadata = {
    title: "Bambulicious Admin - Loggar",
    description: "Detaljerad logg och återställning för batch-körning.",
};

export default async function AdminLogDetailPage({ params }: AdminLogRouteContext) {
    const { id } = await params;
    const db = getDb();
    const jobRows = await db.select().from(batchJobs).where(eq(batchJobs.id, id)).limit(1);
    const row = jobRows[0];
    if (!row) notFound();

    const itemRows = await db.select().from(batchJobItems).where(eq(batchJobItems.jobId, id)).orderBy(asc(batchJobItems.createdAt));
    const job: BatchJobDetail = {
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
        items: itemRows.map((item) => ({
            id: item.id,
            jobId: item.jobId,
            productId: item.productId,
            productTitle: item.productTitle,
            variantId: item.variantId,
            variantTitle: item.variantTitle,
            inventoryItemId: item.inventoryItemId,
            locationId: item.locationId,
            status: item.status,
            beforeState: parseJsonField(item.beforeState),
            afterState: parseJsonField(item.afterState),
            errorMessage: item.errorMessage,
            createdAt: item.createdAt.toISOString(),
        })),
    };

    return <AdminLogDetailView job={job} />;
}