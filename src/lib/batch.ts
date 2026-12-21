import type { BatchOperationInput, BatchPreviewItem, BatchProduct, PriceAdjustMode, PriceRounding } from "@/types/batch";
import type { BatchActionType, BatchJobStatus } from "@/types/db";

function applyRounding(value: number, rounding: PriceRounding): number {
    const safe = Math.max(1, value);
    if (rounding === "whole") return Math.max(1, Math.round(safe));
    if (rounding === "nine") {
        if (safe < 15) return Math.max(1, Math.round(safe));
        const roundedTen = Math.round(safe / 10) * 10;
        return Math.max(9, roundedTen - 1);
    }
    return Math.round(safe * 100) / 100;
}

function formatPriceString(value: number): string {
    return value.toFixed(2);
}

function formatKr(value: string | number | null): string {
    if (value === null || value === "") return "Ingen";
    const num = typeof value === "number" ? value : Number.parseFloat(value);
    if (Number.isNaN(num)) return String(value);
    const formatted = new Intl.NumberFormat("sv-SE", { maximumFractionDigits: num % 1 === 0 ? 0 : 2 }).format(num);
    return `${formatted} kr`;
}

export function computeAdjustedPrice(
    currentPriceStr: string,
    currentCompareAtStr: string | null,
    mode: PriceAdjustMode,
    amount: number,
    rounding: PriceRounding
): { price: string; compareAtPrice: string | null } {
    const currentPrice = Number.parseFloat(currentPriceStr) || 0;
    const currentCompareAt = currentCompareAtStr ? Number.parseFloat(currentCompareAtStr) : null;

    if (mode === "clear-sale") {
        if (currentCompareAt && currentCompareAt > currentPrice) return { price: formatPriceString(currentCompareAt), compareAtPrice: null };
        return { price: formatPriceString(currentPrice), compareAtPrice: null };
    }

    if (mode === "sale-percent") {
        const discount = Math.min(90, Math.max(1, Math.abs(amount)));
        const basePrice = currentCompareAt && currentCompareAt > currentPrice ? currentCompareAt : currentPrice;
        const discounted = applyRounding(basePrice * (1 - discount / 100), rounding);
        const finalPrice = discounted >= basePrice ? Math.max(1, basePrice - 1) : discounted;
        return { price: formatPriceString(finalPrice), compareAtPrice: formatPriceString(basePrice) };
    }

    if (mode === "percent") {
        const nextPrice = applyRounding(currentPrice * (1 + amount / 100), rounding);
        return { price: formatPriceString(nextPrice), compareAtPrice: currentCompareAtStr };
    }

    const nextPrice = applyRounding(currentPrice + amount, rounding);
    return { price: formatPriceString(nextPrice), compareAtPrice: currentCompareAtStr };
}

export function buildBatchPreview(products: BatchProduct[], operation: BatchOperationInput): BatchPreviewItem[] {
    const items: BatchPreviewItem[] = [];

    if (operation.actionType === "PRICE_ADJUST") {
        for (const product of products) {
            for (const variant of product.variants) {
                const next = computeAdjustedPrice(variant.price, variant.compareAtPrice, operation.mode, operation.amount, operation.rounding);
                const beforePriceNorm = formatPriceString(Number.parseFloat(variant.price) || 0);
                const beforeCompareNorm = variant.compareAtPrice ? formatPriceString(Number.parseFloat(variant.compareAtPrice) || 0) : null;
                const changed = next.price !== beforePriceNorm || next.compareAtPrice !== beforeCompareNorm;

                const beforeLabel = beforeCompareNorm ? `${formatKr(beforePriceNorm)} (ord. ${formatKr(beforeCompareNorm)})` : formatKr(beforePriceNorm);
                const afterLabel = next.compareAtPrice ? `${formatKr(next.price)} (ord. ${formatKr(next.compareAtPrice)})` : formatKr(next.price);

                items.push({
                    productId: product.id,
                    productTitle: product.title,
                    variantId: variant.id,
                    variantTitle: variant.title === "Default Title" ? null : variant.title,
                    inventoryItemId: variant.inventoryItemId,
                    beforeLabel,
                    afterLabel,
                    beforeState: { price: beforePriceNorm, compareAtPrice: beforeCompareNorm },
                    afterState: { price: next.price, compareAtPrice: next.compareAtPrice },
                    changed,
                });
            }
        }
        return items;
    }

    if (operation.actionType === "INVENTORY_ADJUST") {
        for (const product of products) {
            for (const variant of product.variants) {
                const beforeQty = variant.inventoryQuantity;
                const nextQty = operation.mode === "set" ? Math.max(0, Math.round(operation.value)) : Math.max(0, Math.round(beforeQty + operation.value));
                const changed = Boolean(variant.inventoryItemId) && nextQty !== beforeQty;

                items.push({
                    productId: product.id,
                    productTitle: product.title,
                    variantId: variant.id,
                    variantTitle: variant.title === "Default Title" ? null : variant.title,
                    inventoryItemId: variant.inventoryItemId,
                    beforeLabel: `${beforeQty} st`,
                    afterLabel: `${nextQty} st`,
                    beforeState: { quantity: beforeQty },
                    afterState: { quantity: nextQty },
                    changed,
                });
            }
        }
        return items;
    }

    if (operation.actionType === "COLLECTION_MOVE") {
        const nextType = operation.productType.trim();
        for (const product of products) {
            const changed = Boolean(nextType) && product.productType !== nextType;
            items.push({
                productId: product.id,
                productTitle: product.title,
                variantId: null,
                variantTitle: null,
                inventoryItemId: null,
                beforeLabel: product.productType || "Saknar kategori",
                afterLabel: nextType || "Saknar kategori",
                beforeState: { productType: product.productType },
                afterState: { productType: nextType },
                changed,
            });
        }
        return items;
    }

    const cleanInputTags = Array.from(new Set(operation.tags.map((t) => t.trim()).filter(Boolean)));
    const lowerInputSet = new Set(cleanInputTags.map((t) => t.toLowerCase()));

    for (const product of products) {
        let nextTags: string[];
        if (operation.mode === "add") {
            const existingLower = new Set(product.tags.map((t) => t.toLowerCase()));
            nextTags = [...product.tags, ...cleanInputTags.filter((t) => !existingLower.has(t.toLowerCase()))];
        } else if (operation.mode === "remove") {
            nextTags = product.tags.filter((t) => !lowerInputSet.has(t.toLowerCase()));
        } else {
            nextTags = cleanInputTags;
        }

        const changed = nextTags.join("|") !== product.tags.join("|");
        items.push({
            productId: product.id,
            productTitle: product.title,
            variantId: null,
            variantTitle: null,
            inventoryItemId: null,
            beforeLabel: product.tags.length > 0 ? product.tags.join(", ") : "Inga taggar",
            afterLabel: nextTags.length > 0 ? nextTags.join(", ") : "Inga taggar",
            beforeState: { tags: product.tags },
            afterState: { tags: nextTags },
            changed,
        });
    }

    return items;
}

export function buildBatchSummary(operation: BatchOperationInput, targetCount: number): string {
    if (operation.actionType === "PRICE_ADJUST") {
        const unit = targetCount === 1 ? "variant" : "varianter";
        if (operation.mode === "sale-percent") return `Kampanj (-${Math.abs(operation.amount)}%) på ${targetCount} ${unit}`;
        if (operation.mode === "clear-sale") return `Avslutade rea på ${targetCount} ${unit}`;
        const sign = operation.amount >= 0 ? "+" : "";
        const suffix = operation.mode === "percent" ? "%" : " kr";
        return `Prisjustering (${sign}${operation.amount}${suffix}) på ${targetCount} ${unit}`;
    }

    if (operation.actionType === "INVENTORY_ADJUST") {
        const unit = targetCount === 1 ? "variant" : "varianter";
        if (operation.mode === "set") return `Satte lagersaldo till ${operation.value} st på ${targetCount} ${unit}`;
        const sign = operation.value >= 0 ? "+" : "";
        return `Lagerjustering (${sign}${operation.value} st) på ${targetCount} ${unit}`;
    }

    if (operation.actionType === "COLLECTION_MOVE") {
        const unit = targetCount === 1 ? "produkt" : "produkter";
        return `Bytte kategori till ${operation.productType} på ${targetCount} ${unit}`;
    }

    const unit = targetCount === 1 ? "produkt" : "produkter";
    const modeLabel = operation.mode === "add" ? "La till taggar" : operation.mode === "remove" ? "Tog bort taggar" : "Ersatte taggar";
    return `${modeLabel} (${operation.tags.join(", ")}) på ${targetCount} ${unit}`;
}

export function formatBatchActionType(actionType: BatchActionType): string {
    switch (actionType) {
        case "PRICE_ADJUST":
            return "Pris / Rea";
        case "INVENTORY_ADJUST":
            return "Lagersaldo";
        case "COLLECTION_MOVE":
            return "Kategori";
        case "TAG_UPDATE":
            return "Taggar";
        case "ROLLBACK":
            return "Återställning";
    }
}

export function formatBatchJobStatus(status: BatchJobStatus): string {
    switch (status) {
        case "SUCCESS":
            return "Lyckades";
        case "PARTIAL":
            return "Delvis lyckades";
        case "FAILED":
            return "Misslyckades";
    }
}

export function formatBatchState(state: Record<string, unknown>): string {
    if ("price" in state) {
        const priceLabel = formatKr(String(state.price ?? ""));
        const compareAt = state.compareAtPrice ? formatKr(String(state.compareAtPrice)) : null;
        return compareAt ? `${priceLabel} (ord. ${compareAt})` : priceLabel;
    }
    if ("quantity" in state) return `${Number(state.quantity ?? 0)} st`;
    if ("productType" in state) {
        const type = String(state.productType ?? "").trim();
        return type || "Saknar kategori";
    }
    if ("tags" in state && Array.isArray(state.tags)) return state.tags.length > 0 ? state.tags.map(String).join(", ") : "Inga taggar";
    return JSON.stringify(state);
}