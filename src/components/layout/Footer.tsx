"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { FooterProps } from "@/types/components";

export function Footer({ shopName, categories }: FooterProps) {
    const pathname = usePathname();
    if (pathname.startsWith("/admin")) return null;

    const year = new Date().getFullYear();

    return (
        <footer className="w-full bg-linear-to-b from-[#8FA790] to-[#748D77] text-white">
            <div className="mx-auto flex w-full max-w-7xl flex-col gap-12 px-6 py-16 lg:px-12 lg:py-20">
                <div className="grid grid-cols-1 gap-10 md:grid-cols-3">
                    <div className="flex flex-col gap-4">
                        <Link href="/" className="font-display text-lg font-medium tracking-[0.22em] uppercase transition-opacity hover:opacity-80">
                            {shopName}
                        </Link>
                        <p className="max-w-xs text-sm leading-relaxed text-white/80">
                            3D-skrivare, filament, reservdelar och mods utvalda för pålitliga utskrifter.
                        </p>
                    </div>

                    <div className="flex flex-col gap-4">
                        <h3 className="font-display text-sm font-medium tracking-wider uppercase">
                            Sortiment
                        </h3>
                        <nav aria-label="Footer sortiment" className="flex flex-col gap-2.5 text-sm">
                            <Link href="/products" className="w-fit transition-opacity hover:opacity-70">
                                Alla produkter
                            </Link>
                            {categories.map((category) => (
                                <Link key={category} href={`/products?kategori=${encodeURIComponent(category)}`} className="w-fit transition-opacity hover:opacity-70">
                                    {category}
                                </Link>
                            ))}
                        </nav>
                    </div>

                    <div className="flex flex-col gap-4">
                        <h3 className="font-display text-sm font-medium tracking-wider uppercase">
                            Kundservice
                        </h3>
                        <ul className="flex flex-col gap-2.5 text-sm text-white/85">
                            <li>Leverans inom 1-2 arbetsdagar</li>
                            <li>Fri frakt över 1 500 kr</li>
                            <li>30 dagars öppet köp</li>
                            <li>2 års garanti på hårdvara</li>
                        </ul>
                    </div>
                </div>

                <div className="flex flex-col justify-between gap-3 border-t border-white/20 pt-6 text-xs sm:flex-row sm:items-center">
                    <span>&copy; {year} {shopName}. Alla rättigheter förbehållna.</span>
                </div>
            </div>
        </footer>
    );
}