import Link from "next/link";
import { SignUpForm } from "@/components/auth-forms";
import { AuthScene } from "@/components/site/auth-scene";
import { Card, Container } from "@/components/ui";

export const metadata = { title: "Get Started" };

const STEPS = ["Create your parent account", "Read the children's privacy notice and give consent", "Add your child with a nickname and avatar", "Open the academy on your child's tablet"];

export default function GetStartedPage() {
  return (
    <Container className="grid gap-10 py-14 lg:grid-cols-[1fr_1.1fr]">
      <div>
        <h1 className="text-4xl">Get Started Free</h1>
        <p className="mt-3 text-lg text-ink-soft">
          Growing Up Academy accounts belong to parents and guardians. Your child never needs an email address.
        </p>
        <ol className="mt-6 space-y-3">
          {STEPS.map((step, i) => (
            <li key={step} className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-gua-sun font-bold">{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
        <div className="mt-8"><AuthScene line="Hi! Let's set up your family's academy together." crew={["sofia", "cameron"]} /></div>
      </div>
      <Card>
        <SignUpForm />
        <p className="mt-5 text-ink-soft">
          Already have an account? <Link href="/sign-in" className="font-bold text-royal underline">Sign in</Link>
        </p>
      </Card>
    </Container>
  );
}
