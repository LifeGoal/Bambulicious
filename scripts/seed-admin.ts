import crypto from "node:crypto";
import { config } from "dotenv";
import { eq } from "drizzle-orm";

config({ path: ".env.local" });

async function main() {
    const { getDb, getPool } = await import("../src/db");
    const { users } = await import("../src/db/schema");
    const { hashPassword } = await import("../src/lib/auth");
    const email = (process.argv[2] || "admin@bambulicious.se").trim().toLowerCase();
    const password = process.argv[3] || "admin1234";
    const name = process.argv[4] || "Admin";
    const db = getDb();
    const existing = await db.select().from(users).where(eq(users.email, email)).limit(1);

    if (existing.length > 0) {
        await db.update(users).set({ role: "admin" }).where(eq(users.id, existing[0].id));
    } else {
        await db.insert(users).values({
            id: crypto.randomUUID(),
            email,
            name,
            passwordHash: hashPassword(password),
            role: "admin",
        });
    }

    await getPool().end();
}

main().catch((err) => {
    console.error(err);
    process.exit(1);
});