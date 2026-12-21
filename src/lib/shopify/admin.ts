import type { AdminTokenCache, CustomerOrder, CustomerOrdersResult, GraphQLResponse, Money, RawAdminOrderNode } from "@/types/shopify";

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