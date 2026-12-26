import { AdminDialog } from "@/components/admin/AdminDialog";
import { AutoSubmitForm } from "@/components/admin/AutoSubmitForm";
import { Pager } from "@/components/admin/Pager";
import { buildHref, PAGE_SIZE, parsePage } from "@/lib/admin-list";
import { cardStatusLabels, formatDate } from "@/lib/admin-labels";
import { prisma } from "@/lib/prisma";
import type { CardStatus, Prisma } from "@prisma/client";
import Link from "next/link";
import { FiSearch } from "react-icons/fi";

export const dynamic = "force-dynamic";

type CardsPageProps = { searchParams: Promise<{ q?: string; status?: string; page?: string }> };

const STATUSES = Object.keys(cardStatusLabels) as CardStatus[];
const TAG: Record<CardStatus, string> = { AVAILABLE: "inactive", ASSIGNED: "info", PROGRAMMED: "info", READY: "pending", DELIVERED: "", DISABLED: "danger" };

export default async function CardsPage({ searchParams }: CardsPageProps) {
  const raw = await searchParams;
  const query = (raw.q ?? "").trim();
  const status = STATUSES.find((key) => key === raw.status);
  const page = parsePage(raw.page);

  const search: Prisma.CardWhereInput = query
    ? {
        OR: [
          { cardNumber: { contains: query, mode: "insensitive" } },
          { nfcUrl: { contains: query, mode: "insensitive" } },
          { profile: { displayName: { contains: query, mode: "insensitive" } } },
          { profile: { slug: { contains: query, mode: "insensitive" } } },
          { order: { orderNumber: { contains: query, mode: "insensitive" } } },
        ],
      }
    : {};
  const where: Prisma.CardWhereInput = { ...search, ...(status ? { status } : {}) };

  const [cards, total, groups, all] = await Promise.all([
    prisma.card.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { profile: { select: { displayName: true, slug: true } }, order: { select: { id: true, orderNumber: true } } },
    }),
    prisma.card.count({ where }),
    prisma.card.groupBy({ by: ["status"], where: search, _count: { _all: true } }),
    prisma.card.count({ where: search }),
  ]);
  const countOf = (key: CardStatus) => groups.find((group) => group.status === key)?._count._all ?? 0;

  return (
    <div>
      <section className="ad-intro">
        <div>
          <h1>Cartes NFC</h1>
          <p>Cartes AODI Card disponibles, attribuees, verifiees et livrees.</p>
        </div>
      </section>

      <nav className="ad-tabs" aria-label="Filtrer par statut">
        <Link href={buildHref("/admin/cards", { q: query })} className={`ad-tab${!status ? " active" : ""}`}>Toutes <b>{all}</b></Link>
        {STATUSES.map((key) => (
          <Link key={key} href={buildHref("/admin/cards", { q: query, status: key })} className={`ad-tab${status === key ? " active" : ""}`}>
            {cardStatusLabels[key]} <b>{countOf(key)}</b>
          </Link>
        ))}
      </nav>

      <section className="ad-card">
        <AutoSubmitForm action="/admin/cards" className="ad-toolbar">
          <label className="ad-field">
            <FiSearch size={16} aria-hidden="true" />
            <input type="search" name="q" defaultValue={query} placeholder="Numero, profil, commande, URL NFC..." aria-label="Rechercher une carte" />
          </label>
          {status ? <input type="hidden" name="status" value={status} /> : null}
          <span className="ad-count">{total} resultat(s)</span>
        </AutoSubmitForm>

        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>Carte</th>
                <th>Statut</th>
                <th>Profil</th>
                <th className="ad-hide-sm">Commande</th>
                <th className="ad-hide-sm">Creee le</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {cards.map((card) => (
                <tr key={card.id}>
                  <td><Link href={`/admin/cards/${card.id}`} style={{ fontWeight: 650 }}>{card.cardNumber}</Link></td>
                  <td><span className={`ad-tag ${TAG[card.status]}`}>{cardStatusLabels[card.status]}</span></td>
                  <td>{card.profile ? <Link href={`/${card.profile.slug}`} target="_blank">{card.profile.displayName} <small style={{ color: "var(--ad-muted)" }}>/{card.profile.slug}</small></Link> : "-"}</td>
                  <td className="ad-hide-sm">{card.order ? <Link href={`/admin/orders/${card.order.id}`} style={{ fontWeight: 600 }}>{card.order.orderNumber}</Link> : "-"}</td>
                  <td className="ad-hide-sm">{formatDate(card.createdAt)}</td>
                  <td>
                    <div className="ad-row-actions">
                      <AdminDialog
                        triggerLabel="Apercu"
                        title={card.cardNumber}
                        subtitle={cardStatusLabels[card.status]}
                        footer={<Link href={`/admin/cards/${card.id}`} className="ad-btn primary">Ouvrir la fiche</Link>}
                      >
                        {[
                          ["Statut", cardStatusLabels[card.status]],
                          ["Profil", card.profile ? `${card.profile.displayName} (/${card.profile.slug})` : null],
                          ["Commande", card.order?.orderNumber],
                          ["URL NFC", card.nfcUrl],
                          ["Verifiee le", card.verifiedAt ? formatDate(card.verifiedAt) : null],
                          ["Verifiee par", card.verifiedBy],
                          ["Livree le", card.deliveredAt ? formatDate(card.deliveredAt) : null],
                        ].map(([label, value]) => (
                          <div key={label} className="ad-detail"><span>{label}</span><strong>{value || "-"}</strong></div>
                        ))}
                      </AdminDialog>
                      <Link href={`/admin/cards/${card.id}`} className="ad-btn sm">Gerer</Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {cards.length === 0 ? <div className="ad-empty-state"><strong>Aucune carte</strong>{query || status ? "Modifiez la recherche ou les filtres." : "Les cartes sont creees depuis les commandes."}</div> : null}
        </div>
        <Pager base="/admin/cards" params={{ q: query, status }} page={page} total={total} />
      </section>
    </div>
  );
}
