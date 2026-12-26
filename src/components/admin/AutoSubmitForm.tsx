"use client";

import { useRef, type ReactNode } from "react";

/** Formulaire GET : les listes (select) soumettent immediatement, la recherche texte apres une courte pause. */
export function AutoSubmitForm({ action, className, children }: { action: string; className?: string; children: ReactNode }) {
  const formRef = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  function schedule(delay: number) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => formRef.current?.requestSubmit(), delay);
  }

  return (
    <form
      ref={formRef}
      action={action}
      method="get"
      className={className}
      onChange={(event) => {
        const target = event.target as HTMLElement;
        if (target instanceof HTMLSelectElement) schedule(0);
        else if (target instanceof HTMLInputElement && target.type === "search") schedule(400);
      }}
    >
      {children}
    </form>
  );
}
