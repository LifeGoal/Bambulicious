import type { SafeHtmlBlock, SafeHtmlProps } from "@/types/components";

function decodeEntities(text: string): string {
    return text
        .replace(/&nbsp;/gi, " ")
        .replace(/&amp;/gi, "&")
        .replace(/&lt;/gi, "<")
        .replace(/&gt;/gi, ">")
        .replace(/&quot;/gi, '"')
        .replace(/&#39;/gi, "'")
        .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
        .replace(/\s+/g, " ")
        .trim();
}

function stripTags(html: string): string {
    return decodeEntities(html.replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, " "));
}

function parseHtmlBlocks(html: string): SafeHtmlBlock[] {
    const cleaned = html.replace(/<script[\s\S]*?<\/script>/gi, "").replace(/<style[\s\S]*?<\/style>/gi, "").trim();
    if (!cleaned) return [];

    const blocks: SafeHtmlBlock[] = [];
    const blockRegex = /<(h[1-4]|p|ul|ol)\b[^>]*>([\s\S]*?)<\/\1>/gi;
    let match: RegExpExecArray | null;

    while ((match = blockRegex.exec(cleaned)) !== null) {
        const tag = match[1].toLowerCase();
        const inner = match[2];

        if (tag === "ul" || tag === "ol") {
            const items = [...inner.matchAll(/<li\b[^>]*>([\s\S]*?)<\/li>/gi)].map((m) => stripTags(m[1])).filter(Boolean);
            if (items.length > 0) blocks.push({ type: "list", items });
        } else if (tag.startsWith("h")) {
            const text = stripTags(inner);
            if (text) blocks.push({ type: "heading", text });
        } else {
            const text = stripTags(inner);
            if (text) blocks.push({ type: "paragraph", text });
        }
    }

    if (blocks.length === 0) {
        const fallback = stripTags(cleaned);
        if (fallback) blocks.push({ type: "paragraph", text: fallback });
    }

    return blocks;
}

export function SafeHtml({ html, className }: SafeHtmlProps) {
    const blocks = parseHtmlBlocks(html);
    if (blocks.length === 0) return null;

    return (
        <div className={className ?? "flex flex-col gap-4 text-sm leading-relaxed text-neutral-600"}>
            {blocks.map((block, index) => {
                if (block.type === "heading") {
                    return <h3 key={index} className="font-display text-lg font-normal text-neutral-900">{block.text}</h3>;
                }
                if (block.type === "list" && block.items) {
                    return (
                        <ul key={index} className="flex list-disc flex-col gap-1.5 pl-5">
                            {block.items.map((item, itemIndex) => <li key={itemIndex}>{item}</li>)}
                        </ul>
                    );
                }
                return <p key={index}>{block.text}</p>;
            })}
        </div>
    );
}