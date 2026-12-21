import type { BatchActionType, BatchItemStatus, BatchJobStatus } from "./db";
import type { ProductImage } from "./shopify";

export type PriceAdjustMode = "percent" | "fixed" | "sale-percent" | "clear-sale";
export type PriceRounding = "none" | "whole" | "nine";
export type InventoryAdjustMode = "delta" | "set";
export type TagAdjustMode = "add" | "remove" | "replace";

export interface BatchVariant {
    id: string;
    title: string;
    price: string;
    compareAtPrice: string | null;
    inventoryQuantity: number;
    inventoryItemId: string | null;
    tracked: boolean;
}

export interface BatchProduct {
    id: string;
    handle: string;
    title: string;
    vendor: string;
    productType: string;
    tags: string[];
    status: string;
    totalInventory: number;
    featuredImage: ProductImage | null;
    variants: BatchVariant[];
}

export interface RawAdminBatchVariantNode {
    id: string;
    title: string;
    price: string;
    compareAtPrice: string | null;
    inventoryQuantity: number | null;
    inventoryItem: { id: string; tracked: boolean } | null;
}

export interface RawAdminBatchProductNode {
    id: string;
    handle: string;
    title: string;
    vendor: string;
    productType: string;
    tags: string[];
    status: string;
    totalInventory: number;
    featuredImage: ProductImage | null;
    variants: { nodes: RawAdminBatchVariantNode[] };
}

export interface BatchCatalogData {
    products: BatchProduct[];
    categories: string[];
    vendors: string[];
    locationId: string | null;
    locationName: string | null;
}

export type BatchOperationInput =
    | { actionType: "PRICE_ADJUST"; mode: PriceAdjustMode; amount: number; rounding: PriceRounding }
    | { actionType: "INVENTORY_ADJUST"; mode: InventoryAdjustMode; value: number }
    | { actionType: "COLLECTION_MOVE"; productType: string }
    | { actionType: "TAG_UPDATE"; mode: TagAdjustMode; tags: string[] };

export interface BatchPreviewItem {
    productId: string;
    productTitle: string;
    variantId: string | null;
    variantTitle: string | null;
    inventoryItemId: string | null;
    beforeLabel: string;
    afterLabel: string;
    beforeState: Record<string, unknown>;
    afterState: Record<string, unknown>;
    changed: boolean;
}

export interface BatchExecutionItemResult {
    productId: string;
    productTitle: string;
    variantId: string | null;
    variantTitle: string | null;
    beforeLabel: string;
    afterLabel: string;
    status: BatchItemStatus;
    errorMessage: string | null;
}

export interface BatchExecutionResponse {
    jobId: string;
    actionType: BatchActionType;
    status: BatchJobStatus;
    summary: string;
    totalTargets: number;
    successCount: number;
    failureCount: number;
    durationMs: number;
    items: BatchExecutionItemResult[];
}