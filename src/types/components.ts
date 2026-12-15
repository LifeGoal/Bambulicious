import type { FeaturedCategorySection, StoreProduct } from "./shopify";

export type SortOption = "default" | "price-asc" | "price-desc" | "title-asc";

export interface HeaderProps {
    shopName: string;
    categories: string[];
    solid?: boolean;
}

export interface HeroProps {
    products: StoreProduct[];
}

export interface FeaturedCategoriesProps {
    sections: FeaturedCategorySection[];
}

export interface ProductCardProps {
    product: StoreProduct;
}

export interface ProductCatalogProps {
    products: StoreProduct[];
    categories: string[];
    initialCategory?: string;
    autoFocusSearch?: boolean;
}

export interface ProductsPageProps {
    searchParams: Promise<{ kategori?: string; sok?: string }>;
}