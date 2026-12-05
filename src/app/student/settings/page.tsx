import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { GlassCard, PageTitle, TabHeader } from "@/components/gua/ui";
import { requireChild } from "@/lib/auth";
import { readAvatar } from "@/lib/avatars";

export const metadata = { title: "Settings" };

/** Settings a child can see. Saved settings stay with the grown-up; quick comfort changes are always at the top of the page. */
export default async function StudentSettingsPage() {
  const { child } = await requireChild();
  return (
    <div className="space-y-6">
      <PageTitle icon="settings" title="Settings">Make the academy feel just right for you.</PageTitle>
      <div className="grid gap-6 desk:grid-cols-2">
        <GlassCard aria-labelledby="avatar-heading" className="flex flex-col items-center gap-3 px-5 pb-6 pt-4 text-center">
          <div className="self-start"><TabHeader icon="family" id="avatar-heading">My avatar</TabHeader></div>
          <Avatar avatar={readAvatar(child.avatar)} size={180} label={`${child.nickname}'s avatar`} />
          <p className="text-lg">Want a new look? Ask your grown-up to open the avatar builder in the parent area.</p>
        </GlassCard>
        <GlassCard aria-labelledby="comfort-heading" className="px-5 pb-6 pt-4">
          <TabHeader icon="lotus" id="comfort-heading">Comfort</TabHeader>
          <ul className="space-y-3 text-lg">
            <li><span className="font-extrabold">🔊 Sound off</span> and <span className="font-extrabold">✋ Stop moving</span> are at the top of every page. Tap them any time.</li>
            <li><span className="font-extrabold">The Calm Corner</span> is always one tap away, whenever you need a quiet break.</li>
            <li>Bigger text, reading help and other settings are saved by your grown-up.</li>
          </ul>
          <Link href="/student/grown-up" className="gua-btn gua-btn-white gua-btn-sm mt-5">Grown-ups</Link>
        </GlassCard>
      </div>
    </div>
  );
}
