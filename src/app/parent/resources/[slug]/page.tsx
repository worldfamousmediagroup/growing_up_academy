import { notFound } from "next/navigation";
import { ContentBlocks } from "@/components/content-blocks";
import { PrintButton } from "@/components/print-button";
import { Container, SampleLabel } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { contentBody } from "@/lib/content";
import { createClient } from "@/lib/supabase/server";

export default async function ResourcePage({ params }: { params: Promise<{ slug: string }> }) {
  await requireParent();
  const { slug } = await params;
  const supabase = await createClient();
  const { data } = await supabase.from("parent_resources").select("title, summary, body, is_sample").eq("slug", slug).maybeSingle();
  if (!data) notFound();
  const body = contentBody.safeParse(data.body);
  return (
    <Container className="max-w-3xl space-y-5 py-10">
      {data.is_sample && <SampleLabel />}
      <h1 className="text-4xl">{data.title}</h1>
      <ContentBlocks blocks={body.success ? body.data : []} />
      <PrintButton />
    </Container>
  );
}
