import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { getDb } from "@/db";
import { batchJobItems, batchJobs } from "@/db/schema";
import { getAdminApiUser } from "@/lib/auth";
import { buildBatchPreview, buildBatchSummary } from "@/lib/batch";
import { bulkUpdateVariantPrices, getAdminBatchCatalog, setInventoryQuantities, updateProductMetadata } from "@/lib/shopify/admin";
import type { BatchExecutionItemResult, BatchExecutionResponse, BatchOperationInput, BatchPreviewItem } from "@/types/batch";
import type { BatchItemStatus, BatchJobStatus } from "@/types/db";

const batchOperationSchema = z.discriminatedUnion("actionType", [
    z.object({
        actionType: z.literal("PRICE_ADJUST"),
        mode: z.enum(["percent", "fixed", "sale-percent", "clear-sale"]),
        amount: z.number().finite().min(-95).max(100000),
        rounding: z.enum(["none", "whole", "nine"]),
    }),
    z.object({
        actionType: z.literal("INVENTORY_ADJUST"),
        mode: z.enum(["delta", "set"]),
        value: z.number().int().min(-10000).max(100000),
    }),
    z.object({
        actionType: z.literal("COLLECTION_MOVE"),
        productType: z.string().trim().min(1, "Ange en kategori.").max(120),
    }),
    z.object({
        actionType: z.literal("TAG_UPDATE"),
        mode: z.enum(["add", "remove", "replace"]),
        tags: z.array(z.string().trim().min(1).max(60)).max(30),
    }),
]);

const executeBatchSchema = z.object({
    productIds: z.array(z.string().min(1)).min(1, "Välj minst en produkt.").max(250),
    operation: batchOperationSchema,
    note: z.string().trim().max(500).optional(),
});

export async function POST(request: Request) {
    const admin = await getAdminApiUser();
    if (!admin) return NextResponse.json({ error: "Åtkomst nekad." }, { status: 403 });
    const startedAt = Date.now();

    try {
        const body = await request.json();
        const parsed = executeBatchSchema.safeParse(body);
        if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Ogiltig batch-begäran." }, { status: 400 });

        const { productIds, operation, note } = parsed.data;
        if (operation.actionType === "TAG_UPDATE" && operation.mode !== "replace" && operation.tags.length === 0) return NextResponse.json({ error: "Ange minst en tagg." }, { status: 400 });

        const catalog = await getAdminBatchCatalog();
        const selectedSet = new Set(productIds);
        const selectedProducts = catalog.products.filter((product) => selectedSet.has(product.id));
        if (selectedProducts.length === 0) return NextResponse.json({ error: "Inga av de valda produkterna hittades i Shopify." }, { status: 404 });
        if (operation.actionType === "INVENTORY_ADJUST" && !catalog.locationId) return NextResponse.json({ error: "Kunde inte hitta någon aktiv lagerplats i Shopify." }, { status: 400 });

        const previewItems = buildBatchPreview(selectedProducts, operation as BatchOperationInput);
        const changedItems = previewItems.filter((item) => item.changed);
        if (changedItems.length === 0) return NextResponse.json({ error: "Inga produkter eller varianter skulle ändras av denna åtgärd." }, { status: 400 });

        const itemStatuses = new Map<BatchPreviewItem, { status: BatchItemStatus; errorMessage: string | null }>();
        for (const item of previewItems) {
            if (!item.changed) itemStatuses.set(item, { status: "SKIPPED", errorMessage: null });
        }

        if (operation.actionType === "PRICE_ADJUST") {
            const grouped = new Map<string, BatchPreviewItem[]>();
            for (const item of changedItems) {
                const list = grouped.get(item.productId) ?? [];
                list.push(item);
                grouped.set(item.productId, list);
            }

            for (const [productId, groupItems] of grouped.entries()) {
                const payload = groupItems.filter((item) => Boolean(item.variantId)).map((item) => ({
                    id: item.variantId!,
                    price: String(item.afterState.price),
                    compareAtPrice: item.afterState.compareAtPrice ? String(item.afterState.compareAtPrice) : null,
                }));

                const result = await bulkUpdateVariantPrices(productId, payload);
                for (const item of groupItems) {
                    itemStatuses.set(item, result.ok ? { status: "SUCCESS", errorMessage: null } : { status: "FAILED", errorMessage: result.error ?? "Okänt fel" });
                }
            }
        } else if (operation.actionType === "INVENTORY_ADJUST") {
            const validItems = changedItems.filter((item) => Boolean(item.inventoryItemId));
            for (let i = 0; i < validItems.length; i += 50) {
                const chunk = validItems.slice(i, i + 50);
                const result = await setInventoryQuantities(catalog.locationId!, chunk.map((item) => ({ inventoryItemId: item.inventoryItemId!, quantity: Number(item.afterState.quantity) })));
                for (const item of chunk) {
                    itemStatuses.set(item, result.ok ? { status: "SUCCESS", errorMessage: null } : { status: "FAILED", errorMessage: result.error ?? "Okänt fel" });
                }
            }
        } else if (operation.actionType === "COLLECTION_MOVE") {
            for (const item of changedItems) {
                const result = await updateProductMetadata(item.productId, { productType: String(item.afterState.productType) });
                itemStatuses.set(item, result.ok ? { status: "SUCCESS", errorMessage: null } : { status: "FAILED", errorMessage: result.error ?? "Okänt fel" });
            }
        } else {
            for (const item of changedItems) {
                const result = await updateProductMetadata(item.productId, { tags: (item.afterState.tags as string[]) ?? [] });
                itemStatuses.set(item, result.ok ? { status: "SUCCESS", errorMessage: null } : { status: "FAILED", errorMessage: result.error ?? "Okänt fel" });
            }
        }

        const results: BatchExecutionItemResult[] = [];
        let successCount = 0;
        let failureCount = 0;

        for (const item of changedItems) {
            const outcome = itemStatuses.get(item) ?? { status: "FAILED" as BatchItemStatus, errorMessage: "Saknat resultat." };
            if (outcome.status === "SUCCESS") successCount += 1;
            if (outcome.status === "FAILED") failureCount += 1;
            results.push({
                productId: item.productId,
                productTitle: item.productTitle,
                variantId: item.variantId,
                variantTitle: item.variantTitle,
                beforeLabel: item.beforeLabel,
                afterLabel: item.afterLabel,
                status: outcome.status,
                errorMessage: outcome.errorMessage,
            });
        }

        const jobStatus: BatchJobStatus = failureCount === 0 ? "SUCCESS" : successCount === 0 ? "FAILED" : "PARTIAL";
        const durationMs = Date.now() - startedAt;
        const jobId = crypto.randomUUID();
        const summary = buildBatchSummary(operation as BatchOperationInput, changedItems.length);

        const db = getDb();
        await db.insert(batchJobs).values({
            id: jobId,
            actionType: operation.actionType,
            status: jobStatus,
            summary,
            note: note || null,
            parametersJson: operation as unknown as Record<string, unknown>,
            totalTargets: changedItems.length,
            successCount,
            failureCount,
            durationMs,
            executedByUserId: admin.id,
            executedByName: admin.name,
            executedByEmail: admin.email,
        });

        await db.insert(batchJobItems).values(
            changedItems.map((item) => {
                const outcome = itemStatuses.get(item) ?? { status: "FAILED" as BatchItemStatus, errorMessage: "Saknat resultat." };
                return {
                    id: crypto.randomUUID(),
                    jobId,
                    productId: item.productId,
                    productTitle: item.productTitle,
                    variantId: item.variantId,
                    variantTitle: item.variantTitle,
                    inventoryItemId: item.inventoryItemId,
                    locationId: operation.actionType === "INVENTORY_ADJUST" ? catalog.locationId : null,
                    status: outcome.status,
                    beforeState: item.beforeState,
                    afterState: item.afterState,
                    errorMessage: outcome.errorMessage,
                };
            })
        );

        revalidatePath("/");
        revalidatePath("/products");
        revalidatePath("/admin");

        const response: BatchExecutionResponse = {
            jobId,
            actionType: operation.actionType,
            status: jobStatus,
            summary,
            totalTargets: changedItems.length,
            successCount,
            failureCount,
            durationMs,
            items: results,
        };

        return NextResponse.json(response);
    } catch (err) {
        const message = err instanceof Error ? err.message : "Kunde inte köra batch-uppdatering.";
        return NextResponse.json({ error: message }, { status: 500 });
    }
}