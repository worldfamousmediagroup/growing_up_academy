import Link from "next/link";
import { Suspense } from "react";
import { ResetForm, SignInForm } from "@/components/auth-forms";
import { AuthScene } from "@/components/site/auth-scene";
import { Card, Container, Notice } from "@/components/ui";

export const metadata = { title: "Sign in" };

async function LinkError({ searchParams }: { searchParams: Promise<{ error?: string; ended?: string }> }) {
  const { error, ended } = await searchParams;
  if (ended) return <Notice tone="info">The academy session on this device has ended. A grown-up can sign in to open it again.</Notice>;
  return error === "link" ? <Notice tone="error">That link has expired or was already used. Please sign in or request a new one.</Notice> : null;
}

export default function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string; ended?: string }> }) {
  return (
    <Container className="grid items-start gap-10 py-14 md:grid-cols-2">
      <AuthScene line="Welcome back! Your child's academy is waiting." crew={["jordan", "maya"]} />
      <div>
        <h1 className="text-4xl">Welcome back</h1>
        <p className="mt-2 text-ink-soft">Parents and guardians sign in here. Kids, <Link href="/kids" className="font-bold text-royal underline">sign in with your pictures here</Link>.</p>
        <Card className="mt-6 space-y-5">
          <Suspense fallback={null}>
            <LinkError searchParams={searchParams} />
          </Suspense>
          <SignInForm />
        </Card>
        <div className="mt-6"><ResetForm /></div>
        <p className="mt-6 text-ink-soft">
          New here? <Link href="/get-started" className="font-bold text-royal underline">Create a parent account</Link>
        </p>
      </div>
    </Container>
  );
}
