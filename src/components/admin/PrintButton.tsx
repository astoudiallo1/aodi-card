"use client";

export function PrintButton({ label = "Imprimer" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="rounded-lg bg-aodi-violet-900 px-5 py-3 text-sm font-semibold text-white hover:bg-aodi-violet-800">
      {label}
    </button>
  );
}
