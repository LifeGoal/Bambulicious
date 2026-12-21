import type { AdminInventoryOverview, AdminOrderSummary, AdminOrdersResult, AdminTokenCache, CustomerOrder, CustomerOrdersResult, GraphQLResponse, Money, RawAdminFullOrderNode, RawAdminOrderNode, RawAdminProductNode } from "@/types/shopify";
import type { BatchCatalogData, BatchProduct, RawAdminBatchProductNode } from "@/types/batch";

let cachedToken: AdminTokenCache | null = null;

function getAdminConfig() {
    const domain = (process.env.SHOPIFY_STORE_DOMAIN ?? "").replace(/^https?:\/\//, "").replace(/\/+$/, "").trim();
    const apiVersion = process.env.SHOPIFY_API_VERSION?.trim() || "2026-10";
    const clientId = process.env.SHOPIFY_ADMIN_CLIENT_ID?.trim() ?? "";
    const clientSecret = process.env.SHOPIFY_ADMIN_CLIENT_SECRET?.trim() ?? "";

    return { domain, clientId, clientSecret, endpoint: `https://${domain}/admin/api/${apiVersion}/graphql.json` };
}

async function getAdminAccessToken(forceRefresh = false): Promise<string> {
    if (!forceRefresh && cachedToken && cachedToken.expiresAt > Date.now() + 60_000) return cachedToken.token;

    const { domain, clientId, clientSecret } = getAdminConfig();
    if (!domain || !clientId || !clientSecret) throw new Error("SHOPIFY_STORE_DOMAIN, SHOPIFY_ADMIN_CLIENT_ID eller SHOPIFY_ADMIN_CLIENT_SECRET saknas i .env.local");

    const response = await fetch(`https://${domain}/admin/oauth/access_token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            grant_type: "client_credentials",
            client_id: clientId,
            client_secret: clientSecret,
        }),
        cache: "no-store",
    });

    if (!response.ok) {
        const body = await response.text();
        throw new Error(`Kunde inte hämta Shopify Admin-token (${response.status}): ${body.slice(0, 200)}`);
    }

    const json = (await response.json()) as { access_token?: string; expires_in?: number };
    if (!json.access_token) throw new Error("Shopify Admin OAuth returnerade ingen access_token.");

    const ttlMs = (json.expires_in ?? 3600) * 1000;
    cachedToken = { token: json.access_token, expiresAt: Date.now() + ttlMs };
    return cachedToken.token;
}

export async function shopifyAdminFetch<T>(query: string, variables?: Record<string, unknown>, retried = false): Promise<T> {
    const { endpoint } = getAdminConfig();
    const token = await getAdminAccessToken(retried);

    const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Shopify-Access-Token": token },
        body: JSON.stringify({ query, variables }),
        cache: "no-store",
    });

    if (response.status === 401 && !retried) {
        cachedToken = null;
        return shopifyAdminFetch<T>(query, variables, true);
    }

    if (!response.ok) {
        const body = await response.text();
        throw new Error(`Shopify Admin API fel (${response.status}): ${body.slice(0, 200)}`);
    }

    const json = (await response.json()) as GraphQLResponse<T>;
    if (json.errors?.length) throw new Error(json.errors.map((error) => error.message).join(", "));
    if (!json.data) throw new Error("Shopify Admin API returnerade tom data.");

    return json.data;
}

const CUSTOMER_ORDERS_QUERY = `
    query GetCustomerOrdersByEmail($first: Int!, $query: String!) {
        orders(first: $first, sortKey: CREATED_AT, reverse: true, query: $query) {
            nodes {
                id
                name
                email
                createdAt
                cancelledAt
                displayFinancialStatus
                displayFulfillmentStatus
                statusPageUrl
                totalPriceSet { shopMoney { amount currencyCode } }
                subtotalPriceSet { shopMoney { amount currencyCode } }
                totalShippingPriceSet { shopMoney { amount currencyCode } }
                lineItems(first: 25) {
                    nodes {
                        id
                        title
                        variantTitle
                        quantity
                        image { url altText width height }
                        originalTotalSet { shopMoney { amount currencyCode } }
                        discountedTotalSet { shopMoney { amount currencyCode } }
                        product { handle }
                    }
                }
            }
        }
    }
`;

function mapAdminOrder(raw: RawAdminOrderNode): CustomerOrder {
    const fallbackMoney: Money = { amount: "0", currencyCode: raw.totalPriceSet.shopMoney.currencyCode };
    return {
        id: raw.id,
        name: raw.name,
        email: raw.email ?? null,
        createdAt: raw.createdAt,
        cancelledAt: raw.cancelledAt,
        financialStatus: raw.displayFinancialStatus,
        fulfillmentStatus: raw.displayFulfillmentStatus,
        totalPrice: raw.totalPriceSet.shopMoney,
        subtotalPrice: raw.subtotalPriceSet?.shopMoney ?? fallbackMoney,
        shippingPrice: raw.totalShippingPriceSet?.shopMoney ?? fallbackMoney,
        statusPageUrl: raw.statusPageUrl,
        lineItems: raw.lineItems.nodes.map((item) => ({
            id: item.id,
            title: item.title,
            variantTitle: item.variantTitle && item.variantTitle !== "Default Title" ? item.variantTitle : null,
            quantity: item.quantity,
            productHandle: item.product?.handle ?? null,
            image: item.image,
            originalTotal: item.originalTotalSet.shopMoney,
            discountedTotal: item.discountedTotalSet.shopMoney,
        })),
    };
}

export async function getOrdersByEmail(email: string, first = 20): Promise<CustomerOrdersResult> {
    const normalized = email.trim().toLowerCase();
    if (!normalized) return { orders: [], error: null };

    try {
        const escaped = normalized.replace(/['"\\]/g, "");
        const data = await shopifyAdminFetch<{ orders: { nodes: RawAdminOrderNode[] } }>(CUSTOMER_ORDERS_QUERY, { first, query: `email:'${escaped}'` });
        const matchingOrders = data.orders.nodes.filter((node) => node.email?.trim().toLowerCase() === normalized).map(mapAdminOrder);

        return { orders: matchingOrders, error: null };
    } catch (err) {
        const message = err instanceof Error ? err.message : "Kunde inte hämta beställningar.";
        const lower = message.toLowerCase();
        if (lower.includes("protected-customer-data") || lower.includes("not approved to access the order")) {
            return { orders: [], error: "Appen saknar godkännande för skyddad kunddata (Protected Customer Data) i Shopify Partner Dashboard för att läsa ordrar." };
        }
        if (lower.includes("access denied")) return { orders: [], error: "Orderhistorik kräver behörigheten read_orders i Shopify Dev Dashboard." };
        return { orders: [], error: "Kunde inte hämta dina beställningar just nu. Försök igen om en stund." };
    }
}

const ADMIN_ORDERS_QUERY = `
    query GetAdminOrders($first: Int!) {
        orders(first: $first, sortKey: CREATED_AT, reverse: true) {
            nodes {
                id
                name
                email
                note
                tags
                createdAt
                cancelledAt
                displayFinancialStatus
                displayFulfillmentStatus
                statusPageUrl
                totalPriceSet { shopMoney { amount currencyCode } }
                subtotalPriceSet { shopMoney { amount currencyCode } }
                totalShippingPriceSet { shopMoney { amount currencyCode } }
                billingAddress { name company address1 address2 zip city country phone }
                shippingAddress { name company address1 address2 zip city country phone }
                lineItems(first: 25) {
                    nodes {
                        id
                        title
                        variantTitle
                        quantity
                        image { url altText width height }
                        originalTotalSet { shopMoney { amount currencyCode } }
                        discountedTotalSet { shopMoney { amount currencyCode } }
                        product { handle }
                    }
                }
            }
        }
    }
`;

const ADMIN_ORDER_UPDATE_MUTATION = `
    mutation UpdateAdminOrder($input: OrderInput!) {
        orderUpdate(input: $input) {
            order { id note tags }
            userErrors { field message }
        }
    }
`;

const ADMIN_INVENTORY_OVERVIEW_QUERY = `
    query GetAdminInventoryOverview($first: Int!) {
        products(first: $first, sortKey: INVENTORY_TOTAL) {
            nodes {
                id
                handle
                title
                vendor
                productType
                status
                totalInventory
                featuredImage { url altText width height }
            }
        }
    }
`;

function getStoreSlug(): string {
    const { domain } = getAdminConfig();
    return domain.replace(/\.myshopify\.com$/i, "");
}

function mapFullAdminOrder(raw: RawAdminFullOrderNode): AdminOrderSummary {
    const base = mapAdminOrder(raw);
    const numericId = raw.id.split("/").pop() ?? "";
    const storeSlug = getStoreSlug();

    return {
        ...base,
        numericId,
        customerName: raw.billingAddress?.name ?? raw.shippingAddress?.name ?? null,
        billingAddress: raw.billingAddress ?? null,
        shippingAddress: raw.shippingAddress ?? null,
        note: raw.note,
        tags: raw.tags ?? [],
        shopifyAdminUrl: `https://admin.shopify.com/store/${storeSlug}/orders/${numericId}`,
    };
}

export async function getAdminOrders(first = 50): Promise<AdminOrdersResult> {
    try {
        const data = await shopifyAdminFetch<{ orders: { nodes: RawAdminFullOrderNode[] } }>(ADMIN_ORDERS_QUERY, { first });
        return { orders: data.orders.nodes.map(mapFullAdminOrder), error: null };
    } catch (err) {
        const message = err instanceof Error ? err.message : "Kunde inte hämta ordrar från Shopify.";
        const lower = message.toLowerCase();
        if (lower.includes("protected-customer-data") || lower.includes("not approved to access the order")) return { orders: [], error: "Appen saknar godkännande för skyddad kunddata i Shopify Dev Dashboard." };
        return { orders: [], error: message };
    }
}

export async function updateAdminOrder(orderId: string, input: { note?: string; tags?: string[] }): Promise<{ ok: boolean; error?: string; order?: { id: string; note: string | null; tags: string[] } }> {
    try {
        const data = await shopifyAdminFetch<{ orderUpdate: { order: { id: string; note: string | null; tags: string[] } | null; userErrors: { message: string }[] } }>(ADMIN_ORDER_UPDATE_MUTATION, { input: { id: orderId, note: input.note, tags: input.tags } });

        if (data.orderUpdate.userErrors.length > 0) return { ok: false, error: data.orderUpdate.userErrors.map((e) => e.message).join(", ") };
        if (!data.orderUpdate.order) return { ok: false, error: "Shopify returnerade ingen uppdaterad order." };

        return { ok: true, order: data.orderUpdate.order };
    } catch (err) {
        const message = err instanceof Error ? err.message : "Kunde inte uppdatera ordern.";
        if (message.toLowerCase().includes("access denied")) return { ok: false, error: "Uppdatering av ordrar kräver behörigheten write_orders i Shopify Dev Dashboard." };
        return { ok: false, error: message };
    }
}

export async function getAdminInventoryOverview(): Promise<AdminInventoryOverview> {
    const data = await shopifyAdminFetch<{ products: { nodes: RawAdminProductNode[] } }>(ADMIN_INVENTORY_OVERVIEW_QUERY, { first: 250 });
    const products = data.products.nodes;
    const outOfStockCount = products.filter((p) => p.totalInventory <= 0).length;
    const lowStockProducts = products.filter((p) => p.totalInventory <= 5).slice(0, 8);

    return { totalProducts: products.length, outOfStockCount, lowStockProducts };
}

const ADMIN_BATCH_CATALOG_QUERY = `
    query GetAdminBatchCatalog($first: Int!) {
        locations(first: 5) {
            nodes { id name isActive }
        }
        products(first: $first, sortKey: TITLE) {
            nodes {
                id
                handle
                title
                vendor
                productType
                tags
                status
                totalInventory
                featuredImage { url altText width height }
                variants(first: 50) {
                    nodes {
                        id
                        title
                        price
                        compareAtPrice
                        inventoryQuantity
                        inventoryItem { id tracked }
                    }
                }
            }
        }
    }
`;

const PRODUCT_VARIANTS_BULK_UPDATE_MUTATION = `
    mutation BulkUpdateVariantPrices($productId: ID!, $variants: [ProductVariantsBulkInput!]!) {
        productVariantsBulkUpdate(productId: $productId, variants: $variants, allowPartialUpdates: true) {
            productVariants { id price compareAtPrice }
            userErrors { field message }
        }
    }
`;

const INVENTORY_SET_QUANTITIES_MUTATION = `
    mutation SetBatchInventoryQuantities($input: InventorySetQuantitiesInput!) {
        inventorySetQuantities(input: $input) {
            inventoryAdjustmentGroup { reason }
            userErrors { field message }
        }
    }
`;

const PRODUCT_METADATA_UPDATE_MUTATION = `
    mutation UpdateBatchProductMetadata($product: ProductUpdateInput!) {
        productUpdate(product: $product) {
            product { id productType tags }
            userErrors { field message }
        }
    }
`;

export async function getAdminBatchCatalog(): Promise<BatchCatalogData> {
    const data = await shopifyAdminFetch<{ locations: { nodes: { id: string; name: string; isActive: boolean }[] }; products: { nodes: RawAdminBatchProductNode[] }; }>(ADMIN_BATCH_CATALOG_QUERY, { first: 250 });

    const activeLocation = data.locations.nodes.find((loc) => loc.isActive) ?? data.locations.nodes[0] ?? null;

    const products: BatchProduct[] = data.products.nodes.map((node) => ({
        id: node.id,
        handle: node.handle,
        title: node.title,
        vendor: node.vendor,
        productType: node.productType,
        tags: node.tags ?? [],
        status: node.status,
        totalInventory: node.totalInventory,
        featuredImage: node.featuredImage,
        variants: node.variants.nodes.map((v) => ({
            id: v.id,
            title: v.title,
            price: v.price,
            compareAtPrice: v.compareAtPrice,
            inventoryQuantity: v.inventoryQuantity ?? 0,
            inventoryItemId: v.inventoryItem?.id ?? null,
            tracked: v.inventoryItem?.tracked ?? false,
        })),
    }));

    const categories = Array.from(new Set(products.map((p) => p.productType).filter(Boolean))).sort((a, b) => a.localeCompare(b, "sv"));
    const vendors = Array.from(new Set(products.map((p) => p.vendor).filter(Boolean))).sort((a, b) => a.localeCompare(b, "sv"));

    return {
        products,
        categories,
        vendors,
        locationId: activeLocation?.id ?? null,
        locationName: activeLocation?.name ?? null,
    };
}

export async function bulkUpdateVariantPrices(
    productId: string,
    variants: { id: string; price: string; compareAtPrice: string | null }[]
): Promise<{ ok: boolean; error?: string }> {
    try {
        const data = await shopifyAdminFetch<{ productVariantsBulkUpdate: { userErrors: { message: string }[] } }>(PRODUCT_VARIANTS_BULK_UPDATE_MUTATION, { productId, variants });
        if (data.productVariantsBulkUpdate.userErrors.length > 0) return { ok: false, error: data.productVariantsBulkUpdate.userErrors.map((e) => e.message).join(", ") };
        return { ok: true };
    } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Kunde inte uppdatera variantpriser." };
    }
}

export async function setInventoryQuantities(
    locationId: string,
    quantities: { inventoryItemId: string; quantity: number }[]
): Promise<{ ok: boolean; error?: string }> {
    try {
        const data = await shopifyAdminFetch<{ inventorySetQuantities: { userErrors: { message: string }[] } }>(
            INVENTORY_SET_QUANTITIES_MUTATION,
            {
                input: {
                    name: "available",
                    reason: "correction",
                    quantities: quantities.map((item) => ({
                        inventoryItemId: item.inventoryItemId,
                        locationId,
                        quantity: Math.max(0, Math.round(item.quantity)),
                        changeFromQuantity: null,
                    })),
                },
            }
        );
        if (data.inventorySetQuantities.userErrors.length > 0) return { ok: false, error: data.inventorySetQuantities.userErrors.map((e) => e.message).join(", ") };
        return { ok: true };
    } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Kunde inte uppdatera lagersaldo." };
    }
}

export async function updateProductMetadata(
    productId: string,
    input: { productType?: string; tags?: string[] }
): Promise<{ ok: boolean; error?: string }> {
    try {
        const data = await shopifyAdminFetch<{ productUpdate: { userErrors: { message: string }[] } }>(PRODUCT_METADATA_UPDATE_MUTATION, { product: { id: productId, ...input } });
        if (data.productUpdate.userErrors.length > 0) return { ok: false, error: data.productUpdate.userErrors.map((e) => e.message).join(", ") };
        return { ok: true };
    } catch (err) {
        return { ok: false, error: err instanceof Error ? err.message : "Kunde inte uppdatera produktdata." };
    }
}