import Link from "next/link";
import { ConsentForm } from "@/components/parent-forms";
import { Card, Container, Notice } from "@/components/ui";
import { requireParent } from "@/lib/auth";
import { CONSENT_NOTICE_VERSION } from "@/lib/brand";

export const metadata = { title: "Parental consent" };

/** Direct notice to the parent, shown before any child information is collected. */
export default async function ConsentPage() {
  await requireParent();
  return (
    <Container className="max-w-3xl space-y-6 py-10">
      <h1 className="text-4xl">Your child&apos;s privacy</h1>
      <Notice tone="warning">
        This notice is a draft that has not yet had legal review. In development we record consent with the method
        shown below; the method used at launch will be confirmed with a lawyer.
      </Notice>
      <Card className="space-y-4 text-ink-soft">
        <h2 className="text-2xl text-ink">What we collect, and why</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li><strong>A first name or nickname</strong> you choose, shown only inside your family.</li>
          <li><strong>Birth year</strong>, used only to choose an age-appropriate division.</li>
          <li><strong>An avatar</strong> built from preset parts, and <strong>optional interests</strong> from a list.</li>
          <li><strong>Learning progress</strong>: lessons, quiz answers, challenges, reflections and badges.</li>
        </ul>
        <h2 className="pt-2 text-2xl text-ink">What we never do</h2>
        <ul className="list-disc space-y-2 pl-6">
          <li>Collect your child&apos;s full name, email, phone, address, school, location, photos or voice.</li>
          <li>Offer chat, messaging or public profiles.</li>
          <li>Show advertising or sell information, or send children&apos;s information to AI providers.</li>
        </ul>
        <h2 className="pt-2 text-2xl text-ink">Your rights</h2>
        <p>
          You can review, export or delete your child&apos;s information, and revoke consent, at any time from Settings.
          Read the full <Link href="/childrens-privacy" className="font-bold text-royal underline">children&apos;s privacy notice</Link>.
        </p>
        <p className="text-sm">Notice version {CONSENT_NOTICE_VERSION}.</p>
      </Card>
      <Card>
        <ConsentForm />
      </Card>
    </Container>
  );
}
