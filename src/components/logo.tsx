import Image from "next/image";

/**
 * The approved Growing Up Academy sticker logo (Jay supplied it on 2026-12-04),
 * shown exactly as supplied: 1536 x 1024 with a transparent background and a
 * soft glow, so it sits straight on any page color with no card behind it.
 * It is only ever scaled proportionally: never cropped, recolored or redrawn.
 * Other variants need Jay's approval first.
 */
export function Logo({ width = 240, priority = false, className = "" }: { width?: number; priority?: boolean; className?: string }) {
  const height = Math.round((width * 1024) / 1536);
  return (
    <Image
      src="/brand/growing-up-academy-logo-sticker.png"
      alt="Growing Up Academy. Ready for Life."
      width={width}
      height={height}
      priority={priority}
      sizes={`${width}px`}
      className={`h-auto ${className}`}
      style={{ width, height: "auto" }}
    />
  );
}
