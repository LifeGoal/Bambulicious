import Image from "next/image";
import Link from "next/link";
import { desc } from "drizzle-orm";
import { ArrowRight, Package } from "lucide-react";
import { getDb } from "@/db";
import { batchJobs, users } from "@/db/schema";
import { getAdminInventoryOverview, getAdminOrders } from "@/lib/shopify/admin";
import { formatMoney } from "@/lib/shopify/storefront";
import { formatFinancialStatus, formatFulfillmentStatus } from "@/lib/orders";
import type { RecentBatchJobRow } from "@/types/db";

function formatShortDate(isoDate: string): string {
    return new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "short", day: "numeric" }).format(new Date(isoDate));
}

export default async function AdminDashboardPage() {
    const db = getDb();

    const [ordersResult, inventoryResult, allUsers, recentJobsRaw] = await Promise.all([
        getAdminOrders(50),
        getAdminInventoryOverview().catch(() => ({ totalProducts: 0, outOfStockCount: 0, lowStockProducts: [] })),
        db.select({ id: users.id, role: users.role }).from(users),
        db.select({
            id: batchJobs.id,
            actionType: batchJobs.actionType,
            status: batchJobs.status,
            summary: batchJobs.summary,
            totalTargets: batchJobs.totalTargets,
            successCount: batchJobs.successCount,
            failureCount: batchJobs.failureCount,
            executedByName: batchJobs.executedByName,
            isRolledBack: batchJobs.isRolledBack,
            createdAt: batchJobs.createdAt,
        }).from(batchJobs).orderBy(desc(batchJobs.createdAt)).limit(5),
    ]);

    const orders = ordersResult.orders;
    const totalRevenue = orders.filter((o) => !o.cancelledAt).reduce((sum, o) => sum + (Number.parseFloat(o.totalPrice.amount) || 0), 0);
    const currencyCode = orders[0]?.totalPrice.currencyCode ?? "SEK";
    const unfulfilledOrders = orders.filter((o) => !o.cancelledAt && o.fulfillmentStatus !== "FULFILLED").length;
    const adminCount = allUsers.filter((u) => u.role === "admin").length;
    const recentJobs: RecentBatchJobRow[] = recentJobsRaw.map((job) => ({ ...job, createdAt: job.createdAt.toISOString() }));

    return (
        <div className="flex flex-col gap-10">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="flex flex-col gap-1.5">
                    <h1 className="font-display text-3xl font-normal tracking-tight text-neutral-900 sm:text-4xl">
                        Översikt
                    </h1>
                    <p className="text-sm text-neutral-600">
                        Live-statistik från Shopify och databasen.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <Link href="/admin/orders" className="rounded-xl bg-neutral-100 px-4 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-200/80">
                        Hantera ordrar
                    </Link>
                    <Link href="/admin/batch" className="rounded-xl bg-neutral-900 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800">
                        Öppna funktioner
                    </Link>
                </div>
            </div>

            {ordersResult.error ? (
                <div role="alert" className="rounded-2xl bg-neutral-100 p-5 text-sm text-neutral-800">
                    {ordersResult.error}
                </div>
            ) : null}

            <section className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
                <div className="flex flex-col gap-2 rounded-2xl bg-neutral-100 p-6">
                    <span className="text-sm text-neutral-600">Total försäljning</span>
                    <span className="font-display text-3xl font-medium tracking-tight text-neutral-900">
                        {formatMoney(String(totalRevenue), currencyCode)}
                    </span>
                    <span className="text-sm text-neutral-600">{orders.length} ordrar totalt</span>
                </div>

                <div className="flex flex-col gap-2 rounded-2xl bg-neutral-100 p-6">
                    <span className="text-sm text-neutral-600">Obehandlade ordrar</span>
                    <span className="font-display text-3xl font-medium tracking-tight text-neutral-900">
                        {unfulfilledOrders} st
                    </span>
                    <Link href="/admin/orders" className="flex w-fit items-center gap-1 text-sm font-medium text-neutral-900 transition-opacity hover:opacity-70">
                        <span>Visa ordrar</span>
                        <ArrowRight className="size-3.5" strokeWidth={1.75} />
                    </Link>
                </div>

                <div className="flex flex-col gap-2 rounded-2xl bg-neutral-100 p-6">
                    <span className="text-sm text-neutral-600">Produkter i katalog</span>
                    <span className="font-display text-3xl font-medium tracking-tight text-neutral-900">
                        {inventoryResult.totalProducts} st
                    </span>
                    <span className="text-sm text-neutral-600">
                        {inventoryResult.lowStockProducts.length} lågt saldo / {inventoryResult.outOfStockCount} slut
                    </span>
                </div>

                <div className="flex flex-col gap-2 rounded-2xl bg-neutral-100 p-6">
                    <span className="text-sm text-neutral-600">Registrerade konton</span>
                    <span className="font-display text-3xl font-medium tracking-tight text-neutral-900">
                        {allUsers.length} st
                    </span>
                    <span className="text-sm text-neutral-600">{adminCount} administratör{adminCount === 1 ? "" : "er"}</span>
                </div>
            </section>

            <div className="grid grid-cols-1 items-start gap-8 xl:grid-cols-12">
                <section className="flex flex-col gap-5 rounded-2xl bg-neutral-100 p-6 sm:p-7 xl:col-span-7">
                    <div className="flex items-baseline justify-between gap-4">
                        <h2 className="font-display text-2xl font-normal tracking-tight text-neutral-900">
                            Senaste ordrar
                        </h2>
                        <Link href="/admin/orders" className="text-sm font-medium text-neutral-900 transition-opacity hover:opacity-70">
                            Visa alla
                        </Link>
                    </div>

                    {orders.length === 0 ? (
                        <p className="rounded-xl bg-white p-6 text-sm text-neutral-600">
                            Inga ordrar hittades i Shopify ännu.
                        </p>
                    ) : (
                        <ul className="flex flex-col gap-3">
                            {orders.slice(0, 5).map((order) => (
                                <li key={order.id} className="flex flex-col justify-between gap-3 rounded-xl bg-white p-4 sm:flex-row sm:items-center">
                                    <div className="flex min-w-0 flex-col gap-1">
                                        <div className="flex items-center gap-2.5">
                                            <span className="font-display text-base font-medium text-neutral-900">{order.name}</span>
                                            <span className="text-sm text-neutral-600">{formatShortDate(order.createdAt)}</span>
                                        </div>
                                        <span className="truncate text-sm text-neutral-600">
                                            {order.customerName ? `${order.customerName} / ` : ""}{order.email ?? "Okänd e-post"}
                                        </span>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                                        <span className="rounded-full bg-neutral-900 px-3 py-1 text-sm font-medium text-white">
                                            {formatFinancialStatus(order.financialStatus)}
                                        </span>
                                        <span className="rounded-full bg-neutral-100 px-3 py-1 text-sm font-medium text-neutral-900">
                                            {formatFulfillmentStatus(order.fulfillmentStatus, order.cancelledAt)}
                                        </span>
                                        <span className="font-display text-base font-medium text-neutral-900">
                                            {formatMoney(order.totalPrice.amount, order.totalPrice.currencyCode)}
                                        </span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <div className="flex flex-col gap-8 xl:col-span-5">
                    <section className="flex flex-col gap-5 rounded-2xl bg-neutral-100 p-6 sm:p-7">
                        <div className="flex items-baseline justify-between gap-4">
                            <h2 className="font-display text-2xl font-normal tracking-tight text-neutral-900">
                                Lågt lagersaldo
                            </h2>
                            <span className="text-sm text-neutral-600">Max 5 i lager</span>
                        </div>

                        {inventoryResult.lowStockProducts.length === 0 ? (
                            <p className="rounded-xl bg-white p-5 text-sm text-neutral-600">
                                Alla produkter har mer än 5 enheter i lager just nu.
                            </p>
                        ) : (
                            <ul className="flex flex-col gap-3">
                                {inventoryResult.lowStockProducts.slice(0, 5).map((product) => (
                                    <li key={product.id} className="flex items-center gap-3.5 rounded-xl bg-white p-3.5">
                                        <div className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-neutral-100 p-1.5">
                                            {product.featuredImage ? (
                                                <Image src={product.featuredImage.url} alt={product.featuredImage.altText || product.title} width={48} height={48} loading="lazy" className="size-full object-contain" />
                                            ) : (
                                                <Package className="size-5 text-neutral-400" strokeWidth={1.75} />
                                            )}
                                        </div>

                                        <div className="flex min-w-0 flex-1 flex-col">
                                            <Link href={`/products/${product.handle}`} className="truncate text-sm font-medium text-neutral-900 transition-opacity hover:opacity-70">
                                                {product.title}
                                            </Link>
                                            <span className="text-sm text-neutral-600">{product.vendor}</span>
                                        </div>

                                        <span className={`shrink-0 rounded-full px-3 py-1 text-sm font-medium ${product.totalInventory <= 0 ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-900"}`}>
                                            {product.totalInventory} st
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    <section className="flex flex-col gap-5 rounded-2xl bg-neutral-100 p-6 sm:p-7">
                        <div className="flex items-baseline justify-between gap-4">
                            <h2 className="font-display text-2xl font-normal tracking-tight text-neutral-900">
                                Senaste batch-jobb
                            </h2>
                            <Link href="/admin/logs" className="text-sm font-medium text-neutral-900 transition-opacity hover:opacity-70">
                                Visa loggar
                            </Link>
                        </div>

                        {recentJobs.length === 0 ? (
                            <p className="rounded-xl bg-white p-5 text-sm text-neutral-600">
                                Inga batch-körningar loggade ännu.
                            </p>
                        ) : (
                            <ul className="flex flex-col gap-3">
                                {recentJobs.map((job) => (
                                    <li key={job.id} className="flex flex-col gap-1 rounded-xl bg-white p-4">
                                        <div className="flex items-baseline justify-between gap-3">
                                            <span className="truncate text-sm font-medium text-neutral-900">{job.summary}</span>
                                            <span className="shrink-0 text-sm text-neutral-600">{formatShortDate(job.createdAt)}</span>
                                        </div>
                                        <span className="text-sm text-neutral-600">
                                            {job.executedByName} / {job.successCount} av {job.totalTargets} uppdaterade
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}