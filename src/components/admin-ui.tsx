import type { ReactNode } from "react";

export function AdminTitle({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-3xl">{title}</h1>
      {children && <p className="mt-1 max-w-3xl text-ink-soft">{children}</p>}
    </div>
  );
}

export const smallInput = "min-h-10 rounded-lg border border-navy/20 bg-white px-3 py-2 text-sm focus:border-royal focus:outline-none focus:ring-2 focus:ring-royal/30";
export const smallButton = "min-h-10 rounded-lg bg-royal px-4 text-sm font-bold text-white hover:bg-royal-soft disabled:opacity-50";

export function Table({ head, children }: { head: string[]; children: ReactNode }) {
  return (
    <div className="overflow-x-auto rounded-xl bg-white shadow-card">
      <table className="w-full text-left text-sm">
        <thead className="bg-ivory text-xs uppercase tracking-wide text-ink-soft">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-navy/10">{children}</tbody>
      </table>
    </div>
  );
}
