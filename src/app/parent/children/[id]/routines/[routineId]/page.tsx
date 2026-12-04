import Link from "next/link";
import { notFound } from "next/navigation";
import { RoutineEditor } from "@/components/routine-editor";
import { Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import type { RoutineKind, RoutineStep } from "@/lib/routines";
import { createClient } from "@/lib/supabase/server";
import { saveRoutine } from "../../../../routine-actions";

export const metadata = { title: "Routine builder" };

export default async function RoutineBuilderPage({ params, searchParams }: { params: Promise<{ id: string; routineId: string }>; searchParams: Promise<{ saved?: string; error?: string }> }) {
  const adult = await requireParent();
  const [{ id, routineId }, { saved, error }] = await Promise.all([params, searchParams]);
  if (!/^[0-9a-f-]{36}$/i.test(id) || (routineId !== "new" && !/^[0-9a-f-]{36}$/i.test(routineId))) notFound();
  const supabase = await createClient();
  const { data: child } = await supabase.from("child_profiles").select("id, nickname").eq("id", id).eq("household_id", adult.householdId).maybeSingle();
  if (!child) notFound();
  let initial = { kind: "routine" as RoutineKind, title: "", steps: [] as RoutineStep[], read_aloud: true, minutes_per_step: null as number | null, template: null as string | null };
  if (routineId !== "new") {
    const { data: r } = await supabase.from("routines").select("kind, title, steps, read_aloud, minutes_per_step, template").eq("id", routineId).eq("child_id", child.id).maybeSingle();
    if (!r) notFound();
    initial = { kind: r.kind as RoutineKind, title: r.title, steps: r.steps as RoutineStep[], read_aloud: r.read_aloud, minutes_per_step: r.minutes_per_step, template: r.template };
  }
  return (
    <Container className="max-w-3xl space-y-6 py-10">
      <Link href={`/parent/children/${child.id}/routines`} className="font-bold text-royal">← {child.nickname}&apos;s routines</Link>
      <h1 className="text-4xl">{routineId === "new" ? "Build a routine" : `Edit: ${initial.title}`}</h1>
      {saved === "created" && <Notice tone="success">Added. Change any step, then save.</Notice>}
      {error && <Notice tone="error">{error.slice(0, 120)}</Notice>}
      <Card>
        <RoutineEditor action={saveRoutine} childId={child.id} routineId={routineId === "new" ? undefined : routineId} initial={initial} />
      </Card>
    </Container>
  );
}
