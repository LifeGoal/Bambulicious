export type UserRole = "customer" | "admin";
export type BatchActionType = "PRICE_ADJUST" | "INVENTORY_ADJUST" | "COLLECTION_MOVE" | "TAG_UPDATE" | "ROLLBACK";
export type BatchJobStatus = "SUCCESS" | "PARTIAL" | "FAILED";
export type BatchItemStatus = "SUCCESS" | "FAILED" | "SKIPPED";

export interface SessionUser {
    id: string;
    email: string;
    name: string;
    role: UserRole;
    createdAt: string;
}