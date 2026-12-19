export interface GtmEcommerceItem {
    item_id: string;
    item_name: string;
    item_brand?: string;
    item_category?: string;
    item_variant?: string;
    price: number;
    quantity: number;
}

export interface GtmEcommercePayload {
    currency: string;
    value: number;
    items: GtmEcommerceItem[];
}

export type GtmEcommerceEventName = "view_item" | "add_to_cart" | "remove_from_cart" | "begin_checkout";

declare global {
    interface Window {
        dataLayer?: Object[];
    }
}