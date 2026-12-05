import { Icon, type IconName } from "@/components/gua/icons";
import { AcademyActionButton, CheckRow, EmptyState, GlassCard, ProgressBar, ShortcutTile, StarBalance, TabHeader } from "@/components/gua/ui";

const COLORS: [string, string, string][] = [
  ["Baby Blue", "#87D7FA", "Rims, borders, progress start"],
  ["Sky Blue", "#38BDF8", "Fills and icons (never text)"],
  ["Sunshine Yellow", "#FFD629", "Primary buttons, active navigation"],
  ["Bright Yellow", "#FFE65C", "Highlights, tab headers"],
  ["Deep Academy Blue", "#102D80", "All headings and body text"],
  ["Academy Blue Soft", "#3A5A9F", "Secondary text"],
  ["Link Blue", "#0A6FC9", "Links, program names"],
  ["Soft Blue", "#DDF3FF", "Tiles and washes"],
  ["Pale Yellow", "#FFF4C5", "Tiles and highlights"],
  ["Success Green", "#22A447", "Completed (with a check and words)"],
  ["Lavender", "#C9B8F5", "Calm Corner"],
  ["Soft Pink", "#FFC7DD", "Kindness"],
  ["Warm Gold", "#F5B700", "Trophies"],
];
const ICONS: IconName[] = ["home", "learning", "star", "trophy", "family", "settings", "lotus", "target", "mountain", "books", "storybook", "controller", "wave", "check", "lock", "play"];

/**
 * The living design system preview: every token and shared component as it
 * really renders. Shown to staff at /admin/design-system.
 */
export function DesignSystemShowcase() {
  return (
    <div className="gua space-y-8 overflow-hidden rounded-[2rem] bg-gradient-to-b from-[#a8e1fd] to-[#eaf8ff] p-6">
      <header>
        <h1 className="text-[2.6rem]">Growing Up Academy design system</h1>
        <p className="mt-1 text-lg text-gua-academy-soft">Every page builds from these pieces. Rules: GROWING_UP_ACADEMY_DESIGN_SYSTEM.md in the repository.</p>
      </header>
      <GlassCard className="p-6">
        <h2 className="text-2xl">Colors</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {COLORS.map(([name, hex, use]) => (
            <li key={name} className="flex items-center gap-3">
              <span className="size-14 shrink-0 rounded-2xl border-2 border-white shadow" style={{ background: hex }} />
              <span><span className="block font-extrabold">{name}</span><span className="block font-mono text-sm">{hex}</span><span className="block text-sm text-gua-academy-soft">{use}</span></span>
            </li>
          ))}
        </ul>
      </GlassCard>
      <GlassCard className="space-y-3 p-6">
        <h2 className="text-2xl">Type</h2>
        <p className="font-[family-name:var(--font-gua-display)] text-[3rem] font-bold leading-none">Welcome, Jordan! (Fredoka 700)</p>
        <p className="font-[family-name:var(--font-gua-display)] text-[1.9rem] font-bold">Card title (Fredoka 700)</p>
        <p className="text-lg">Body text is Nunito 600 at 18 px with comfortable line spacing, in deep academy blue.</p>
        <p className="text-base font-extrabold uppercase tracking-wide">Labels: Nunito 800</p>
      </GlassCard>
      <GlassCard className="flex flex-wrap items-center gap-5 p-6">
        <h2 className="w-full text-2xl">Buttons and balance</h2>
        <AcademyActionButton icon="play">Continue Lesson</AcademyActionButton>
        <AcademyActionButton tone="blue">Secondary blue</AcademyActionButton>
        <AcademyActionButton tone="white">Quiet white</AcademyActionButton>
        <AcademyActionButton size="sm">Small</AcademyActionButton>
        <AcademyActionButton disabled>Not yet</AcademyActionButton>
        <StarBalance stars={1250} />
      </GlassCard>
      <div className="grid gap-6 lg:grid-cols-2">
        <GlassCard className="px-6 pb-5 pt-4">
          <TabHeader icon="target">Card with tab header</TabHeader>
          <ul>
            <CheckRow done>Completed item (check and words)</CheckRow>
            <CheckRow done={false}>Not yet (empty ring and words)</CheckRow>
          </ul>
          <div className="mt-4"><ProgressBar value={6} max={10} label="Sample progress" /></div>
        </GlassCard>
        <EmptyState title="Empty state" action={<AcademyActionButton size="sm">One next step</AcademyActionButton>}>A friendly line and one clear action.</EmptyState>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <ShortcutTile href="#" icon="books" label="Blue tile" />
        <ShortcutTile href="#" icon="storybook" label="Yellow tile" tone="yellow" />
      </div>
      <GlassCard className="p-6">
        <h2 className="text-2xl">Icons (code-drawn until painted icons are approved)</h2>
        <ul className="mt-4 flex flex-wrap gap-4">
          {ICONS.map((n) => (
            <li key={n} className="flex w-24 flex-col items-center gap-1 text-sm font-bold"><Icon name={n} size={56} />{n}</li>
          ))}
        </ul>
      </GlassCard>
    </div>
  );
}
