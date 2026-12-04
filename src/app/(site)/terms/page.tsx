import { LegalDraft } from "@/components/legal-draft";

export const metadata = { title: "Terms of service (draft)" };

export default function TermsPage() {
  return (
    <LegalDraft
      title="Terms of service"
      updated="December 4, 2026"
      sections={[
        ["Accounts", <p key="a">Accounts are for adults 18 and over. You are responsible for your account and for the child profiles you create, and for supervising your children&apos;s use of the academy.</p>],
        ["Memberships", <p key="a">Some programs require a paid membership. Prices, billing periods and cancellation terms will be shown before you subscribe. You can cancel at any time from the parent dashboard, and access continues until the end of the paid period.</p>],
        ["Our content", <p key="a">Lessons, stories, characters, artwork and the Growing Up Academy and Charm School Kids names and logos belong to us. You may print activities and certificates for your family&apos;s personal use.</p>],
        ["Acceptable use", <p key="a">Please do not try to access other families&apos; information, disrupt the service, or copy our content for resale.</p>],
        ["Educational purpose", <p key="a">The academy supports, and does not replace, the guidance of parents, teachers and professionals. We do not promise particular educational outcomes.</p>],
        ["Changes", <p key="a">If we make important changes to these terms, we will tell you by email or in the parent dashboard before they take effect.</p>],
      ]}
    />
  );
}
