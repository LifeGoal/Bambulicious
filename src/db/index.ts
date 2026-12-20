import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as { mysqlPool?: mysql.Pool };

function createPool(): mysql.Pool {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL saknas i .env.local.");

    return mysql.createPool({
        uri: url,
        waitForConnections: true,
        connectionLimit: 10,
        maxIdle: 5,
        idleTimeout: 60000,
        enableKeepAlive: true,
    });
}

export function getPool(): mysql.Pool {
    if (!globalForDb.mysqlPool) globalForDb.mysqlPool = createPool();
    return globalForDb.mysqlPool;
}

export function getDb() {
    return drizzle(getPool(), { schema, mode: "default" });
}

export function parseJsonField<T = Record<string, unknown>>(value: unknown): T {
    if (typeof value === "string") {
        try {
            return JSON.parse(value) as T;
        } catch {
            return {} as T;
        }
    }
    return value && typeof value === "object" ? (value as T) : ({} as T);
}