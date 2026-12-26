"use client";

import { useState } from "react";
import type { Picture } from "@/lib/storybook";

/**
 * One painted picture of a book. The address is a checked, private one, so it
 * is a plain image (the image optimizer has no family's session). When it
 * can't load, the description takes its place and nothing is lost.
 */
export function BookPicture({ files, picture, square = false, eager = false, className = "" }: { files: string; picture: Picture; square?: boolean; eager?: boolean; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    if (!picture.alt) return null;
    return <p className={`rounded-3xl bg-gua-soft-blue p-5 text-base text-navy ${className}`}><b>Picture:</b> {picture.alt}</p>;
  }
  return (
    <div className={`@container relative overflow-hidden rounded-3xl bg-gua-soft-blue ${square ? "aspect-square" : "aspect-[3/2]"} ${className}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${files}${picture.file}`} alt={picture.alt} loading={eager ? "eager" : "lazy"} decoding="async" onError={() => setFailed(true)} className="size-full object-cover" />
      {picture.sign && (
        <div
          aria-hidden="true"
          className="absolute flex flex-col items-center justify-center overflow-hidden font-display leading-none text-royal"
          style={{ left: `${picture.sign.at[0] * 100}%`, top: `${picture.sign.at[1] * 100}%`, width: `${picture.sign.at[2] * 100}%`, height: `${picture.sign.at[3] * 100}%` }}
        >
          {picture.sign.lines.map((line, i, all) => (
            <span key={line} className={i === all.length - 1 ? "font-bold" : ""} style={i === all.length - 1 ? { fontSize: "5.8cqw", letterSpacing: "0.6cqw", lineHeight: 0.9 } : { fontSize: "1cqw" }}>{line}</span>
          ))}
        </div>
      )}
    </div>
  );
}
