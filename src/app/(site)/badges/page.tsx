import { Container, PageHeader } from "@/components/ui";
import { ORIGINAL_BADGES } from "@/lib/brand";

export const metadata = { title: "Achievement Badges" };

export default function BadgesPage() {
  return (
    <>
      <PageHeader eyebrow="Achievement badges" title="Collectible badges for real growth.">
        Every badge stands for ten real-world challenges a child has done and a parent has confirmed. Badge artwork is being
        designed and will be shown here once approved.
      </PageHeader>
      <Container className="grid gap-4 py-14 sm:grid-cols-2 lg:grid-cols-5">
        {ORIGINAL_BADGES.map(([name], i) => (
          <div key={name} className="flex flex-col items-center rounded-2xl bg-white p-5 text-center shadow-card">
            <div aria-hidden className="bg-metallic-gold flex size-20 items-center justify-center rounded-full font-display text-2xl text-midnight ring-4 ring-gold-light/50">
              {i + 1}
            </div>
            <p className="mt-3 font-bold">{name.replace("The ", "")}</p>
          </div>
        ))}
      </Container>
    </>
  );
}
