import { AdminDialog, ConfirmActionForm } from "@/components/admin/AdminDialog";
import { AutoSubmitForm } from "@/components/admin/AutoSubmitForm";
import { Pager } from "@/components/admin/Pager";
import { buildHref, PAGE_SIZE, parsePage } from "@/lib/admin-list";
import { prisma } from "@/lib/prisma";
import type { Prisma, ProfileType } from "@prisma/client";
import Link from "next/link";
import { FiPlus, FiSearch } from "react-icons/fi";
import { toggleProfileStatusAction } from "./actions";

export const dynamic = "force-dynamic";

type ProfilesPageProps = {
  searchParams: Promise<{ q?: string; status?: string; type?: string; sort?: string; page?: string }>;
};

const TYPE_LABELS: Record<ProfileType, string> = {
  GENERAL: "General",
  CORPORATE: "Corporate",
  ARCHITECTURE: "Architecture",
  COMMERCE: "Commerce",
  MUSIC: "Musique",
  ACTOR_CREATOR: "Artiste / Createur",
  TECH: "Tech",
  CRAFT: "Artisan / Metier",
};

function formatDate(date: Date) {
  return new Intl.DateTimeFormat("fr-FR", { day: "2-digit", month: "short", year: "numeric" }).format(date);
}

function initials(displayName: string) {
  return displayName.split(" ").filter(Boolean).slice(0, 2).map((part) => part.charAt(0)).join("").toUpperCase();
}

export default async function AdminProfilesPage({ searchParams }: ProfilesPageProps) {
  const raw = await searchParams;
  const query = (raw.q ?? "").trim();
  const status = raw.status === "active" || raw.status === "inactive" ? raw.status : "all";
  const type = (Object.keys(TYPE_LABELS) as ProfileType[]).find((key) => key === raw.type);
  const sort = raw.sort === "name" || raw.sort === "oldest" ? raw.sort : "recent";
  const page = parsePage(raw.page);

  const search: Prisma.ProfileWhereInput = query
    ? {
        OR: [
          { displayName: { contains: query, mode: "insensitive" } },
          { firstName: { contains: query, mode: "insensitive" } },
          { lastName: { contains: query, mode: "insensitive" } },
          { company: { contains: query, mode: "insensitive" } },
          { jobTitle: { contains: query, mode: "insensitive" } },
          { slug: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
        ],
      }
    : {};
  const base: Prisma.ProfileWhereInput = { ...search, ...(type ? { profileType: type } : {}) };
  const where: Prisma.ProfileWhereInput = { ...base, ...(status === "active" ? { isActive: true } : status === "inactive" ? { isActive: false } : {}) };

  const [profiles, total, countAll, countActive, countInactive] = await Promise.all([
    prisma.profile.findMany({
      where,
      orderBy: sort === "name" ? { displayName: "asc" } : { createdAt: sort === "oldest" ? "asc" : "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { _count: { select: { cards: true, products: true, services: true } } },
    }),
    prisma.profile.count({ where }),
    prisma.profile.count({ where: base }),
    prisma.profile.count({ where: { ...base, isActive: true } }),
    prisma.profile.count({ where: { ...base, isActive: false } }),
  ]);

  const keep = { q: query, type, sort: sort === "recent" ? undefined : sort };
  const tabs = [
    { key: "all", label: "Tous", count: countAll },
    { key: "active", label: "Actifs", count: countActive },
    { key: "inactive", label: "Desactives", count: countInactive },
  ];

  return (
    <div>
      <section className="ad-intro">
        <div>
          <h1>Profils clients</h1>
          <p>Tous les profils crees pour les cartes NFC AODI Card.</p>
        </div>
        <div className="ad-actions">
          <Link href="/admin/profiles/new" className="ad-btn primary"><FiPlus size={16} /> Nouveau profil</Link>
        </div>
      </section>

      <nav className="ad-tabs" aria-label="Filtrer par statut">
        {tabs.map((tab) => (
          <Link key={tab.key} href={buildHref("/admin/profiles", { ...keep, status: tab.key === "all" ? undefined : tab.key })} className={`ad-tab${status === tab.key ? " active" : ""}`}>
            {tab.label} <b>{tab.count}</b>
          </Link>
        ))}
      </nav>

      <section className="ad-card">
        <AutoSubmitForm action="/admin/profiles" className="ad-toolbar">
          <label className="ad-field">
            <FiSearch size={16} aria-hidden="true" />
            <input type="search" name="q" defaultValue={query} placeholder="Nom, entreprise, slug, e-mail..." aria-label="Rechercher un profil" />
          </label>
          <label className="ad-field">
            <select name="type" defaultValue={type ?? ""} aria-label="Type d'experience">
              <option value="">Toutes les experiences</option>
              {(Object.keys(TYPE_LABELS) as ProfileType[]).map((key) => <option key={key} value={key}>{TYPE_LABELS[key]}</option>)}
            </select>
          </label>
          <label className="ad-field">
            <select name="sort" defaultValue={sort} aria-label="Tri">
              <option value="recent">Plus recents</option>
              <option value="oldest">Plus anciens</option>
              <option value="name">Nom (A-Z)</option>
            </select>
          </label>
          {status !== "all" ? <input type="hidden" name="status" value={status} /> : null}
          <span className="ad-count">{total} resultat(s)</span>
        </AutoSubmitForm>

        <div className="ad-table-wrap">
          <table className="ad-table">
            <thead>
              <tr>
                <th>Profil</th>
                <th className="ad-hide-md">Fonction</th>
                <th className="ad-hide-md">Experience</th>
                <th>Statut</th>
                <th className="ad-hide-md">Contenus</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {profiles.map((profile) => (
                <tr key={profile.id}>
                  <td>
                    <div className="ad-person">
                      <span className="ad-thumb">
                        {profile.profilePhoto ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={profile.profilePhoto} alt="" />
                        ) : initials(profile.displayName)}
                      </span>
                      <div>
                        <strong>{profile.displayName}</strong>
                        <small>/{profile.slug} - cree le {formatDate(profile.createdAt)}</small>
                      </div>
                    </div>
                  </td>
                  <td className="ad-hide-md">{[profile.jobTitle, profile.company].filter(Boolean).join(" - ") || "-"}</td>
                  <td className="ad-hide-md">{TYPE_LABELS[profile.profileType]}</td>
                  <td><span className={`ad-tag${profile.isActive ? "" : " inactive"}`}>{profile.isActive ? "Actif" : "Desactive"}</span></td>
                  <td className="ad-hide-md"><span style={{ whiteSpace: "nowrap" }}>{profile._count.products} prod. - {profile._count.services} serv. - {profile._count.cards} carte(s)</span></td>
                  <td>
                    <div className="ad-row-actions">
                      <AdminDialog
                        triggerLabel="Details"
                        title={profile.displayName}
                        subtitle={`/${profile.slug}`}
                        footer={<Link href={`/admin/profiles/${profile.id}`} className="ad-btn primary">Ouvrir la fiche</Link>}
                      >
                        {[
                          ["Experience", TYPE_LABELS[profile.profileType]],
                          ["Fonction", profile.jobTitle],
                          ["Entreprise", profile.company],
                          ["Telephone", profile.phone],
                          ["WhatsApp", profile.whatsapp],
                          ["E-mail", profile.email],
                          ["Adresse", profile.address],
                        ].map(([label, value]) => (
                          <div key={label} className="ad-detail"><span>{label}</span><strong>{value || "-"}</strong></div>
                        ))}
                      </AdminDialog>
                      <Link href={`/${profile.slug}`} target="_blank" className="ad-btn sm">Voir</Link>
                      <Link href={`/admin/profiles/${profile.id}/edit`} className="ad-btn sm">Modifier</Link>
                      <Link href={`/admin/profiles/${profile.id}/products`} className="ad-btn sm ad-hide-md">Contenus</Link>
                      <Link href={`/admin/profiles/${profile.id}/card`} className="ad-btn sm ad-hide-md">Carte</Link>
                      <ConfirmActionForm
                        action={toggleProfileStatusAction.bind(null, profile.id)}
                        label={profile.isActive ? "Desactiver" : "Activer"}
                        title={profile.isActive ? "Desactiver ce profil ?" : "Activer ce profil ?"}
                        message={profile.isActive ? `Le profil public /${profile.slug} affichera une page « profil indisponible » (la carte NFC et le slug sont conserves).` : `Le profil public /${profile.slug} redeviendra visible.`}
                        confirmLabel={profile.isActive ? "Desactiver" : "Activer"}
                        danger={profile.isActive}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {profiles.length === 0 ? (
            <div className="ad-empty-state">
              <strong>Aucun profil trouve</strong>
              {query || type || status !== "all" ? "Modifiez la recherche ou les filtres." : "Creez votre premier profil client."}
            </div>
          ) : null}
        </div>
        <Pager base="/admin/profiles" params={{ ...keep, status: status === "all" ? undefined : status }} page={page} total={total} />
      </section>
    </div>
  );
}
