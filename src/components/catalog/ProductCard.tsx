import Image from "next/image";
import Link from "next/link";
import type { ProductCardProps } from "@/types/components";
import { formatMoney } from "@/lib/shopify/storefront";

export function ProductCard({ product }: ProductCardProps) {
    const firstVariant = product.variants[0];
    const image = product.featuredImage ?? firstVariant?.image ?? product.images[0] ?? null;
    const price = firstVariant?.price ?? product.priceRange.minVariantPrice;
    const compareAtPrice = firstVariant?.compareAtPrice ?? null;
    const priceAmount = Number.parseFloat(price.amount);
    const compareAmount = compareAtPrice ? Number.parseFloat(compareAtPrice.amount) : 0;
    const hasDiscount = compareAmount > priceAmount && priceAmount > 0;
    const variantCount = product.variants.length;
    const hasMultipleVariants = variantCount > 1 && !(variantCount === 1 && firstVariant?.title === "Default Title");
    const statusLabel = !product.availableForSale ? "Slut i lager" : hasMultipleVariants ? `${variantCount} varianter` : product.productType;

    return (
        <Link href={`/products/${product.handle}`} className="group flex flex-col gap-4">
            <div className="relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl bg-neutral-100 p-8 transition-colors duration-300 group-hover:bg-neutral-200/70">
                {hasDiscount ? (
                    <span className="absolute top-3 left-3 z-10 rounded-full bg-neutral-900 px-2.5 py-1 text-xs font-medium text-white">
                        Rea
                    </span>
                ) : null}
                {image ? (
                    <Image src={image.url} alt={image.altText ?? product.title} width={image.width ?? 1000} height={image.height ?? 1000} loading="lazy" sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="size-full object-contain transition-transform duration-500 ease-out group-hover:scale-105" />
                ) : <span className="text-xs text-neutral-600">Bild saknas</span>}
            </div>

            <div className="flex flex-col gap-1">
                <div className="flex items-start justify-between gap-3">
                    <h3 className="text-sm leading-snug font-medium text-neutral-900 transition-opacity group-hover:opacity-70">
                        {product.title}
                    </h3>
                    <div className="flex shrink-0 items-baseline gap-2 whitespace-nowrap">
                        {hasDiscount && compareAtPrice ? <span className="text-xs text-neutral-600 line-through">{formatMoney(compareAtPrice.amount, compareAtPrice.currencyCode)}</span> : null}
                        <span className="text-sm font-medium text-neutral-900">{formatMoney(price.amount, price.currencyCode)}</span>
                    </div>
                </div>

                <div className="flex items-center justify-between gap-2 text-xs text-neutral-500">
                    <span>{product.vendor}</span>
                    <span>{statusLabel}</span>
                </div>
            </div>
        </Link>
    );
}