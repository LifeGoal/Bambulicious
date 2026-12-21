"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronLeft, ChevronRight, Minus, Plus, RotateCcw, ShieldCheck, Truck, X, ZoomIn } from "lucide-react";
import { useCart } from "@/components/cart/CartProvider";
import { trackAddToCart, trackViewItem } from "@/lib/analytics/gtm";
import type { ProductDetailProps, ProductInfoItem } from "@/types/components";
import type { ProductImage } from "@/types/shopify";
import { formatMoney } from "@/lib/shopify/storefront";
import { SafeHtml } from "@/components/ui/SafeHtml";

export function ProductDetail({ product, shop }: ProductDetailProps) {
    const { addItem, isBusy } = useCart();
    const initialVariant = product.variants.find((variant) => variant.availableForSale) ?? product.variants[0];
    const [selectedOptions, setSelectedOptions] = useState<Record<string, string>>(() => {
        const map: Record<string, string> = {};
        for (const option of initialVariant?.selectedOptions ?? []) map[option.name] = option.value;
        return map;
    });
    const [quantity, setQuantity] = useState(1);
    const [openInfoId, setOpenInfoId] = useState<string | null>("shipping");
    const [lightboxOpen, setLightboxOpen] = useState(false);

    const galleryImages = useMemo<ProductImage[]>(() => {
        const seen = new Set<string>();
        const list: ProductImage[] = [];
        for (const img of [product.featuredImage, ...product.images, ...product.variants.map((v) => v.image)]) {
            if (img?.url && !seen.has(img.url)) {
                seen.add(img.url);
                list.push(img);
            }
        }
        return list;
    }, [product]);

    const activeVariant = useMemo(() => {
        return (product.variants.find((variant) => variant.selectedOptions.every((opt) => selectedOptions[opt.name] === opt.value)) ?? initialVariant);
    }, [product.variants, selectedOptions, initialVariant]);

    useEffect(() => {
        trackViewItem(product, initialVariant);
    }, [product.id]);

    const [activeImageUrl, setActiveImageUrl] = useState<string>(initialVariant?.image?.url ?? galleryImages[0]?.url ?? "");
    const currentImage = galleryImages.find((img) => img.url === activeImageUrl) ?? activeVariant?.image ?? galleryImages[0] ?? null;
    const currentImageIndex = currentImage ? galleryImages.findIndex((img) => img.url === currentImage.url) : -1;

    useEffect(() => {
        if (!lightboxOpen) return;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === "Escape") setLightboxOpen(false);
            if (galleryImages.length <= 1) return;
            if (event.key === "ArrowRight") {
                const nextIndex = (currentImageIndex + 1 + galleryImages.length) % galleryImages.length;
                setActiveImageUrl(galleryImages[nextIndex].url);
            }
            if (event.key === "ArrowLeft") {
                const prevIndex = (currentImageIndex - 1 + galleryImages.length) % galleryImages.length;
                setActiveImageUrl(galleryImages[prevIndex].url);
            }
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener("keydown", handleKeyDown);
        };
    }, [lightboxOpen, galleryImages, currentImageIndex]);

    const stepGallery = (direction: -1 | 1) => {
        if (galleryImages.length <= 1) return;
        const nextIndex = (currentImageIndex + direction + galleryImages.length) % galleryImages.length;
        setActiveImageUrl(galleryImages[nextIndex].url);
    };
    const price = activeVariant?.price ?? product.priceRange.minVariantPrice;
    const compareAtPrice = activeVariant?.compareAtPrice ?? null;
    const priceAmount = Number.parseFloat(price.amount);
    const compareAmount = compareAtPrice ? Number.parseFloat(compareAtPrice.amount) : 0;
    const hasDiscount = compareAmount > priceAmount && priceAmount > 0;
    const isAvailable = Boolean(activeVariant?.availableForSale ?? product.availableForSale);
    const stockCount = activeVariant?.quantityAvailable;
    const maxQty = typeof stockCount === "number" && stockCount > 0 ? stockCount : 99;
    const stockLabel = !isAvailable ? "Slut i lager" : typeof stockCount === "number" && stockCount > 0 ? `${stockCount} i lager` : "I lager";
    const visibleOptions = product.options.filter((opt) => !(opt.name === "Title" && opt.values.length === 1 && opt.values[0] === "Default Title"));
    const displayTags = product.tags.filter((tag) => ![product.vendor.toLowerCase(), product.productType.toLowerCase(), "hero"].includes(tag.toLowerCase()));

    const handleSelectOption = (optionName: string, value: string) => {
        const nextOptions = { ...selectedOptions, [optionName]: value };
        setSelectedOptions(nextOptions);
        const matched = product.variants.find((variant) => variant.selectedOptions.every((opt) => nextOptions[opt.name] === opt.value));
        if (matched?.image?.url) setActiveImageUrl(matched.image.url);
    };

    const totalPriceLabel = formatMoney(String(priceAmount * quantity), price.currencyCode);
    const infoItems: ProductInfoItem[] = [
        {
            id: "shipping",
            title: shop?.shippingPolicy?.title || "Leverans & frakt",
            body: shop?.shippingPolicy?.body || "Skickas från lager inom 1-2 arbetsdagar med spårbar leverans. Fri frakt på beställningar över 1 500 kr.",
            isHtml: Boolean(shop?.shippingPolicy?.body),
        },
        {
            id: "returns",
            title: shop?.refundPolicy?.title || "Ångerrätt & returer",
            body: shop?.refundPolicy?.body || "30 dagars öppet köp och enkel retur. Produkten returneras i oanvänt skick i originalförpackning.",
            isHtml: Boolean(shop?.refundPolicy?.body),
        },
        {
            id: "warranty",
            title: "Garanti & support",
            body: "2 års garanti på 3D-skrivare och hårdvara samt 3 års reklamationsrätt enligt konsumentköplagen.",
        },
    ];

    return (
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-2 lg:gap-16">
            <div id="galleri" className="flex flex-col gap-4">
                <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-3xl bg-neutral-100">
                    {hasDiscount ? (
                        <span className="pointer-events-none absolute top-4 left-4 z-10 rounded-full bg-neutral-900 px-3 py-1 text-xs font-medium text-white">
                            Rea
                        </span>
                    ) : null}

                    {currentImage ? (
                        <button type="button" onClick={() => setLightboxOpen(true)} aria-label={`Förstora bild på ${product.title}`} className="group relative flex size-full cursor-zoom-in items-center justify-center p-8 sm:p-12">
                            <Image src={currentImage.url} alt={currentImage.altText ?? product.title} width={currentImage.width ?? 1000} height={currentImage.height ?? 1000} priority loading="eager" sizes="(max-width: 1024px) 100vw, 50vw" className="size-full object-contain transition-transform duration-300 group-hover:scale-103" />
                            <span aria-hidden="true" className="absolute right-4 bottom-4 flex size-10 items-center justify-center rounded-full bg-white text-neutral-900 opacity-0 shadow-xs transition-opacity duration-200 group-hover:opacity-100">
                                <ZoomIn className="size-4" strokeWidth={1.75} />
                            </span>
                        </button>
                    ) : <span className="text-sm text-neutral-600">Bild saknas</span>}
                </div>

                {galleryImages.length > 1 ? (
                    <div className="grid grid-cols-4 gap-3 sm:grid-cols-5">
                        {galleryImages.map((img) => {
                            const isActive = currentImage?.url === img.url;
                            return (
                                <button key={img.url} type="button" onClick={() => setActiveImageUrl(img.url)} className={`flex aspect-square items-center justify-center overflow-hidden rounded-xl bg-neutral-100 p-2 transition-all ${isActive ? "ring-2 ring-neutral-900" : "opacity-75 hover:opacity-100"}`}>
                                    <Image src={img.url} alt={img.altText ?? product.title} width={img.width ?? 160} height={img.height ?? 160} loading="lazy" sizes="120px" className="size-full object-contain" />
                                </button>
                            );
                        })}
                    </div>
                ) : null}
            </div>

            <div className="flex flex-col gap-6 lg:top-28 lg:self-start">
                <div className="flex flex-col gap-2">
                    <p className="text-sm text-neutral-500">
                        {[product.vendor, product.productType].filter(Boolean).join(" / ")}
                    </p>
                    <h1 className="font-display text-3xl font-normal tracking-tight text-neutral-900 sm:text-5xl">
                        {product.title}
                    </h1>
                    <span className="text-sm text-neutral-500">{stockLabel}</span>
                </div>

                <div className="flex flex-wrap items-baseline gap-3">
                    <span className="text-2xl font-medium text-neutral-900">
                        {formatMoney(price.amount, price.currencyCode)}
                    </span>
                    {hasDiscount && compareAtPrice ? (
                        <span className="text-base text-neutral-600 line-through">
                            {formatMoney(compareAtPrice.amount, compareAtPrice.currencyCode)}
                        </span>
                    ) : null}
                </div>

                {visibleOptions.length > 0 ? (
                    <div className="flex flex-col gap-5 border-t border-neutral-200 pt-6">
                        {visibleOptions.map((option) => (
                            <div key={option.id} className="flex flex-col gap-2.5">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="font-medium text-neutral-900">{option.name}</span>
                                    <span className="text-neutral-500">{selectedOptions[option.name]}</span>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {option.values.map((value) => {
                                        const isSelected = selectedOptions[option.name] === value;
                                        return (
                                            <button key={value} type="button" onClick={() => handleSelectOption(option.name, value)} className={`rounded-lg px-4 py-2 text-sm transition-colors ${isSelected ? "bg-neutral-900 font-medium text-white" : "bg-neutral-100 text-neutral-800 hover:bg-neutral-200"}`}>
                                                {value}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        ))}
                    </div>
                ) : null}

                <div className="flex items-stretch gap-3 pt-2">
                    <div className="flex items-center gap-1 rounded-xl bg-neutral-100 px-2">
                        <button type="button" onClick={() => setQuantity((q) => Math.max(1, q - 1))} aria-label="Minska antal" className="flex size-9 items-center justify-center rounded-lg text-neutral-700 transition-colors hover:bg-neutral-200">
                            <Minus className="size-4" strokeWidth={1.5} />
                        </button>
                        <span className="min-w-8 text-center text-sm font-medium text-neutral-900">{quantity}</span>
                        <button type="button" onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))} aria-label="Öka antal" className="flex size-9 items-center justify-center rounded-lg text-neutral-700 transition-colors hover:bg-neutral-200">
                            <Plus className="size-4" strokeWidth={1.5} />
                        </button>
                    </div>

                    <button
                        type="button"
                        disabled={!isAvailable || !activeVariant || isBusy}
                        onClick={async () => {
                            if (!activeVariant) return;
                            await addItem(activeVariant.id, quantity);
                            trackAddToCart(product, activeVariant, quantity);
                        }}
                        className="flex flex-1 items-center justify-between gap-4 rounded-xl bg-neutral-900 px-6 py-3.5 text-sm font-medium text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        <span>{isBusy ? "Lägger till..." : isAvailable ? "Lägg i varukorg" : "Slut i lager"}</span>
                        <span className="whitespace-nowrap">{totalPriceLabel}</span>
                    </button>
                </div>

                {displayTags.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                        {displayTags.map((tag) => (
                            <span key={tag} className="rounded-full bg-neutral-100 px-3 py-1 text-xs text-neutral-600">
                                {tag}
                            </span>
                        ))}
                    </div>
                ) : null}

                <div className="flex flex-col border-t border-neutral-200">
                    {infoItems.map((item) => {
                        const isOpen = openInfoId === item.id;
                        const Icon = item.id === "shipping" ? Truck : item.id === "returns" ? RotateCcw : ShieldCheck;
                        return (
                            <div key={item.id} className="flex flex-col border-b border-neutral-200">
                                <button type="button" onClick={() => setOpenInfoId(isOpen ? null : item.id)} aria-expanded={isOpen} className="flex items-center justify-between gap-4 py-4 text-left text-sm font-medium text-neutral-900 transition-opacity hover:opacity-70">
                                    <span className="flex items-center gap-3">
                                        <Icon className="size-4 shrink-0 text-neutral-500" strokeWidth={1.5} />
                                        <span>{item.title}</span>
                                    </span>
                                    <ChevronDown className={`size-4 shrink-0 text-neutral-600 transition-transform ${isOpen ? "rotate-180" : ""}`} strokeWidth={1.5} />
                                </button>
                                {isOpen ? (
                                    item.isHtml ? (
                                        <SafeHtml html={item.body} className="flex flex-col gap-2 pb-4 pl-7 text-sm leading-relaxed text-neutral-600" />
                                    ) : (
                                        <p className="pb-4 pl-7 text-sm leading-relaxed text-neutral-600">{item.body}</p>
                                    )
                                ) : null}
                            </div>
                        );
                    })}
                </div>
            </div>

            <AnimatePresence>
                {lightboxOpen && currentImage ? (
                    <motion.div
                        role="dialog"
                        aria-modal="true"
                        aria-label={`Förstorad bild på ${product.title}`}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        onClick={() => setLightboxOpen(false)}
                        className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/75 p-4 backdrop-blur-xs sm:p-8"
                    >
                        <motion.div
                            initial={{ opacity: 0, scale: 0.96 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.96 }}
                            transition={{ duration: 0.2 }}
                            onClick={(event) => event.stopPropagation()}
                            className="relative flex max-h-[88vh] w-full max-w-4xl flex-col items-center justify-center rounded-3xl bg-neutral-100 p-8 sm:p-14"
                        >
                            <button type="button" onClick={() => setLightboxOpen(false)} aria-label="Stäng förstorad bild" className="absolute top-4 right-4 z-10 flex size-10 items-center justify-center rounded-full bg-white text-neutral-900 transition-colors hover:bg-neutral-900 hover:text-white">
                                <X className="size-5" strokeWidth={1.75} />
                            </button>

                            {galleryImages.length > 1 ? (
                                <>
                                    <button type="button" onClick={() => stepGallery(-1)} aria-label="Föregående bild" className="absolute top-1/2 left-4 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-neutral-900 transition-colors hover:bg-neutral-900 hover:text-white">
                                        <ChevronLeft className="size-5" strokeWidth={1.75} />
                                    </button>
                                    <button type="button" onClick={() => stepGallery(1)} aria-label="Nästa bild" className="absolute top-1/2 right-4 z-10 flex size-11 -translate-y-1/2 items-center justify-center rounded-full bg-white text-neutral-900 transition-colors hover:bg-neutral-900 hover:text-white">
                                        <ChevronRight className="size-5" strokeWidth={1.75} />
                                    </button>
                                </>
                            ) : null}

                            <div className="flex max-h-[70vh] w-full items-center justify-center">
                                <Image src={currentImage.url} alt={currentImage.altText ?? product.title} width={currentImage.width ?? 1000} height={currentImage.height ?? 1000} loading="eager" sizes="(max-width: 1024px) 92vw, 900px" className="max-h-[70vh] w-auto object-contain" />
                            </div>

                            {galleryImages.length > 1 ? (
                                <span className="mt-4 text-sm text-neutral-600">
                                    {currentImageIndex + 1} / {galleryImages.length}
                                </span>
                            ) : null}
                        </motion.div>
                    </motion.div>
                ) : null}
            </AnimatePresence>
        </div>
    );
}