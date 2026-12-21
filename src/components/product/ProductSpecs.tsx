import type { ProductSpecsProps } from "@/types/components";

export function ProductSpecs({ specifications }: ProductSpecsProps) {
    if (specifications.length === 0) return null;

    return (
        <section id="specifikationer" className="scroll-mt-16 flex flex-col gap-8 border-t border-neutral-200 pt-16">
            <h2 className="font-display text-2xl font-normal tracking-tight text-neutral-900 sm:text-3xl">
                Specifikationer
            </h2>

            <dl className="grid grid-cols-1 gap-x-16 md:grid-cols-2">
                {specifications.map((spec) => (
                    <div key={spec.label} className="flex items-baseline justify-between gap-6 border-b border-neutral-200 py-4 text-sm">
                        <dt className="text-neutral-500">{spec.label}</dt>
                        <dd className="text-right font-medium text-neutral-900">{spec.value}</dd>
                    </div>
                ))}
            </dl>
        </section>
    );
}