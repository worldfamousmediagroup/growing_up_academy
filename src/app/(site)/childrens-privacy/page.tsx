import { LegalDraft } from "@/components/legal-draft";

export const metadata = { title: "Children's privacy notice (draft)" };

export default function ChildrensPrivacyPage() {
  return (
    <LegalDraft
      title="Children's privacy notice"
      updated="December 4, 2026"
      sections={[
        ["Parents come first", <p key="a">A child profile can only be created by a parent or guardian, after they read this notice and give consent. Children never create their own accounts and never need an email address.</p>],
        ["What we collect about a child", <ul key="a" className="list-disc space-y-1 pl-6"><li>A first name or nickname chosen by the parent.</li><li>Birth year, used only to place the child in an age-appropriate division.</li><li>A character avatar built from preset options.</li><li>Optional interests chosen from a list.</li><li>Learning progress: lessons finished, quiz results, challenges and badges.</li></ul>],
        ["What we never collect from a child", <p key="a">Full names, email addresses, phone numbers, home addresses, school names, precise location, photos, videos or voice recordings. There is no chat and no public profile, so children cannot share personal information with others on the platform.</p>],
        ["How we use it", <p key="a">Only to provide the academy to your child and show you their progress. We do not use children&apos;s information for advertising, we do not sell it, and we do not send it to AI providers.</p>],
        ["Your rights as a parent", <p key="a">You can review your child&apos;s information, export it, stop further collection by revoking consent, or delete the child&apos;s profile and all of its data at any time from Settings in the parent dashboard.</p>],
        ["How long we keep it", <p key="a">For as long as the child&apos;s profile exists. When you delete a profile, its progress, challenges and badges are deleted with it. The final retention schedule will be confirmed during legal review.</p>],
      ]}
    />
  );
}
