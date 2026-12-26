import { buildHref, PAGE_SIZE } from "@/lib/admin-list";
import Link from "next/link";

export function Pager({ base, params, page, total }: { base: string; params: Record<string, string | undefined>; page: number; total: number }) {
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const from = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const to = Math.min(total, page * PAGE_SIZE);

  return (
    <div className="ad-pager">
      <span>{total === 0 ? "Aucun resultat" : `${from}-${to} sur ${total}`}</span>
      {pages > 1 ? (
        <div>
          {page > 1 ? <Link className="ad-btn sm" href={buildHref(base, { ...params, page: page - 1 })}>Precedent</Link> : null}
          <span className="ad-btn sm" aria-current="page" style={{ background: "#f4f8f8" }}>Page {page} / {pages}</span>
          {page < pages ? <Link className="ad-btn sm" href={buildHref(base, { ...params, page: page + 1 })}>Suivant</Link> : null}
        </div>
      ) : null}
    </div>
  );
}
