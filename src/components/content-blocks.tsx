import type { ContentBlock } from "@/lib/content";

export function ContentBlocks({ blocks, large = false }: { blocks: ContentBlock[]; large?: boolean }) {
  return (
    <div className={`space-y-4 ${large ? "text-[calc(1.15rem*var(--text-scale,1))] leading-relaxed" : "text-lg"}`}>
      {blocks.map((b, i) =>
        b.type === "paragraph" ? (
          <p key={i}>{b.text}</p>
        ) : b.type === "tip" ? (
          <p key={i} className="rounded-2xl bg-sun/15 p-4 ring-1 ring-sun/40">
            <strong>Tip: </strong>
            {b.text}
          </p>
        ) : b.type === "picture" ? (
          <div key={i} className="flex items-center gap-4 rounded-3xl bg-white p-4 ring-2 ring-baby">
            <span aria-hidden="true" className="picture-card grid size-20 shrink-0 place-items-center rounded-2xl bg-baby/40 text-5xl">{b.icon}</span>
            <p className="font-semibold">{b.text}</p>
          </div>
        ) : (
          <p key={i} className="rounded-2xl bg-sky/10 p-4 ring-1 ring-sky/30">
            <strong>Think about it: </strong>
            {b.text}
          </p>
        ),
      )}
    </div>
  );
}
