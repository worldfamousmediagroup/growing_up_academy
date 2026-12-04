"use client";

import { useActionState } from "react";
import { exitChildMode } from "@/app/student/actions";
import { Button, Field, Notice, inputClass } from "@/components/ui";

export function ExitChildModeForm() {
  const [state, action, pending] = useActionState(exitChildMode, { message: "" });
  return (
    <form action={action} className="space-y-4">
      {state.message && <Notice tone="error">{state.message}</Notice>}
      <Field label="Parent password">
        <input name="password" type="password" autoComplete="current-password" className={inputClass} />
      </Field>
      <Button type="submit" disabled={pending} className="w-full">Open the parent area</Button>
    </form>
  );
}
