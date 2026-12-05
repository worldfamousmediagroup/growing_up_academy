import { ComfortBar } from "@/components/comfort-bar";
import { StudentDashboardView } from "@/components/gua/student-dashboard";
import { StudentShellView } from "@/components/gua/student-shell";
import { requireDesignFixtures } from "@/lib/design-fixtures";

export const metadata = { title: "Design fixture: student dashboard", robots: { index: false } };

/** Sample data for screenshots only (DESIGN_FIXTURES=on). Not real children or progress. */
export default async function StudentDashboardFixture({ searchParams }: { searchParams: Promise<{ world?: string }> }) {
  requireDesignFixtures();
  const { world } = await searchParams;
  return (
    <StudentShellView
      rootAttributes={{ "data-division": "intermediate" }}
      nickname="Jordan"
      avatar={{ look: "boy", skin: "#7A4321", hair: "curly", hairColor: "#2B1B12", outfit: "#3D7DD8", accessory: "none" }}
      stars={24}
      familyDot
      currentPath="/student"
      comfort={<ComfortBar compact mutedByProfile={false} stillByProfile={false} breakReminderMinutes={null} />}
    >
      <StudentDashboardView
        data={{
          nickname: "Jordan",
          lesson: { id: "00000000-0000-0000-0000-000000000000", title: "A Seat at the Table", summary: "Learn fun and easy table manners for everyday life!", program: "Charm School", programSlug: "charm-school" },
          started: true,
          goals: [
            { id: "1", title: "Practice good table manners", achieved: true },
            { id: "2", title: "Be more responsible at home", achieved: true },
            { id: "3", title: "Learn to manage frustration", achieved: false },
          ],
          bar: { label: "Build good habits", done: 6, total: 10, level: "Charm Crew Member" },
          welcomeWaiting: false,
          storybooksHref: "#",
          // ?world=1 shows the Academy World card (only there when the flag is on and 3D is allowed).
          worldHref: world ? "#" : undefined,
        }}
      />
    </StudentShellView>
  );
}
