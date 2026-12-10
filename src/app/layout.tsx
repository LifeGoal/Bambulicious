import type { Metadata } from "next";
import { Outfit, Plus_Jakarta_Sans } from "next/font/google";
import { GoogleTagManager } from "@next/third-parties/google";
import "./globals.css";

const outfit = Outfit({
    subsets: ["latin"],
    weight: ["300", "400", "500", "600"],
    variable: "--font-outfit",
});

const plusJakarta = Plus_Jakarta_Sans({
    subsets: ["latin"],
    weight: ["400", "500", "600", "700"],
    variable: "--font-plus-jakarta",
});

export const metadata: Metadata = {
    title: "Bambulicious — 3D-skrivare, Filament & Tillbehör",
    description:
        "3D-skrivare, filament, reservdelar och mods från Bambu Lab, Creality och Anycubic.",
};

export default function RootLayout({
    children,
}: Readonly<{
    children: React.ReactNode;
}>) {
    const gtmId = process.env.NEXT_PUBLIC_GTM_ID;

    return (
        <html lang="sv" className={`${outfit.variable} ${plusJakarta.variable}`}>
            {gtmId ? <GoogleTagManager gtmId={gtmId} /> : null}
            <body className="min-h-screen bg-white text-neutral-900 antialiased">
                {children}
            </body>
        </html>
    );
}