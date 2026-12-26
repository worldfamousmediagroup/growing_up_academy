import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { MoneyLab } from "@/components/money-lab";
import { SampleLabel } from "@/components/ui";
import { requireChild } from "@/lib/auth";
import { parseSimState } from "@/lib/money-sim";
import { getCampus } from "@/lib/student";
import { createPublicClient } from "@/lib/supabase/server";
import { saveMoney } from "../actions";
import { PageTitle } from "@/components/gua/ui";

export const metadata = { title: "Money Lab simulator" };

export default async function MoneyLabPage() {
  const { token, child } = await requireChild();
  const place = (await getCampus({ premium: child.premium, token })).places.find((p) => p.program?.slug === "money-masters");
  if (!place) notFound();
  // Still closed for this child: the building's own page explains how to open it.
  if (place.state !== "open") redirect(`/student/place/${place.slug}`);
  const { data } = await createPublicClient().rpc("child_money_state", { token });
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href={`/student/place/${place.slug}`} className="gua-btn gua-btn-white gua-btn-sm">← Back to the {place.name}</Link>
      <div className="flex flex-wrap items-center gap-3">
        <PageTitle icon="star" title="Coin Jar Challenge" />
        <SampleLabel>Sample activity</SampleLabel>
      </div>
      <p className="text-lg text-ink-soft">Everything here uses <b>pretend coins</b>. No real money, ever.</p>
      <MoneyLab initial={parseSimState(data)} save={saveMoney} />
    </div>
  );
}
