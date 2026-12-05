import { AdminTitle } from "@/components/admin-ui";
import { DesignSystemShowcase } from "@/components/gua/design-system-showcase";
import { requireStaff } from "@/lib/auth";

export const metadata = { title: "Design system" };

export default async function DesignSystemAdmin() {
  await requireStaff();
  return (
    <>
      <AdminTitle title="Design system">The official tokens and components. New pages must use these.</AdminTitle>
      <DesignSystemShowcase />
    </>
  );
}
