import type { GtmEcommerceEventName, GtmEcommerceItem, GtmEcommercePayload } from "@/types/analytics";
import type { CartLine, ProductVariant, StoreCart, StoreProduct } from "@/types/shopify";

function pushEcommerceEvent(event: GtmEcommerceEventName, ecommerce: GtmEcommercePayload) {
    if (typeof window === "undefined") return;
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({ event, ecommerce });
}

function toNumber(amount: string): number {
    const parsed = Number.parseFloat(amount);
    return Number.isFinite(parsed) ? parsed : 0;
}

function buildProductItem(product: StoreProduct, variant?: ProductVariant, quantity = 1): GtmEcommerceItem {
    const active = variant ?? product.variants[0];
    const variantTitle = active?.title && active.title !== "Default Title" ? active.title : undefined;
    return {
        item_id: active?.id ?? product.id,
        item_name: product.title,
        item_brand: product.vendor || undefined,
        item_category: product.productType || undefined,
        item_variant: variantTitle,
        price: toNumber(active?.price.amount ?? product.priceRange.minVariantPrice.amount),
        quantity,
    };
}

function buildCartLineItem(line: CartLine): GtmEcommerceItem {
    const variantTitle = line.merchandise.title !== "Default Title" ? line.merchandise.title : undefined;
    return {
        item_id: line.merchandise.id,
        item_name: line.merchandise.product.title,
        item_brand: line.merchandise.product.vendor || undefined,
        item_variant: variantTitle,
        price: toNumber(line.merchandise.price.amount),
        quantity: line.quantity,
    };
}

export function trackViewItem(product: StoreProduct, variant?: ProductVariant) {
    const item = buildProductItem(product, variant, 1);
    const currency = variant?.price.currencyCode ?? product.priceRange.minVariantPrice.currencyCode;
    pushEcommerceEvent("view_item", { currency, value: item.price, items: [item] });
}

export function trackAddToCart(product: StoreProduct, variant?: ProductVariant, quantity = 1) {
    const item = buildProductItem(product, variant, quantity);
    const currency = variant?.price.currencyCode ?? product.priceRange.minVariantPrice.currencyCode;
    pushEcommerceEvent("add_to_cart", { currency, value: Number((item.price * quantity).toFixed(2)), items: [item] });
}

export function trackRemoveFromCart(line: CartLine) {
    const item = buildCartLineItem(line);
    pushEcommerceEvent("remove_from_cart", {
        currency: line.cost.totalAmount.currencyCode,
        value: toNumber(line.cost.totalAmount.amount),
        items: [item],
    });
}

export function trackBeginCheckout(cart: StoreCart) {
    pushEcommerceEvent("begin_checkout", {
        currency: cart.cost.subtotalAmount.currencyCode,
        value: toNumber(cart.cost.subtotalAmount.amount),
        items: cart.lines.map(buildCartLineItem),
    });
}