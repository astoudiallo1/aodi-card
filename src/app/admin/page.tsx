import { AdminBadge } from "@/components/admin/AdminBadge";
import { cardStatusLabels, formatMoney, orderStatusLabels, paymentStatusLabels } from "@/lib/admin-labels";
import { prisma } from "@/lib/prisma";
import { ActivityChart, conicGradient, type DonutSlice, type MonthPoint } from "@/components/admin/DashboardCharts";
import Link from "next/link";
import { FiCreditCard, FiDollarSign, FiShoppingBag, FiUsers } from "react-icons/fi";

export const dynamic = "force-dynamic";

const MONTHS = ["janv.", "fevr.", "mars", "avr.", "mai", "juin", "juil.", "aout", "sept.", "oct.", "nov.", "dec."];

function lastMonths(count: number): { key: string; label: string }[] {
  const now = new Date();
  return Array.from({ length: count }, (_, index) => {
    const date = new Date(now.getFullYear(), now.getMonth() - (count - 1 - index), 1);
    return { key: `${date.getFullYear()}-${date.getMonth()}`, label: MONTHS[date.getMonth()] };
  });
}

const CARD_COLORS: Record<string, string> = {
  AVAILABLE: "#bdc9d8",
  ASSIGNED: "#3974c2",
  PROGRAMMED: "#7454bb",
  READY: "#e7ad54",
  DELIVERED: "#008c80",
  DISABLED: "#ef6f6f",
};

export default async function AdminDashboardPage({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const { period } = await searchParams;
  const monthCount = period === "12" ? 12 : 6;
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - (monthCount - 1), 1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [
    totalProfiles,
    activeProfiles,
    openOrders,
    totalOrders,
    totalCards,
    paidRevenue,
    pendingPayments,
    cardGroups,
    recentProfileDates,
    recentOrderDates,
    latestProfiles,
    latestOrders,
    withoutPhoto,
    withoutWhatsapp,
    products,
    services,
    latestCards,
  ] = await Promise.all([
    prisma.profile.count(),
    prisma.profile.count({ where: { isActive: true } }),
    prisma.order.count({ where: { orderStatus: { notIn: ["DELIVERED", "CANCELLED"] } } }),
    prisma.order.count(),
    prisma.card.count(),
    prisma.order.aggregate({ _sum: { totalAmount: true }, where: { paymentStatus: "PAID" } }),
    prisma.order.count({ where: { paymentStatus: "PENDING" } }),
    prisma.card.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.profile.findMany({ where: { createdAt: { gte: sixMonthsAgo } }, select: { createdAt: true } }),
    prisma.order.findMany({ where: { createdAt: { gte: sixMonthsAgo } }, select: { createdAt: true } }),
    prisma.profile.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, displayName: true, company: true, slug: true, isActive: true } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 5, select: { id: true, orderNumber: true, customerName: true, totalAmount: true, orderStatus: true, paymentStatus: true } }),
    prisma.profile.count({ where: { profilePhoto: null } }),
    prisma.profile.count({ where: { whatsapp: null } }),
    prisma.product.count(),
    prisma.service.count(),
    prisma.card.findMany({ orderBy: { createdAt: "desc" }, take: 5, include: { profile: { select: { displayName: true, slug: true } }, order: { select: { orderNumber: true } } } }),
  ]);

  const months = lastMonths(monthCount);
  const counts = new Map(months.map((month) => [month.key, { profiles: 0, orders: 0 }]));
  for (const row of recentProfileDates) {
    const bucket = counts.get(`${row.createdAt.getFullYear()}-${row.createdAt.getMonth()}`);
    if (bucket) bucket.profiles += 1;
  }
  for (const row of recentOrderDates) {
    const bucket = counts.get(`${row.createdAt.getFullYear()}-${row.createdAt.getMonth()}`);
    if (bucket) bucket.orders += 1;
  }
  const chartData: MonthPoint[] = months.map((month) => ({ label: month.label, ...counts.get(month.key)! }));
  const chartHasData = chartData.some((point) => point.profiles > 0 || point.orders > 0);

  const slices: DonutSlice[] = (Object.keys(cardStatusLabels) as (keyof typeof cardStatusLabels)[]).map((status) => ({
    label: cardStatusLabels[status],
    value: cardGroups.find((group) => group.status === status)?._count._all ?? 0,
    color: CARD_COLORS[status],
  }));

  const metrics = [
    { name: "Profils actifs", value: String(activeProfiles), foot: `${totalProfiles} profil(s) au total`, icon: FiUsers, tone: "" },
    { name: "Commandes en cours", value: String(openOrders), foot: `${totalOrders} commande(s) au total`, icon: FiShoppingBag, tone: "blue" },
    { name: "Cartes NFC", value: String(totalCards), foot: `${slices.find((s) => s.label === "Livree")?.value ?? 0} livree(s)`, icon: FiCreditCard, tone: "purple" },
    { name: "Revenus encaisses", value: formatMoney(paidRevenue._sum.totalAmount ?? 0), foot: `${pendingPayments} paiement(s) en attente`, icon: FiDollarSign, tone: "amber" },
  ];

  const quality = [
    { label: "Profils sans photo", value: withoutPhoto },
    { label: "Profils sans WhatsApp", value: withoutWhatsapp },
    { label: "Produits", value: products },
    { label: "Services", value: services },
  ];

  return (
    <div>
      <section className="ad-intro">
        <div>
          <h1>Tableau de bord</h1>
          <p>Vue d&apos;ensemble de vos profils, commandes et cartes AODI Card (donnees reelles).</p>
        </div>
        <div className="ad-actions">
          <Link href="/admin/profiles/new" className="ad-btn"><FiUsers size={16} /> Nouveau profil</Link>
          <Link href="/admin/orders/new" className="ad-btn primary"><FiShoppingBag size={16} /> Nouvelle commande</Link>
        </div>
      </section>

      <section className="ad-metrics" aria-label="Indicateurs">
        {metrics.map((metric) => {
          const Icon = metric.icon;
          return (
            <article key={metric.name} className="ad-metric">
              <div className="ad-metric-top">
                {metric.name}
                <span className={`ad-metric-icon ${metric.tone}`}><Icon size={19} aria-hidden="true" /></span>
              </div>
              <div className="ad-metric-value">{metric.value}</div>
              <div className="ad-metric-foot">{metric.foot}</div>
            </article>
          );
        })}
      </section>

      <section className="ad-grid">
        <article className="ad-panel">
          <div className="ad-panel-head">
            <div>
              <h2>Activite des {monthCount} derniers mois</h2>
              <p>Profils crees et commandes recues, par mois</p>
            </div>
            <div className="ad-tabs" style={{ margin: 0 }}>
              <Link href="/admin" className={`ad-tab${monthCount === 6 ? " active" : ""}`}>6 mois</Link>
              <Link href="/admin?period=12" className={`ad-tab${monthCount === 12 ? " active" : ""}`}>12 mois</Link>
            </div>
          </div>
          {chartHasData ? (
            <>
              <div className="ad-chart"><ActivityChart data={chartData} /></div>
              <div className="ad-legend">
                <span><i style={{ background: "#008c80" }} />Profils crees</span>
                <span><i style={{ background: "#a8b8c9" }} />Commandes</span>
              </div>
            </>
          ) : (
            <p className="ad-empty">Aucune activite sur cette periode.</p>
          )}
        </article>

        <article className="ad-panel">
          <div className="ad-panel-head">
            <div>
              <h2>Etat des cartes</h2>
              <p>Repartition du parc NFC</p>
            </div>
            <Link href="/admin/cards" className="ad-link">Voir les cartes</Link>
          </div>
          <div className="ad-donut-wrap">
            <div className="ad-donut" style={{ background: conicGradient(slices) }} role="img" aria-label={`${totalCards} cartes au total`}>
              <div className="ad-donut-center"><strong>{totalCards}</strong><span>Cartes au total</span></div>
            </div>
          </div>
          <div className="ad-rows">
            {slices.map((slice) => (
              <div key={slice.label} className="ad-row">
                <span><i style={{ background: slice.color }} />{slice.label}</span>
                <b>{slice.value}</b>
              </div>
            ))}
          </div>
        </article>
      </section>

      <section className="ad-grid wide-left">
        <article className="ad-panel">
          <div className="ad-panel-head">
            <div>
              <h2>Cartes recentes</h2>
              <p>Les dernieres cartes enregistrees</p>
            </div>
            <Link href="/admin/cards" className="ad-link">Voir toutes les cartes</Link>
          </div>
          {latestCards.length > 0 ? (
            <div className="ad-table-wrap">
              <table className="ad-table">
                <thead><tr><th>Carte</th><th>Profil</th><th>Commande</th><th>Statut</th></tr></thead>
                <tbody>
                  {latestCards.map((card) => (
                    <tr key={card.id}>
                      <td><Link href={`/admin/cards/${card.id}`} style={{ fontWeight: 650 }}>{card.cardNumber}</Link></td>
                      <td>{card.profile ? card.profile.displayName : "-"}</td>
                      <td>{card.order?.orderNumber ?? "-"}</td>
                      <td><span className="ad-tag">{cardStatusLabels[card.status]}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="ad-empty">Aucune carte pour le moment.</p>}
        </article>

        <article className="ad-panel">
          <div className="ad-panel-head">
            <h2>Commandes recentes</h2>
            <Link href="/admin/orders" className="ad-link">Voir les commandes</Link>
          </div>
          <div className="ad-list">
            {latestOrders.length > 0 ? latestOrders.map((order) => (
              <div key={order.id} className="ad-list-item">
                <div>
                  <strong>{order.orderNumber}</strong>
                  <small>{order.customerName} - {formatMoney(order.totalAmount)}</small>
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                  <AdminBadge status={order.orderStatus} label={orderStatusLabels[order.orderStatus]} />
                  <AdminBadge kind="payment" status={order.paymentStatus} label={paymentStatusLabels[order.paymentStatus]} />
                </div>
              </div>
            )) : <p className="ad-empty">Aucune commande pour le moment.</p>}
          </div>
        </article>
      </section>

      <section className="ad-grid wide-left">
        <article className="ad-panel">
          <div className="ad-panel-head">
            <h2>Profils recents</h2>
            <Link href="/admin/profiles" className="ad-link">Voir tous les profils</Link>
          </div>
          <div className="ad-list">
            {latestProfiles.length > 0 ? latestProfiles.map((profile) => (
              <div key={profile.id} className="ad-list-item">
                <div>
                  <strong>{profile.displayName}</strong>
                  <small>{profile.company || "Entreprise non renseignee"} - /{profile.slug}</small>
                </div>
                <span className={profile.isActive ? "rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700" : "rounded-full bg-aodi-violet-100 px-3 py-1 text-xs font-semibold text-aodi-violet-700"}>
                  {profile.isActive ? "Actif" : "Desactive"}
                </span>
              </div>
            )) : <p className="ad-empty">Aucun profil pour le moment.</p>}
          </div>
        </article>

        <article className="ad-panel">
          <div className="ad-panel-head">
            <div>
              <h2>Qualite des contenus</h2>
              <p>Points a completer sur vos profils</p>
            </div>
          </div>
          <div className="ad-rows" style={{ paddingTop: 8 }}>
            {quality.map((item) => (
              <div key={item.label} className="ad-row" style={{ fontSize: 13 }}>
                <span>{item.label}</span>
                <b>{item.value}</b>
              </div>
            ))}
          </div>
        </article>
      </section>
    </div>
  );
}
