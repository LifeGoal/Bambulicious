"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronDown, Package, Search } from "lucide-react";
import { formatMoney } from "@/lib/shopify/storefront";
import { formatFinancialStatus, formatFulfillmentStatus } from "@/lib/orders";
import type { AdminOrdersManagerProps } from "@/types/components";
import type { AdminOrderSummary, OrderAddress } from "@/types/shopify";

const ORDER_FILTERS = [
    { id: "all", label: "Alla" },
    { id: "unfulfilled", label: "Obehandlade" },
    { id: "fulfilled", label: "Skickade" },
    { id: "paid", label: "Betalda" },
] as const;

function formatOrderDate(isoDate: string): string {
    return new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(new Date(isoDate));
}

function getAddressLines(address: OrderAddress | null): string[] {
    if (!address) return [];
    const cityLine = [address.zip, address.city].filter(Boolean).join(" ");
    return [address.name, address.company, address.address1, address.address2, cityLine, address.country, address.phone].filter((line): line is string => Boolean(line && line.trim()));
}

function addressesMatch(a: OrderAddress | null, b: OrderAddress | null): boolean {
    if (!a || !b) return false;
    return getAddressLines(a).join("|") === getAddressLines(b).join("|");
}

export function AdminOrdersManager({ initialOrders, error }: AdminOrdersManagerProps) {
    const [orders, setOrders] = useState<AdminOrderSummary[]>(initialOrders);
    const [search, setSearch] = useState("");
    const [filter, setFilter] = useState<(typeof ORDER_FILTERS)[number]["id"]>("all");
    const [expandedId, setExpandedId] = useState<string | null>(initialOrders[0]?.id ?? null);
    const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
    const [tagDrafts, setTagDrafts] = useState<Record<string, string>>({});
    const [savingId, setSavingId] = useState<string | null>(null);
    const [feedback, setFeedback] = useState<Record<string, { type: "ok" | "error"; text: string }>>({});

    const filteredOrders = useMemo(() => {
        const q = search.trim().toLowerCase();
        return orders.filter((order) => {
            if (filter === "unfulfilled" && (order.cancelledAt || order.fulfillmentStatus === "FULFILLED")) return false;
            if (filter === "fulfilled" && order.fulfillmentStatus !== "FULFILLED") return false;
            if (filter === "paid" && order.financialStatus !== "PAID") return false;

            if (!q) return true;
            const addressText = [...getAddressLines(order.billingAddress), ...getAddressLines(order.shippingAddress)].join(" ").toLowerCase();
            return order.name.toLowerCase().includes(q) || (order.email ?? "").toLowerCase().includes(q) || (order.customerName ?? "").toLowerCase().includes(q) || addressText.includes(q) || order.tags.some((t) => t.toLowerCase().includes(q)) || order.lineItems.some((item) => item.title.toLowerCase().includes(q));
        });
    }, [orders, search, filter]);

    const handleSaveOrder = async (order: AdminOrderSummary) => {
        setSavingId(order.id);
        setFeedback((prev) => {
            const next = { ...prev };
            delete next[order.id];
            return next;
        });

        const noteValue = noteDrafts[order.id] ?? order.note ?? "";
        const rawTags = tagDrafts[order.id] ?? order.tags.join(", ");
        const tagsArray = rawTags.split(",").map((tag) => tag.trim()).filter(Boolean);

        try {
            const res = await fetch("/api/admin/orders", {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ orderId: order.id, note: noteValue, tags: tagsArray }),
            });
            const data = (await res.json()) as { error?: string; order?: { id: string; note: string | null; tags: string[] } };
            if (!res.ok || !data.order) throw new Error(data.error || "Kunde inte spara ändringar.");

            setOrders((prev) => prev.map((item) => item.id === order.id ? { ...item, note: data.order!.note, tags: data.order!.tags } : item));
            setFeedback((prev) => ({ ...prev, [order.id]: { type: "ok", text: "Ordern uppdaterades i Shopify." } }));
        } catch (err) {
            setFeedback((prev) => ({ ...prev, [order.id]: { type: "error", text: err instanceof Error ? err.message : "Kunde inte spara." } }));
        } finally {
            setSavingId(null);
        }
    };

    return (
        <div className="flex flex-col gap-8">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                <div className="flex flex-col gap-1.5">
                    <h1 className="font-display text-3xl font-normal tracking-tight text-neutral-900 sm:text-4xl">
                        Ordrar
                    </h1>
                    <p className="text-sm text-neutral-600">
                        {orders.length} ordrar hämtade från Shopify.
                    </p>
                </div>
            </div>

            {error ? (
                <div role="alert" className="rounded-2xl bg-neutral-100 p-6 text-sm text-neutral-800">
                    {error}
                </div>
            ) : null}

            <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
                <div className="relative w-full md:max-w-sm">
                    <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-neutral-500" strokeWidth={1.75} />
                    <input id="admin-orders-search" type="search" aria-label="Sök ordrar" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Sök order, kund, e-post eller produkt..." className="w-full rounded-xl bg-neutral-100 py-2.5 pr-4 pl-10 text-sm text-neutral-900 placeholder:text-neutral-500 focus:ring-2 focus:ring-neutral-900 focus:outline-none" />
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {ORDER_FILTERS.map((item) => (
                        <button key={item.id} type="button" onClick={() => setFilter(item.id)} className={`rounded-xl px-4 py-2 text-sm font-medium transition-colors ${filter === item.id ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200/80 hover:text-neutral-900"}`}>
                            {item.label}
                        </button>
                    ))}
                </div>
            </div>

            {filteredOrders.length === 0 ? (
                <div className="rounded-2xl bg-neutral-100 p-8 text-sm text-neutral-600">
                    Inga ordrar matchar nuvarande sökning eller filter.
                </div>
            ) : (
                <div className="flex flex-col gap-5">
                    {filteredOrders.map((order) => {
                        const isExpanded = expandedId === order.id;
                        const noteValue = noteDrafts[order.id] ?? order.note ?? "";
                        const tagValue = tagDrafts[order.id] ?? order.tags.join(", ");
                        const statusMsg = feedback[order.id];
                        const shippingValue = Number.parseFloat(order.shippingPrice.amount);
                        const billingLines = getAddressLines(order.billingAddress);
                        const shippingLines = getAddressLines(order.shippingAddress);
                        const sameAddress = addressesMatch(order.billingAddress, order.shippingAddress);

                        return (
                            <article key={order.id} className="flex flex-col gap-5 rounded-2xl bg-neutral-100 p-6">
                                <button type="button" onClick={() => setExpandedId(isExpanded ? null : order.id)} className="flex w-full flex-col justify-between gap-4 text-left sm:flex-row sm:items-center">
                                    <div className="flex flex-col gap-1">
                                        <div className="flex flex-wrap items-center gap-3">
                                            <span className="font-display text-2xl font-medium tracking-tight text-neutral-900">
                                                Order {order.name}
                                            </span>
                                            <span className="text-sm text-neutral-600">{formatOrderDate(order.createdAt)}</span>
                                        </div>
                                        <p className="text-sm text-neutral-600">
                                            {[order.customerName, order.email].filter(Boolean).join(" / ") || "Gästkund"}
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-3 sm:justify-end">
                                        <span className="rounded-full bg-neutral-900 px-3.5 py-1 text-sm font-medium text-white">
                                            {formatFinancialStatus(order.financialStatus)}
                                        </span>
                                        <span className="rounded-full bg-white px-3.5 py-1 text-sm font-medium text-neutral-900">
                                            {formatFulfillmentStatus(order.fulfillmentStatus, order.cancelledAt)}
                                        </span>
                                        <span className="font-display text-xl font-medium text-neutral-900">
                                            {formatMoney(order.totalPrice.amount, order.totalPrice.currencyCode)}
                                        </span>
                                        <ChevronDown className={`size-5 text-neutral-600 transition-transform ${isExpanded ? "rotate-180" : ""}`} strokeWidth={1.75} />
                                    </div>
                                </button>

                                {isExpanded ? (
                                    <div className="flex flex-col gap-5 border-t border-neutral-200 pt-5">
                                        <ul className="flex flex-col gap-3">
                                            {order.lineItems.map((item) => (
                                                <li key={item.id} className="flex items-center gap-4 rounded-xl bg-white p-4">
                                                    <div className="flex size-16 shrink-0 items-center justify-center rounded-lg bg-neutral-100 p-2">
                                                        {item.image ? (
                                                            <Image src={item.image.url} alt={item.image.altText || item.title} width={64} height={64} loading="lazy" className="size-full object-contain" />
                                                        ) : (
                                                            <Package className="size-5 text-neutral-400" strokeWidth={1.75} />
                                                        )}
                                                    </div>

                                                    <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                                                        {item.productHandle ? (
                                                            <Link href={`/products/${item.productHandle}`} className="truncate text-base font-medium text-neutral-900 transition-opacity hover:opacity-70">
                                                                {item.title}
                                                            </Link>
                                                        ) : (
                                                            <span className="truncate text-base font-medium text-neutral-900">{item.title}</span>
                                                        )}
                                                        <span className="text-sm text-neutral-600">
                                                            {item.variantTitle ? `${item.variantTitle} / ` : ""}{item.quantity} st
                                                        </span>
                                                    </div>

                                                    <span className="shrink-0 text-base font-medium text-neutral-900">
                                                        {formatMoney(item.discountedTotal.amount, item.discountedTotal.currencyCode)}
                                                    </span>
                                                </li>
                                            ))}
                                        </ul>

                                        <div className="grid grid-cols-1 gap-6 rounded-xl bg-white p-5 md:grid-cols-3">
                                            <div className="flex flex-col gap-2">
                                                <h3 className="text-sm font-medium text-neutral-900">Faktureringsadress</h3>
                                                {billingLines.length > 0 ? (
                                                    <address className="flex flex-col gap-0.5 text-sm leading-relaxed text-neutral-600 not-italic">
                                                        {billingLines.map((line, index) => (
                                                            <span key={index} className={index === 0 ? "font-medium text-neutral-900" : ""}>{line}</span>
                                                        ))}
                                                    </address>
                                                ) : (
                                                    <p className="text-sm text-neutral-500">Ingen faktureringsadress angiven.</p>
                                                )}
                                            </div>

                                            <div className="flex flex-col gap-2">
                                                <h3 className="text-sm font-medium text-neutral-900">Leveransadress</h3>
                                                {sameAddress ? (
                                                    <p className="text-sm text-neutral-600">Samma som faktureringsadressen.</p>
                                                ) : shippingLines.length > 0 ? (
                                                    <address className="flex flex-col gap-0.5 text-sm leading-relaxed text-neutral-600 not-italic">
                                                        {shippingLines.map((line, index) => (
                                                            <span key={index} className={index === 0 ? "font-medium text-neutral-900" : ""}>{line}</span>
                                                        ))}
                                                    </address>
                                                ) : (
                                                    <p className="text-sm text-neutral-500">Ingen leveransadress angiven.</p>
                                                )}
                                            </div>

                                            <div className="flex flex-col gap-2">
                                                <h3 className="text-sm font-medium text-neutral-900">Sammanfattning</h3>
                                                <dl className="flex flex-col gap-1.5 text-sm">
                                                    <div className="flex items-baseline justify-between gap-4">
                                                        <dt className="text-neutral-600">E-post</dt>
                                                        <dd className="truncate font-medium text-neutral-900">{order.email ?? "Ej angiven"}</dd>
                                                    </div>
                                                    <div className="flex items-baseline justify-between gap-4">
                                                        <dt className="text-neutral-600">Delsumma</dt>
                                                        <dd className="font-medium text-neutral-900">
                                                            {formatMoney(order.subtotalPrice.amount, order.subtotalPrice.currencyCode)}
                                                        </dd>
                                                    </div>
                                                    <div className="flex items-baseline justify-between gap-4">
                                                        <dt className="text-neutral-600">Frakt</dt>
                                                        <dd className="font-medium text-neutral-900">
                                                            {shippingValue > 0 ? formatMoney(order.shippingPrice.amount, order.shippingPrice.currencyCode) : "Fri frakt"}
                                                        </dd>
                                                    </div>
                                                    <div className="flex items-baseline justify-between gap-4 border-t border-neutral-200 pt-1.5">
                                                        <dt className="font-medium text-neutral-900">Totalt</dt>
                                                        <dd className="font-display text-base font-medium text-neutral-900">
                                                            {formatMoney(order.totalPrice.amount, order.totalPrice.currencyCode)}
                                                        </dd>
                                                    </div>
                                                </dl>
                                            </div>
                                        </div>

                                        <div className="grid grid-cols-1 gap-4 rounded-xl bg-white p-5 lg:grid-cols-2">
                                            <div className="flex flex-col gap-1.5">
                                                <label htmlFor={`note-${order.id}`} className="text-sm font-medium text-neutral-900">
                                                    Orderanteckning
                                                </label>
                                                <textarea id={`note-${order.id}`} rows={2} value={noteValue} onChange={(e) => setNoteDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))} placeholder="Lägg till intern anteckning..." className="rounded-lg bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:ring-2 focus:ring-neutral-900 focus:outline-none" />
                                            </div>

                                            <div className="flex flex-col gap-1.5">
                                                <label htmlFor={`tags-${order.id}`} className="text-sm font-medium text-neutral-900">
                                                    Taggar
                                                </label>
                                                <p className="text-xs text-neutral-500">Använd komma för att separera taggarna</p>
                                                <input id={`tags-${order.id}`} type="text" value={tagValue} onChange={(e) => setTagDrafts((prev) => ({ ...prev, [order.id]: e.target.value }))} placeholder="t.ex. prioritet, reklamation" className="rounded-lg bg-neutral-100 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-500 focus:ring-2 focus:ring-neutral-900 focus:outline-none" />
                                            </div>
                                        </div>

                                        {statusMsg ? (
                                            <div role="status" className={`rounded-xl px-4 py-3 text-sm ${statusMsg.type === "ok" ? "bg-white text-neutral-900" : "border border-red-200 bg-red-50 text-red-700"}`}>
                                                {statusMsg.text}
                                            </div>
                                        ) : null}

                                        <div className="flex flex-wrap items-center justify-between gap-3">
                                            <a href={order.shopifyAdminUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-900 hover:text-white">
                                                <span>Öppna i Shopify Admin</span>
                                                <ArrowUpRight className="size-4" strokeWidth={1.75} />
                                            </a>

                                            <button type="button" disabled={savingId === order.id} onClick={() => handleSaveOrder(order)} className="rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:opacity-50">
                                                {savingId === order.id ? "Sparar..." : "Spara anteckning och taggar"}
                                            </button>
                                        </div>
                                    </div>
                                ) : null}
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}