import Image from "next/image";

/**
 * The approved Growing Up Academy logo (the kid-friendly version Jay supplied on
 * 2026-12-04), shown exactly as supplied (1536 x 1024, white background).
 * It is only ever scaled proportionally: never cropped, recolored or redrawn.
 * On dark or colored backgrounds it sits on a white card (`card`), so nothing
 * of the artwork is clipped. Other variants need Jay's approval first.
 */
export function Logo({ width = 240, priority = false, className = "", card = false }: { width?: number; priority?: boolean; className?: string; card?: boolean }) {
  const height = Math.round((width * 1024) / 1536);
  const image = (
    <Image
      src="/brand/growing-up-academy-logo-kids.png"
      alt="Growing Up Academy. Ready for Life."
      width={width}
      height={height}
      priority={priority}
      sizes={`${width}px`}
      className={`h-auto ${className}`}
      style={{ width, height: "auto" }}
    />
  );
  return card ? <span className="inline-block rounded-2xl bg-white p-1.5 shadow-card">{image}</span> : image;
}
