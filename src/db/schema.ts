import { boolean, index, int, json, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";
import type { BatchActionType, BatchItemStatus, BatchJobStatus, UserRole } from "@/types/db";

export const users = mysqlTable("users", {
    id: varchar("id", { length: 36 }).primaryKey(),
    email: varchar("email", { length: 255 }).notNull().unique(),
    name: varchar("name", { length: 120 }).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),
    role: varchar("role", { length: 32 }).$type<UserRole>().notNull().default("customer"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const sessions = mysqlTable("sessions",
    {
        id: varchar("id", { length: 64 }).primaryKey(),
        userId: varchar("user_id", { length: 36 }).notNull().references(() => users.id, { onDelete: "cascade" }),
        expiresAt: timestamp("expires_at").notNull(),
        createdAt: timestamp("created_at").defaultNow().notNull(),
    },
    (table) => [index("sessions_user_id_idx").on(table.userId)]
);

export const batchJobs = mysqlTable("batch_jobs",
    {
        id: varchar("id", { length: 36 }).primaryKey(),
        actionType: varchar("action_type", { length: 48 }).$type<BatchActionType>().notNull(),
        status: varchar("status", { length: 24 }).$type<BatchJobStatus>().notNull(),
        summary: varchar("summary", { length: 255 }).notNull(),
        note: text("note"),
        parametersJson: json("parameters_json").$type<Record<string, unknown>>().notNull(),
        totalTargets: int("total_targets").notNull().default(0),
        successCount: int("success_count").notNull().default(0),
        failureCount: int("failure_count").notNull().default(0),
        durationMs: int("duration_ms").notNull().default(0),
        executedByUserId: varchar("executed_by_user_id", { length: 36 }).references(() => users.id, { onDelete: "set null" }),
        executedByName: varchar("executed_by_name", { length: 120 }).notNull(),
        executedByEmail: varchar("executed_by_email", { length: 255 }).notNull(),
        rolledBackFromJobId: varchar("rolled_back_from_job_id", { length: 36 }),
        isRolledBack: boolean("is_rolled_back").notNull().default(false),
        createdAt: timestamp("created_at").defaultNow().notNull(),
    },
    (table) => [index("batch_jobs_created_at_idx").on(table.createdAt), index("batch_jobs_action_type_idx").on(table.actionType)]
);

export const batchJobItems = mysqlTable("batch_job_items",
    {
        id: varchar("id", { length: 36 }).primaryKey(),
        jobId: varchar("job_id", { length: 36 }).notNull().references(() => batchJobs.id, { onDelete: "cascade" }),
        productId: varchar("product_id", { length: 128 }).notNull(),
        productTitle: varchar("product_title", { length: 255 }).notNull(),
        variantId: varchar("variant_id", { length: 128 }),
        variantTitle: varchar("variant_title", { length: 255 }),
        inventoryItemId: varchar("inventory_item_id", { length: 128 }),
        locationId: varchar("location_id", { length: 128 }),
        status: varchar("status", { length: 24 }).$type<BatchItemStatus>().notNull(),
        beforeState: json("before_state").$type<Record<string, unknown>>().notNull(),
        afterState: json("after_state").$type<Record<string, unknown>>().notNull(),
        errorMessage: text("error_message"),
        createdAt: timestamp("created_at").defaultNow().notNull(),
    },
    (table) => [index("batch_job_items_job_id_idx").on(table.jobId)]
);