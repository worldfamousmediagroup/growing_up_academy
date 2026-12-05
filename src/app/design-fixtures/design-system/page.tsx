import { DesignSystemShowcase } from "@/components/gua/design-system-showcase";
import { requireDesignFixtures } from "@/lib/design-fixtures";

export const metadata = { title: "Design fixture: design system", robots: { index: false } };

export default function DesignSystemFixture() {
  requireDesignFixtures();
  return <div className="p-6"><DesignSystemShowcase /></div>;
}
