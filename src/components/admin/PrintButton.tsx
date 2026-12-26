"use client";

export function PrintButton({ label = "Imprimer" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="ad-btn primary">
      {label}
    </button>
  );
}
