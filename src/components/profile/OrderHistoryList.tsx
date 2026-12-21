"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Package } from "lucide-react";
import { formatMoney } from "@/lib/shopify/storefront";
import { formatFinancialStatus, formatFulfillmentStatus } from "@/lib/orders";
import type { OrderHistoryListProps } from "@/types/components";

function formatOrderDate(isoDate: string): string {
    return new Intl.DateTimeFormat("sv-SE", { year: "numeric", month: "long", day: "numeric" }).format(new Date(isoDate));
}

export function OrderHistoryList({ orders, userEmail, error }: OrderHistoryListProps) {
    if (error) {
        return (
            <div role="alert" className="rounded-2xl bg-neutral-100 p-6 text-sm text-neutral-800">
                {error}
            </div>
        );
    }

    if (orders.length === 0) {
        return (
            <div className="flex flex-col items-start gap-5 rounded-2xl bg-neutral-100 p-8">
                <p className="text-base text-neutral-600">
                    Inga beställningar hittades ännu för {userEmail}. Beställningar du gör med denna e-postadress visas här automatiskt.
                </p>
                <Link href="/products" className="rounded-xl bg-neutral-900 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-neutral-800">
                    Utforska sortimentet
                </Link>
            </div>
        );
    }

    return (
        <div className="flex flex-col gap-6">
            {orders.map((order) => {
                const shippingValue = Number.parseFloat(order.shippingPrice.amount);
                const financialLabel = formatFinancialStatus(order.financialStatus);
                const fulfillmentLabel = formatFulfillmentStatus(order.fulfillmentStatus, order.cancelledAt);

                return (
                    <article key={order.id} className="flex flex-col gap-5 rounded-2xl bg-neutral-100 p-6 sm:p-7">
                        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                            <div className="flex flex-col gap-1">
                                <h3 className="font-display text-2xl font-medium tracking-tight text-neutral-900">
                                    Order {order.name}
                                </h3>
                                <p className="text-sm text-neutral-600">{formatOrderDate(order.createdAt)}</p>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded-full bg-neutral-900 px-3.5 py-1.5 text-sm font-medium text-white">
                                    {financialLabel}
                                </span>
                                <span className="rounded-full bg-white px-3.5 py-1.5 text-sm font-medium text-neutral-900">
                                    {fulfillmentLabel}
                                </span>
                            </div>
                        </div>

                        <ul className="flex flex-col gap-3">
                            {order.lineItems.map((item) => (
                                <li key={item.id} className="group flex items-center gap-4 rounded-xl bg-white p-4">
                                    <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-neutral-100 p-2.5">
                                        {item.image ? (
                                            <Image src={item.image.url} alt={item.image.altText || item.title} width={80} height={80} loading="lazy" className="size-full object-contain transition-transform duration-300 group-hover:scale-105" />
                                        ) : (
                                            <Package className="size-6 text-neutral-400" strokeWidth={1.75} />
                                        )}
                                    </div>

                                    <div className="flex min-w-0 flex-1 flex-col gap-1">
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

                        <div className="flex flex-col justify-between gap-4 border-t border-neutral-200 pt-5 sm:flex-row sm:items-center">
                            <div className="flex flex-wrap items-center gap-4">
                                {order.statusPageUrl ? (
                                    <a href={order.statusPageUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-neutral-900 transition-colors hover:bg-neutral-900 hover:text-white">
                                        <span>Följ beställning</span>
                                        <ArrowUpRight className="size-4" strokeWidth={1.75} />
                                    </a>
                                ) : null}
                                <span className="text-sm text-neutral-600">
                                    {shippingValue > 0 ? `Frakt ${formatMoney(order.shippingPrice.amount, order.shippingPrice.currencyCode)}` : "Fri frakt"}
                                </span>
                            </div>

                            <div className="flex items-baseline gap-2.5">
                                <span className="text-sm text-neutral-600">Totalt</span>
                                <span className="font-display text-2xl font-medium tracking-tight text-neutral-900">
                                    {formatMoney(order.totalPrice.amount, order.totalPrice.currencyCode)}
                                </span>
                            </div>
                        </div>
                    </article>
                );
            })}
        </div>
    );
}