import Link from "next/link";
import type { ReactNode } from "react";

export function AdminTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-3xl">{title}</h1>
      {children && <p className="mt-1 max-w-3xl text-ink-soft">{children}</p>}
    </div>
  );
}

export const smallInput = "min-h-10 rounded-xl border-2 border-gua-baby/80 bg-white px-3 py-2 text-sm focus:border-gua-link focus:outline-none focus:ring-2 focus:ring-gua-link/30";
export const smallButton = "gua-btn gua-btn-blue gua-btn-xs disabled:cursor-not-allowed disabled:opacity-50";

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="gua-card overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="bg-gua-soft-blue text-xs uppercase tracking-wide text-gua-academy-soft">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-navy/10">{children}</tbody>
      </table>
    </div>
  );
}

/** Overview counts as design-system tiles. Counts only, never a family's details. */
export function AdminMetrics({ metrics }: { metrics: [string, number, string?][] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {metrics.map(([label, value, href]) => (
        <div key={label} className="gua-card p-5">
          <p className="text-gua-academy-soft">{label}</p>
          <p className="gua-display mt-1 text-4xl text-gua-link">{value.toLocaleString("en-US")}</p>
          {href && <Link href={href} className="gua-btn gua-btn-white gua-btn-xs mt-3">Open</Link>}
        </div>
      ))}
    </div>
  );
}
