import { AdminDialog } from "@/components/admin/AdminDialog";
import { AutoSubmitForm } from "@/components/admin/AutoSubmitForm";
import { Pager } from "@/components/admin/Pager";
import { buildHref, PAGE_SIZE, parsePage } from "@/lib/admin-list";
import { formatDate, formatMoney, orderStatusLabels, paymentStatusLabels } from "@/lib/admin-labels";
import { prisma } from "@/lib/prisma";
import type { OrderStatus, PaymentStatus, Prisma } from "@prisma/client";
import Link from "next/link";
import { FiPlus, FiSearch } from "react-icons/fi";
import { updateOrderStatusAction } from "./actions";

export const dynamic = "force-dynamic";

type OrdersPageProps = {
  searchParams: Promise<{ q?: string; status?: string; payment?: string; sort?: string; page?: string }>;
};

const orderStatuses = Object.keys(orderStatusLabels) as OrderStatus[];
const paymentStatuses = Object.keys(paymentStatusLabels) as PaymentStatus[];

function orderTag(status: OrderStatus) {
  if (status === "DELIVERED") return "";
  if (status === "CANCELLED") return "danger";
  if (status === "NEW") return "pending";
  return "info";
}

function paymentTag(status: PaymentStatus) {
  if (status === "PAID") return "";
  if (status === "REFUNDED") return "danger";
  return "pending";
}

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const raw = await searchParams;
  const query = (raw.q ?? "").trim();
  const orderStatus = orderStatuses.find((key) => key === raw.status);
  const paymentStatus = paymentStatuses.find((key) => key === raw.payment);
  const sort = raw.sort === "asc" ? "asc" : "desc";
  const page = parsePage(raw.page);

  const search: Prisma.OrderWhereInput = query
    ? {
        OR: [
          { orderNumber: { contains: query, mode: "insensitive" } },
          { customerName: { contains: query, mode: "insensitive" } },
          { customerPhone: { contains: query, mode: "insensitive" } },
          { customerEmail: { contains: query, mode: "insensitive" } },
          { companyName: { contains: query, mode: "insensitive" } },
        ],
      }
    : {};
  const base: Prisma.OrderWhereInput = { ...search, ...(paymentStatus ? { paymentStatus } : {}) };
  const where: Prisma.OrderWhereInput = { ...base, ...(orderStatus ? { orderStatus } : {}) };

  const [orders, total, groups, all, paid, pending] = await Promise.all([
    prisma.order.findMany({ where, orderBy: { createdAt: sort }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE }),
    prisma.order.count({ where }),
    prisma.order.groupBy({ by: ["orderStatus"], where: base, _count: { _all: true } }),
    prisma.order.count({ where: base }),
    prisma.order.aggregate({ where: { paymentStatus: "PAID" }, _sum: { totalAmount: true } }),
    prisma.order.aggregate({ where: { paymentStatus: { in: ["PENDING", "PARTIAL"] } }, _sum: { totalAmount: true }, _count: { _all: true } }),
  ]);
  const countOf = (key: OrderStatus) => groups.find((group) => group.orderStatus === key)?._count._all ?? 0;
  const keep = { q: query, payment: paymentStatus, sort: sort === "asc" ? "asc" : undefined };

  return (
    <div>
      <section className="ad-intro">
        <div>
          <h1>Commandes</h1>
          <p>Suivi commercial des commandes, du paiement jusqu&apos;a la livraison.</p>
        </div>
        <div className="ad-actions">
          <Link href="/admin/orders/new" className="ad-btn primary"><FiPlus size={16} /> Nouvelle commande</Link>
        </div>
      </section>

      <section className="ad-minis" aria-label="Resume financier">
        <article className="ad-card ad-mini"><div><p>Montant encaisse</p><strong>{formatMoney(paid._sum.totalAmount ?? 0)}</strong></div></article>
        <article className="ad-card ad-mini"><div><p>A encaisser ({pending._count._all})</p><strong>{formatMoney(pending._sum.totalAmount ?? 0)}</strong></div></article>
        <article className="ad-card ad-mini"><div><p>Commandes (filtre)</p><strong>{all}</strong></div></article>
      </section>

      <nav className="ad-tabs" aria-label="Filtrer par statut de commande">
        <Link href={buildHref("/admin/orders", keep)} className={`ad-tab${!orderStatus ? " active" : ""}`}>Toutes <b>{all}</b></Link>
        {orderStatuses.map((key) => (
          <Link key={key} href={buildHref("/admin/orders", { ...keep, status: key })} className={`ad-tab${orderStatus === key ? " active" : ""}`}>
            {orderStatusLabels[key]} <b>{countOf(key)}</b>
          </Link>
        ))}
      </nav>

      <section className="ad-card">
        <AutoSubmitForm action="/admin/orders" className="ad-toolbar">
          <label className="ad-field">
            <FiSearch size={16} aria-hidden="true" />
            <input type="search" name="q" defaultValue={query} placeholder="Numero, client, telephone..." aria-label="Rechercher une commande" />
          </label>
          <label className="ad-field">
            <select name="payment" defaultValue={paymentStatus ?? ""} aria-label="Paiement">
              <option value="">Tous les paiements</option>
              {paymentStatuses.map((key) => <option key={key} value={key}>{paymentStatusLabels[key]}</option>)}
            </select>
          </label>
          <label className="ad-field">
            <select name="sort" defaultValue={sort} aria-label="Tri">
              <option value="desc">Plus recentes</option>
              <option value="asc">Plus anciennes</option>
            </select>
          </label>
          {orderStatus ? <input type="hidden" name="status" value={orderStatus} /> : null}
          <span className="ad-count">{total} resultat(s)</span>
        </AutoSubmitForm>

        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>Commande</th>
                <th>Client</th>
                <th className="ad-hide-sm">Qte</th>
                <th>Montant</th>
                <th>Paiement</th>
                <th>Statut</th>
                <th className="ad-hide-sm">Date</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td><Link href={`/admin/orders/${order.id}`} style={{ fontWeight: 650 }}>{order.orderNumber}</Link></td>
                  <td>
                    <div className="ad-person" style={{ minWidth: 150 }}>
                      <div><strong>{order.customerName}</strong><small>{order.customerPhone || order.companyName || "-"}</small></div>
                    </div>
                  </td>
                  <td className="ad-hide-sm">{order.quantity}</td>
                  <td style={{ fontWeight: 650, whiteSpace: "nowrap" }}>{formatMoney(order.totalAmount)}</td>
                  <td><span className={`ad-tag ${paymentTag(order.paymentStatus)}`}>{paymentStatusLabels[order.paymentStatus]}</span></td>
                  <td><span className={`ad-tag ${orderTag(order.orderStatus)}`}>{orderStatusLabels[order.orderStatus]}</span></td>
                  <td className="ad-hide-sm">{formatDate(order.createdAt)}</td>
                  <td>
                    <div className="ad-row-actions">
                      <AdminDialog
                        triggerLabel="Statut"
                        title={`Commande ${order.orderNumber}`}
                        subtitle={order.customerName}
                      >
                        <div className="ad-detail"><span>Montant</span><strong>{formatMoney(order.totalAmount)}</strong></div>
                        <div className="ad-detail"><span>Quantite</span><strong>{order.quantity}</strong></div>
                                                <form action={updateOrderStatusAction.bind(null, order.id)} style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap" }}>
                          <label className="ad-field" style={{ flex: 1, minWidth: 160 }}>
                            <select name="paymentStatus" defaultValue={order.paymentStatus} aria-label="Nouveau statut de paiement">
                              {paymentStatuses.map((key) => <option key={key} value={key}>{paymentStatusLabels[key]}</option>)}
                            </select>
                          </label>
                          <label className="ad-field" style={{ flex: 1, minWidth: 180 }}>
                            <select name="orderStatus" defaultValue={order.orderStatus} aria-label="Nouveau statut">
                              {orderStatuses.map((key) => <option key={key} value={key}>{orderStatusLabels[key]}</option>)}
                            </select>
                          </label>
                          <button type="submit" className="ad-btn primary">Mettre a jour</button>
                        </form>
                      </AdminDialog>
                      <Link href={`/admin/orders/${order.id}`} className="ad-btn sm">Voir</Link>
                      <Link href={`/admin/orders/${order.id}/edit`} className="ad-btn sm ad-hide-sm">Modifier</Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {orders.length === 0 ? <div className="ad-empty-state"><strong>Aucune commande trouvee</strong>{query || orderStatus || paymentStatus ? "Modifiez la recherche ou les filtres." : "Creez votre premiere commande."}</div> : null}
        </div>
        <Pager base="/admin/orders" params={{ ...keep, status: orderStatus }} page={page} total={total} />
      </section>
    </div>
  );
}
