"use client";

import { useActionState } from "react";

export type FormState = { error?: string; ok?: string } | undefined;

export function ActionForm({
  action, children, className,
}: {
  action: (s: FormState, f: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className={className} aria-busy={pending}>
      {children}
      {state?.error && <p role="alert" className="mt-3 rounded-lg bg-tomato-soft px-3 py-2 text-sm text-tomato">{state.error}</p>}
      {state?.ok && <p role="status" className="mt-3 rounded-lg bg-emerald-100 px-3 py-2 text-sm text-emerald-800">{state.ok}</p>}
    </form>
  );
}
