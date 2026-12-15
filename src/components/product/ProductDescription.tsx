import type { ProductDescriptionProps } from "@/types/components";

export function ProductDescription({ descriptionHtml, description }: ProductDescriptionProps) {
    if (!descriptionHtml && !description) return null;

    return (
        <section id="beskrivning" className="flex flex-col gap-8 border-t border-neutral-200 pt-16">
            <h2 className="font-display text-2xl font-normal tracking-tight text-neutral-900 sm:text-3xl">
                Beskrivning
            </h2>

            {descriptionHtml ? (
                <div
                    className="flex max-w-3xl flex-col gap-4 text-sm leading-relaxed text-neutral-600 [&_h1]:font-display [&_h1]:text-lg [&_h1]:font-normal [&_h1]:text-neutral-900 [&_h2]:font-display [&_h2]:text-lg [&_h2]:font-normal [&_h2]:text-neutral-900 [&_h3]:text-base [&_h3]:font-medium [&_h3]:text-neutral-900 [&_li]:leading-relaxed [&_strong]:font-medium [&_strong]:text-neutral-900 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-5"
                    dangerouslySetInnerHTML={{ __html: descriptionHtml }}
                />
            ) : (
                <p className="max-w-3xl text-sm leading-relaxed text-neutral-600">{description}</p>
            )}
        </section>
    );
}