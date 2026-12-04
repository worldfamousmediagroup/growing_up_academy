"use client";

export function PrintButton({ label = "Print" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="min-h-11 rounded-full px-5 font-bold text-royal ring-1 ring-royal/30 print:hidden">
      {label}
    </button>
  );
}
