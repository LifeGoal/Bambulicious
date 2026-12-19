import type { ProductDescriptionProps } from "@/types/components";
import { SafeHtml } from "@/components/ui/SafeHtml";

export function ProductDescription({ descriptionHtml, description }: ProductDescriptionProps) {
    if (!descriptionHtml && !description) return null;

    return (
        <section id="beskrivning" className="flex flex-col gap-8 border-t border-neutral-200 pt-16">
            <h2 className="font-display text-2xl font-normal tracking-tight text-neutral-900 sm:text-3xl">
                Beskrivning
            </h2>

            {descriptionHtml ? (
                <SafeHtml html={descriptionHtml} />
            ) : (
                <p className="text-sm leading-relaxed text-neutral-600">{description}</p>
            )}
        </section>
    );
}