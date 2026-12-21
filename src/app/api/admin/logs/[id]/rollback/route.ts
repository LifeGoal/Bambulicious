import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, parseJsonField } from "@/db";
import { batchJobItems, batchJobs } from "@/db/schema";
import { getAdminApiUser } from "@/lib/auth";
import { bulkUpdateVariantPrices, getAdminBatchCatalog, setInventoryQuantities, updateProductMetadata } from "@/lib/shopify/admin";
import type { AdminLogRouteContext } from "@/types/components";
import type { BatchItemStatus, BatchJobStatus } from "@/types/db";

export async function POST(_request: Request, context: AdminLogRouteContext) {
    const admin = await getAdminApiUser();
    if (!admin) return NextResponse.json({ error: "Åtkomst nekad." }, { status: 403 });
    const startedAt = Date.now();

    try {
        const { id } = await context.params;
        const db = getDb();
        const jobRows = await db.select().from(batchJobs).where(eq(batchJobs.id, id)).limit(1);
        const originalJob = jobRows[0];
        if (!originalJob) return NextResponse.json({ error: "Loggposten hittades inte." }, { status: 404 });
        if (originalJob.actionType === "ROLLBACK") return NextResponse.json({ error: "En återställning kan inte återställas igen." }, { status: 400 });
        if (originalJob.isRolledBack) return NextResponse.json({ error: "Denna körning är redan återställd." }, { status: 400 });

        const rawItems = await db.select().from(batchJobItems).where(eq(batchJobItems.jobId, id));
        const itemsToRestore = rawItems.filter((item) => item.status === "SUCCESS").map((item) => ({ ...item, beforeState: parseJsonField(item.beforeState), afterState: parseJsonField(item.afterState) }));

        if (itemsToRestore.length === 0) return NextResponse.json({ error: "Det finns inga lyckade ändringar att återställa i denna körning." }, { status: 400 });

        const outcomes = new Map<string, { status: BatchItemStatus; errorMessage: string | null }>();

        if (originalJob.actionType === "PRICE_ADJUST") {
            const grouped = new Map<string, typeof itemsToRestore>();
            for (const item of itemsToRestore) {
                const list = grouped.get(item.productId) ?? [];
                list.push(item);
                grouped.set(item.productId, list);
            }

            for (const [productId, groupItems] of grouped.entries()) {
                const payload = groupItems.filter((item) => Boolean(item.variantId)).map((item) => ({ id: item.variantId!, price: String(item.beforeState.price), compareAtPrice: item.beforeState.compareAtPrice ? String(item.beforeState.compareAtPrice) : null}));
                const result = await bulkUpdateVariantPrices(productId, payload);
        
                for (const item of groupItems) {
                    outcomes.set(item.id, result.ok ? { status: "SUCCESS", errorMessage: null } : { status: "FAILED", errorMessage: result.error ?? "Okänt fel" });
                }
            }
        } else if (originalJob.actionType === "INVENTORY_ADJUST") {
            let locationId = itemsToRestore.find((item) => Boolean(item.locationId))?.locationId ?? null;
            if (!locationId) {
                const catalog = await getAdminBatchCatalog();
                locationId = catalog.locationId;
            }
            if (!locationId) return NextResponse.json({ error: "Kunde inte hitta aktiv lagerplats i Shopify." }, { status: 400 });

            const validItems = itemsToRestore.filter((item) => Boolean(item.inventoryItemId));
            for (let i = 0; i < validItems.length; i += 50) {
                const chunk = validItems.slice(i, i + 50);
                const result = await setInventoryQuantities(locationId, chunk.map((item) => ({ inventoryItemId: item.inventoryItemId!, quantity: Number(item.beforeState.quantity ?? 0) })));
                for (const item of chunk) {
                    outcomes.set(item.id, result.ok ? { status: "SUCCESS", errorMessage: null } : { status: "FAILED", errorMessage: result.error ?? "Okänt fel" });
                }
            }
        } else if (originalJob.actionType === "COLLECTION_MOVE") {
            for (const item of itemsToRestore) {
                const result = await updateProductMetadata(item.productId, { productType: String(item.beforeState.productType ?? "") });
                outcomes.set(item.id, result.ok ? { status: "SUCCESS", errorMessage: null } : { status: "FAILED", errorMessage: result.error ?? "Okänt fel" });
            }
        } else {
            for (const item of itemsToRestore) {
                const tags = Array.isArray(item.beforeState.tags) ? item.beforeState.tags.map(String) : [];
                const result = await updateProductMetadata(item.productId, { tags });
                outcomes.set(item.id, result.ok ? { status: "SUCCESS", errorMessage: null } : { status: "FAILED", errorMessage: result.error ?? "Okänt fel" });
            }
        }

        let successCount = 0;
        let failureCount = 0;
        for (const item of itemsToRestore) {
            const outcome = outcomes.get(item.id) ?? { status: "FAILED" as BatchItemStatus, errorMessage: "Saknat resultat." };
            if (outcome.status === "SUCCESS") successCount += 1;
            if (outcome.status === "FAILED") failureCount += 1;
        }

        const rollbackStatus: BatchJobStatus = failureCount === 0 ? "SUCCESS" : successCount === 0 ? "FAILED" : "PARTIAL";
        const rollbackJobId = crypto.randomUUID();
        const durationMs = Date.now() - startedAt;

        await db.insert(batchJobs).values({
            id: rollbackJobId,
            actionType: "ROLLBACK",
            status: rollbackStatus,
            summary: `Återställde: ${originalJob.summary}`,
            note: `Rollback av körning ${originalJob.id}`,
            parametersJson: { rolledBackActionType: originalJob.actionType, originalJobId: originalJob.id },
            totalTargets: itemsToRestore.length,
            successCount,
            failureCount,
            durationMs,
            executedByUserId: admin.id,
            executedByName: admin.name,
            executedByEmail: admin.email,
            rolledBackFromJobId: originalJob.id,
        });

        await db.insert(batchJobItems).values(
            itemsToRestore.map((item) => {
                const outcome = outcomes.get(item.id) ?? { status: "FAILED" as BatchItemStatus, errorMessage: "Saknat resultat." };
                return {
                    id: crypto.randomUUID(),
                    jobId: rollbackJobId,
                    productId: item.productId,
                    productTitle: item.productTitle,
                    variantId: item.variantId,
                    variantTitle: item.variantTitle,
                    inventoryItemId: item.inventoryItemId,
                    locationId: item.locationId,
                    status: outcome.status,
                    beforeState: item.afterState,
                    afterState: item.beforeState,
                    errorMessage: outcome.errorMessage,
                };
            })
        );

        if (successCount > 0) {
            await db.update(batchJobs).set({ isRolledBack: true }).where(eq(batchJobs.id, originalJob.id));
        }

        revalidatePath("/");
        revalidatePath("/products");
        revalidatePath("/admin");
        revalidatePath("/admin/logs");
        revalidatePath(`/admin/logs/${originalJob.id}`);

        return NextResponse.json({
            rollbackJobId,
            status: rollbackStatus,
            successCount,
            failureCount,
            durationMs,
        });
    } catch (err) {
        const message = err instanceof Error ? err.message : "Kunde inte återställa körningen.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}