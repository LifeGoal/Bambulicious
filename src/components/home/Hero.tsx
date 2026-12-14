"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Box, ChevronDown, Images } from "lucide-react";
import type { StoreProduct } from "@/lib/shopify/types";

interface HeroProps {
    products: StoreProduct[];
}

function formatPrice(amount: string, currencyCode: string): string {
    const value = Number.parseFloat(amount);
    if (Number.isNaN(value)) return `0 ${currencyCode}`;
    const formatted = new Intl.NumberFormat("sv-SE", { maximumFractionDigits: value % 1 === 0 ? 0 : 2 }).format(value);
    return currencyCode === "SEK" ? `${formatted} kr` : `${formatted} ${currencyCode}`;
}

function summarizeDescription(text: string, maxLength = 155): string {
    const cleaned = text.replace(/\s+/g, " ").trim();
    if (!cleaned || cleaned.length <= maxLength) return cleaned;
    const truncated = cleaned.slice(0, maxLength);
    const lastSpace = truncated.lastIndexOf(" ");
    return `${(lastSpace > 0 ? truncated.slice(0, lastSpace) : truncated).trim()}…`;
}

function extractDimensionTag(tags: string[]): string | null {
    return tags.find((tag) => /\d{2,3}\s*[×x]\s*\d{2,3}/i.test(tag)) ?? null;
}

function extractFeatureTags(product: StoreProduct, dimensionTag: string | null): string[] {
    const ignore = new Set([
        product.vendor.toLowerCase(),
        product.productType.toLowerCase(),
        dimensionTag?.toLowerCase() ?? "",
        "hero",
    ].filter(Boolean));

    return product.tags.filter((tag) => !ignore.has(tag.toLowerCase())).slice(0, 4);
}

export function Hero({ products }: HeroProps) {
    const [selectedIndex, setSelectedIndex] = useState(0);
    const [selectorOpen, setSelectorOpen] = useState(false);
    const activeProduct = products[selectedIndex] ?? null;

    if (!activeProduct) {
        return (
            <section className="flex min-h-screen w-full flex-col items-center justify-center gap-4 bg-linear-to-b from-[#A5BAA4] via-[#8FA790] to-[#748D77] px-6 text-center text-white">
                <p className="max-w-md text-sm text-white/85">
                    Inga publicerade produkter hittades i Shopify.
                </p>
            </section>
        );
    }

    const activeVariant = activeProduct.variants[0];
    const activeImage = activeVariant?.image ?? activeProduct.featuredImage ?? activeProduct.images[0] ?? null;
    const priceLabel = activeVariant ? formatPrice(activeVariant.price.amount, activeVariant.price.currencyCode) : formatPrice(activeProduct.priceRange.minVariantPrice.amount, activeProduct.priceRange.minVariantPrice.currencyCode);
    const stockCount = activeVariant?.quantityAvailable;
    const stockLabel = !activeProduct.availableForSale ? "Slut i lager" : typeof stockCount === "number" && stockCount > 0 ? `${stockCount} i lager` : "I lager";
    const dimensionTag = extractDimensionTag(activeProduct.tags);
    const featureTags = extractFeatureTags(activeProduct, dimensionTag);
    const descriptionExcerpt = summarizeDescription(activeProduct.description);
    const hasMultipleProducts = products.length > 1;

    return (
        <section className="relative flex min-h-screen w-full flex-col justify-between bg-linear-to-b from-[#A5BAA4] via-[#8FA790] to-[#748D77] text-white">
            <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-between gap-8 px-6 pt-24 pb-8 lg:px-12 lg:pt-28 lg:pb-10">
                <div className="flex flex-1 flex-col items-center justify-center gap-6">
                    <h1 className="max-w-5xl text-center text-5xl leading-none font-normal tracking-tight text-white sm:text-7xl lg:text-8xl" style={{ fontFamily: "var(--font-display)" }}>
                        {activeProduct.title}
                    </h1>

                    <div className="grid w-full grid-cols-1 items-end gap-8 lg:grid-cols-3 lg:gap-10">
                        <div className="order-2 flex max-w-sm flex-col gap-4 lg:order-1">
                            {descriptionExcerpt ? (<p className="text-sm leading-relaxed text-white/90">{descriptionExcerpt}</p>) : null}
                            <div className="flex flex-wrap items-baseline gap-3">
                                <span className="text-base font-medium text-white">
                                    {priceLabel}
                                </span>
                                <span className="text-xs text-white/75">
                                    {stockLabel}
                                </span>
                            </div>
                        </div>

                        <div className="order-1 flex items-center justify-center lg:order-2">
                            {activeImage ? (
                                <div className="relative aspect-square w-full max-w-xs sm:max-w-sm">
                                    <Image src={activeImage.url} alt={activeImage.altText ?? activeProduct.title} fill priority sizes="(max-width: 1024px) 320px, 384px" className="object-contain mix-blend-multiply" />
                                </div>
                            ) : null}
                        </div>

                        <div className="order-3 flex flex-col items-start gap-4 lg:items-end lg:text-right">
                            <div className="flex items-center gap-2 text-sm text-white">
                                <Box className="size-4" strokeWidth={1.5} />
                                <span>{dimensionTag ?? activeProduct.productType}</span>
                            </div>
                            <p className="max-w-xs text-sm leading-relaxed text-white/85">
                                {[activeProduct.vendor, ...featureTags].filter(Boolean).join(" / ")}
                            </p>
                            <div className="flex flex-wrap items-center gap-3">
                                <Link href="#produkter" className="rounded-md bg-white/15 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/25">
                                    Specifikationer
                                </Link>
                                <Link href="#produkter" className="flex items-center gap-2 rounded-md bg-white/15 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-white/25">
                                    <Images className="size-3.5" strokeWidth={1.5} />
                                    <span>Visa galleri</span>
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="flex w-full justify-center">
                    <div className="relative flex w-full max-w-3xl flex-col">
                        {selectorOpen && hasMultipleProducts ? (
                            <div className="absolute inset-x-0 bottom-full z-20 pb-3">
                                <div className="grid grid-cols-1 gap-1.5 rounded-xl border border-neutral-200 bg-white p-3 text-neutral-900 shadow-xl sm:grid-cols-2">
                                    {products.map((product, index) => {
                                        const thumb = product.featuredImage?.url;
                                        const isSelected = index === selectedIndex;

                                        return (
                                            <button
                                                key={product.id}
                                                type="button"
                                                onClick={() => {
                                                    setSelectedIndex(index);
                                                    setSelectorOpen(false);
                                                }}
                                                className={`flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors ${isSelected ? "bg-neutral-100 font-medium text-neutral-900" : "text-neutral-700 hover:bg-neutral-50"}`}
                                            >
                                                <div className="flex min-w-0 items-center gap-3">
                                                    {thumb ? (
                                                        <div className="relative size-8 shrink-0 overflow-hidden rounded-md bg-neutral-50">
                                                            <Image src={thumb} alt={product.title} fill sizes="32px" className="object-contain p-0.5" />
                                                        </div>
                                                    ) : null}
                                                    <span className="truncate">
                                                        {product.title}
                                                    </span>
                                                </div>
                                                <span className="shrink-0 whitespace-nowrap text-xs text-neutral-500">
                                                    {formatPrice(product.priceRange.minVariantPrice.amount, product.priceRange.minVariantPrice.currencyCode)}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ) : null}

                        <div className="flex w-full flex-col items-stretch justify-between gap-3 rounded-xl bg-white p-2 text-neutral-900 shadow-lg sm:flex-row sm:items-center sm:gap-4 sm:pl-5">
                            <span className="truncate px-3 py-1 text-base font-medium text-neutral-900 sm:max-w-xs sm:px-0 sm:py-0" style={{ fontFamily: "var(--font-display)" }}>
                                {activeProduct.title}
                            </span>

                            <div className="hidden h-6 w-px shrink-0 bg-neutral-200 sm:block" />

                            <button type="button" onClick={() => hasMultipleProducts && setSelectorOpen((open) => !open)} className={`flex min-w-0 flex-1 items-center justify-between gap-3 px-3 py-2 text-left text-sm text-neutral-700 sm:px-0 ${hasMultipleProducts ? "cursor-pointer hover:text-neutral-900" : "cursor-default"}`}>
                                <span className="truncate font-medium text-neutral-900">
                                    {activeProduct.vendor}
                                </span>
                                {hasMultipleProducts ? (
                                    <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs text-neutral-500">
                                        <span>+{products.length - 1} modeller</span>
                                        <ChevronDown className={`size-4 transition-transform ${selectorOpen ? "rotate-180" : ""}`} strokeWidth={1.5} />
                                    </span>
                                ) : null}
                            </button>

                            <button type="button" className="flex shrink-0 items-center justify-between gap-5 whitespace-nowrap rounded-lg bg-neutral-900 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-neutral-800">
                                <span>Lägg i varukorg</span>
                                <span>{priceLabel}</span>
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    );
}