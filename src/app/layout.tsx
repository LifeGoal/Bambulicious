import type { Metadata } from "next";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import { GoogleTagManager } from "@next/third-parties/google";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CartProvider } from "@/components/cart/CartProvider";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { getShopAndCategories } from "@/lib/shopify/storefront";
import type { ShopInfo } from "@/types/shopify";
import "./globals.css";

const outfit = Outfit({
    subsets: ["latin"],
    variable: "--font-outfit",
});

const plusJakarta = Plus_Jakarta_Sans({
    subsets: ["latin"],
    variable: "--font-plus-jakarta",
});

export const metadata: Metadata = {
    title: "Bambulicious",
    description: "3D-skrivare, filament, reservdelar och mods från bland annat Bambu Lab, Creality och Anycubic.",
    openGraph: {
        title: "Bambulicious",
        description: "3D-skrivare, filament, reservdelar och mods från bland annat Bambu Lab, Creality och Anycubic.",
        type: "website",
        locale: "sv_SE",
    }
};

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
    const gtmId = process.env.NEXT_PUBLIC_GTM_ID;
    let shop: ShopInfo = { name: "Bambulicious", description: null };
    let categories: string[] = [];

    try {
        const data = await getShopAndCategories();
        shop = data.shop;
        categories = data.categories;
    } catch (error) {
        console.error("Kunde inte hämta butiksinfo från Shopify:", error);
    }

    return (
        <html lang="sv" className={`${outfit.variable} ${plusJakarta.variable}`}>
            {gtmId ? <GoogleTagManager gtmId={gtmId} /> : null}
            <body className="flex flex-col min-h-screen bg-white text-neutral-900 antialiased">
                <CartProvider>
                    <Header shopName={shop.name} categories={categories} />
                    <main className="flex flex-1 flex-col">{children}</main>
                    <Footer shopName={shop.name} categories={categories} />
                    <CartDrawer />
                </CartProvider>
            </body>
        </html>
    );
}