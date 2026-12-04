import { LegalDraft } from "@/components/legal-draft";

export const metadata = { title: "Privacy policy (draft)" };

export default function PrivacyPage() {
  return (
    <LegalDraft
      title="Privacy policy"
      updated="December 4, 2026"
      sections={[
        ["Who we are", <p key="a">Growing Up Academy is an online learning academy for children ages 7 to 17, used through a parent or guardian&apos;s account. For children&apos;s information, also read our children&apos;s privacy notice.</p>],
        ["What we collect from adults", <p key="a">Your name, email address and password (stored only as a secure hash by our authentication provider), your consent records, your notification choices, and, if you subscribe, a payment customer reference. Card details are handled by our payment processor and never reach our servers.</p>],
        ["How we use it", <p key="a">To run your account, let you manage your children&apos;s profiles, send messages you asked for, process memberships and respond to support requests. We do not sell personal information and we do not show behavioral advertising.</p>],
        ["Service providers", <p key="a">We use a small number of providers to run the service, such as hosting, a database, email delivery and payment processing. They process data only on our instructions. The final list will be published here before launch.</p>],
        ["Your choices", <p key="a">You can update your details, change notification settings, export your family&apos;s data or delete your account from Settings in the parent dashboard, or by contacting us.</p>],
        ["Security", <p key="a">Data is encrypted in transit, access is limited by role, and staff accounts require two-step sign-in. No system is perfectly secure, and we will tell you promptly if a problem affects your information.</p>],
        ["Contact", <p key="a">Questions about privacy can be sent through our contact page, choosing &quot;Privacy or my child&apos;s data&quot;.</p>],
      ]}
    />
  );
}
