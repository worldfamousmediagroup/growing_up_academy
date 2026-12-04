"use client";

import dynamic from "next/dynamic";
import type { ComponentProps } from "react";
import type WorldExperience from "./WorldExperience";

/**
 * Loads the 3D world only in the browser and only on this page, so the
 * dashboard and every other page never download the 3D code or files.
 */
const World = dynamic(() => import("./WorldExperience"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-0 z-50 grid place-items-center bg-gradient-to-b from-sky/40 to-white">
      <p className="kid-font text-3xl font-semibold text-navy">Opening Academy World…</p>
    </div>
  ),
});

export function WorldLoader(props: ComponentProps<typeof WorldExperience>) {
  return <World {...props} />;
}
