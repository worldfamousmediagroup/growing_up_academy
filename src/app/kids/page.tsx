import Link from "next/link";
import { Suspense } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { KidSignIn } from "@/components/kid-sign-in";
import { PaintedMeadow } from "@/components/gua/scenery";
import { getActiveChild } from "@/lib/auth";
import { FAMILY_COOKIE, normalizeFamilyCode } from "@/lib/kid-pictures";
import { forgetFamily, lookUpFamily } from "./actions";

export const metadata = { title: "Kids sign in" };

/**
 * Kids sign in on their own: family code (remembered on devices the parent
 * chose), then their avatar, then their 4 secret pictures.
 */
async function KidsBody() {
  if (await getActiveChild()) redirect("/student");
  const saved = normalizeFamilyCode((await cookies()).get(FAMILY_COOKIE)?.value ?? "");
  const kids = saved ? await lookUpFamily(saved) : [];
  const remembered = saved && kids.length > 0 ? { code: saved, kids } : null;
  return (
    <>
      <div className="rounded-[2rem] bg-white/92 p-6 shadow-[var(--shadow-gua-card)] sm:p-8">
        <KidSignIn remembered={remembered} />
      </div>
      {remembered && (
        <form action={forgetFamily} className="mt-4 text-center">
          <button className="text-base font-semibold text-gua-academy-soft underline">Not your family? Use a different code</button>
        </form>
      )}
    </>
  );
}

export default function KidsPage() {
  return (
    <div data-student-root className="gua gua-sky relative min-h-dvh overflow-hidden pb-28">
      <header className="mx-auto flex max-w-2xl items-center justify-between px-5 pt-5">
        <Link href="/" aria-label="Growing Up Academy home"><Logo width={150} /></Link>
        <Link href="/sign-in" className="gua-btn gua-btn-white gua-btn-sm">Grown-ups</Link>
      </header>
      <main id="main" className="relative z-10 mx-auto mt-6 max-w-2xl px-5">
        <h1 className="sr-only">Kids sign in</h1>
        <Suspense fallback={<div className="rounded-[2rem] bg-white/92 p-8 text-xl font-bold text-gua-academy">Opening…</div>}>
          <KidsBody />
        </Suspense>
      </main>
      <PaintedMeadow className="absolute inset-x-0 bottom-0" />
    </div>
  );
}
