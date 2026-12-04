import Image from "next/image";

/**
 * The approved Growing Up Academy logo, shown exactly as supplied (1536 x 1024).
 * It is only ever scaled proportionally: never cropped, recolored or redrawn.
 * Smaller variants (icon, horizontal, light background) need Jay's approval first.
 */
export function Logo({ width = 240, priority = false, className = "" }: { width?: number; priority?: boolean; className?: string }) {
  const height = Math.round((width * 1024) / 1536);
  return (
    <Image
      src="/brand/growing-up-academy-logo-primary.png"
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
