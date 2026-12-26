import { AdminHeader } from "@/components/admin/AdminHeader";
import { ProfileForm, type AdminProfileFormData } from "@/components/admin/ProfileForm";
import { ProductForm } from "@/components/dashboard/ProductForm";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  createGalleryItemAction,
  createLinkAction,
  createProductAction,
  createServiceAction,
  deleteGalleryItemAction,
  deleteLinkAction,
  deleteProductAction,
  deleteServiceAction,
  updateClientProfileAction,
} from "./actions";

const INPUT = "mt-2 w-full rounded-lg border border-aodi-violet-100 bg-white px-4 py-3 text-sm outline-none transition focus:border-aodi-gold focus:ring-2 focus:ring-aodi-gold/20";
const LABEL = "text-xs font-semibold uppercase tracking-[0.18em] text-aodi-violet-700/70";
const SUBMIT = "inline-flex items-center justify-center rounded-lg bg-aodi-violet-900 px-6 py-3 text-sm font-semibold text-white shadow-card transition hover:bg-aodi-violet-800";
const FORM = "mt-5 grid gap-4 rounded-lg border border-aodi-violet-100 bg-[#FBF8F1]/90 p-5 shadow-sm sm:grid-cols-2";
const LIST = "mt-5 divide-y divide-aodi-violet-100 overflow-hidden rounded-lg border border-aodi-violet-100 bg-[#FBF8F1]/90 shadow-sm";

function DeleteButton({ action }: { action: () => Promise<void> }) {
  return (
    <form action={action}>
      <button type="submit" className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">Supprimer</button>
    </form>
  );
}

export const dynamic = "force-dynamic";

type DashboardPageProps = {
  searchParams: Promise<{ slug?: string; token?: string }>;
};

function formatPrice(price: number, currency: string) {
  return new Intl.NumberFormat("fr-FR").format(price) + " " + currency;
}

function toFormProfile(profile: NonNullable<Awaited<ReturnType<typeof getClientProfile>>>): AdminProfileFormData {
  return {
    firstName: profile.firstName,
    lastName: profile.lastName,
    displayName: profile.displayName,
    jobTitle: profile.jobTitle ?? "",
    company: profile.company ?? "",
    bio: profile.bio ?? "",
    phone: profile.phone ?? "",
    whatsapp: profile.whatsapp ?? "",
    email: profile.email ?? "",
    instagram: profile.instagram ?? "",
    snapchat: profile.snapchat ?? "",
    tiktok: profile.tiktok ?? "",
    facebook: profile.facebook ?? "",
    linkedin: profile.linkedin ?? "",
    website: profile.website ?? "",
    address: profile.address ?? "",
    profilePhoto: profile.profilePhoto,
    coverPhoto: profile.coverPhoto,
  };
}

async function getClientProfile(slug: string, token: string) {
  return prisma.profile.findFirst({
    where: {
      slug: slug.trim().toLowerCase(),
      ownerToken: token,
    },
    include: {
      products: { orderBy: { createdAt: "desc" } },
      services: { orderBy: { createdAt: "desc" } },
      customLinks: { orderBy: { createdAt: "desc" } },
      galleryItems: { orderBy: { createdAt: "desc" } },
    },
  });
}

function DashboardLogin() {
  return (
    <main className="bogolan-page min-h-dvh px-4 py-10 text-aodi-violet-900">
      <section className="mx-auto max-w-xl rounded-lg border border-aodi-violet-100 bg-[#FBF8F1]/95 p-6 shadow-card">
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-aodi-gold-dark">Dashboard client</p>
        <h1 className="mt-3 font-display text-3xl font-semibold">Acceder a mon profil</h1>
        <form className="mt-6 grid gap-4" action="/dashboard">
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-aodi-violet-700/70">Slug</span>
            <input name="slug" required placeholder="moussa" className="mt-2 w-full rounded-lg border border-aodi-violet-100 bg-white px-4 py-3 text-sm outline-none transition focus:border-aodi-gold focus:ring-2 focus:ring-aodi-gold/20" />
          </label>
          <label className="block">
            <span className="text-xs font-semibold uppercase tracking-[0.18em] text-aodi-violet-700/70">Code d&apos;acces</span>
            <input name="token" required className="mt-2 w-full rounded-lg border border-aodi-violet-100 bg-white px-4 py-3 text-sm outline-none transition focus:border-aodi-gold focus:ring-2 focus:ring-aodi-gold/20" />
          </label>
          <button type="submit" className="inline-flex items-center justify-center rounded-lg bg-aodi-violet-900 px-6 py-3 text-sm font-semibold text-white shadow-card transition hover:bg-aodi-violet-800">
            Ouvrir mon dashboard
          </button>
        </form>
      </section>
    </main>
  );
}

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const { slug, token } = await searchParams;

  if (!slug && !token) {
    return <DashboardLogin />;
  }

  if (!slug || !token) {
    notFound();
  }

  const profile = await getClientProfile(slug, token);

  if (!profile) {
    notFound();
  }

  const dashboardUrl = `/dashboard?slug=${encodeURIComponent(profile.slug)}&token=${encodeURIComponent(token)}`;

  return (
    <main className="bogolan-page min-h-dvh text-aodi-violet-900">
      <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:py-10">
        <AdminHeader
          eyebrow="Dashboard client"
          title={profile.displayName}
          description={`Mon profil public : /${profile.slug}. Les modifications sont enregistrees en base sans redeploiement.`}
        />

        <nav className="mt-6 flex flex-wrap gap-2">
          <a href="#profil" className="rounded-lg border border-aodi-violet-200 bg-white px-4 py-2 text-sm font-semibold text-aodi-violet-900 hover:border-aodi-gold">Mon profil</a>
          <a href="#boutique" className="rounded-lg border border-aodi-violet-200 bg-white px-4 py-2 text-sm font-semibold text-aodi-violet-900 hover:border-aodi-gold">Ma boutique</a>
          <a href="#services" className="rounded-lg border border-aodi-violet-200 bg-white px-4 py-2 text-sm font-semibold text-aodi-violet-900 hover:border-aodi-gold">Mes services</a>
          <a href="#liens" className="rounded-lg border border-aodi-violet-200 bg-white px-4 py-2 text-sm font-semibold text-aodi-violet-900 hover:border-aodi-gold">Mes liens</a>
          <a href="#galerie" className="rounded-lg border border-aodi-violet-200 bg-white px-4 py-2 text-sm font-semibold text-aodi-violet-900 hover:border-aodi-gold">Ma galerie</a>
          <Link href={`/${profile.slug}`} className="rounded-lg bg-aodi-violet-900 px-4 py-2 text-sm font-semibold text-white hover:bg-aodi-violet-800">Voir public</Link>
        </nav>

        <section id="profil" className="mt-8">
          <AdminHeader
            eyebrow="Mon profil"
            title="Modifier mon profil"
            description="Le slug reste stable pour garder la carte NFC valable."
          />
          <ProfileForm
            action={updateClientProfileAction.bind(null, profile.id, token)}
            submitLabel="Enregistrer mon profil"
            profile={toFormProfile(profile)}
          />
        </section>

        <section id="boutique" className="mt-10">
          <AdminHeader
            eyebrow="Ma boutique"
            title="Mes produits"
            description="Chaque produit cree ici est lie uniquement a ce profil."
          />
          <ProductForm action={createProductAction.bind(null, profile.id, token)} />

          <div className="mt-5 divide-y divide-aodi-violet-100 overflow-hidden rounded-lg border border-aodi-violet-100 bg-[#FBF8F1]/90 shadow-sm">
            {profile.products.length > 0 ? (
              profile.products.map((product) => (
                <article key={product.id} className="grid gap-4 px-5 py-5 sm:grid-cols-[72px_1fr_auto] sm:items-center">
                  <div className="h-16 w-16 overflow-hidden rounded-lg bg-aodi-violet-950/10">
                    {product.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                    ) : null}
                  </div>
                  <div>
                    <p className="font-semibold text-aodi-violet-900">{product.name}</p>
                    <p className="mt-1 text-sm text-aodi-violet-700/70">{formatPrice(product.price, product.currency)}</p>
                    {product.description ? <p className="mt-2 text-sm text-aodi-violet-800/75">{product.description}</p> : null}
                  </div>
                  <form action={deleteProductAction.bind(null, product.id, token)}>
                    <button type="submit" className="rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-semibold text-red-700 hover:bg-red-50">
                      Supprimer
                    </button>
                  </form>
                </article>
              ))
            ) : (
              <p className="px-5 py-8 text-sm text-aodi-violet-700/70">Aucun produit pour le moment.</p>
            )}
          </div>

          <p className="mt-4 text-xs text-aodi-violet-700/60">Lien dashboard : {dashboardUrl}</p>
        </section>

        <section id="services" className="mt-10">
          <AdminHeader eyebrow="Mes services" title="Mes services" description="Les services affiches sur votre profil public." />
          <form action={createServiceAction.bind(null, profile.id, token)} className={FORM}>
            <label className="block"><span className={LABEL}>Service</span><input name="name" required className={INPUT} /></label>
            <label className="block"><span className={LABEL}>Prix (optionnel)</span><input name="price" inputMode="numeric" className={INPUT} /></label>
            <label className="block"><span className={LABEL}>Devise</span><input name="currency" defaultValue="FCFA" className={INPUT} /></label>
            <label className="block"><span className={LABEL}>Lien (optionnel)</span><input name="ctaUrl" placeholder="https://..." className={INPUT} /></label>
            <label className="block sm:col-span-2"><span className={LABEL}>Description</span><textarea name="description" rows={3} className={INPUT} /></label>
            <div className="sm:col-span-2 sm:text-right"><button type="submit" className={SUBMIT}>Ajouter le service</button></div>
          </form>
          <div className={LIST}>
            {profile.services.length > 0 ? profile.services.map((service) => (
              <article key={service.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold">{service.name}</p>
                  {service.price !== null ? <p className="mt-1 text-sm text-aodi-violet-700/70">{formatPrice(service.price, service.currency ?? "FCFA")}</p> : null}
                  {service.description ? <p className="mt-1 text-sm text-aodi-violet-800/75">{service.description}</p> : null}
                </div>
                <DeleteButton action={deleteServiceAction.bind(null, service.id, token)} />
              </article>
            )) : <p className="px-5 py-8 text-sm text-aodi-violet-700/70">Aucun service pour le moment.</p>}
          </div>
        </section>

        <section id="liens" className="mt-10">
          <AdminHeader eyebrow="Mes liens" title="Mes liens" description="Boutons de liens personnalises (site, catalogue, reservation...)." />
          <form action={createLinkAction.bind(null, profile.id, token)} className={FORM}>
            <label className="block"><span className={LABEL}>Titre</span><input name="label" required className={INPUT} /></label>
            <label className="block"><span className={LABEL}>Lien</span><input name="url" required placeholder="https://..." className={INPUT} /></label>
            <div className="sm:col-span-2 sm:text-right"><button type="submit" className={SUBMIT}>Ajouter le lien</button></div>
          </form>
          <div className={LIST}>
            {profile.customLinks.length > 0 ? profile.customLinks.map((link) => (
              <article key={link.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0"><p className="font-semibold">{link.label}</p><p className="mt-1 truncate text-sm text-aodi-violet-700/70">{link.url}</p></div>
                <DeleteButton action={deleteLinkAction.bind(null, link.id, token)} />
              </article>
            )) : <p className="px-5 py-8 text-sm text-aodi-violet-700/70">Aucun lien pour le moment.</p>}
          </div>
        </section>

        <section id="galerie" className="mt-10">
          <AdminHeader eyebrow="Ma galerie" title="Mes photos" description="Les photos affichees dans la galerie de votre profil." />
          <form action={createGalleryItemAction.bind(null, profile.id, token)} className={FORM}>
            <label className="block"><span className={LABEL}>Photo</span><input name="image" type="file" required accept="image/jpeg,image/png,image/webp,image/gif" className={INPUT} /></label>
            <label className="block"><span className={LABEL}>Titre (optionnel)</span><input name="title" className={INPUT} /></label>
            <div className="sm:col-span-2 sm:text-right"><button type="submit" className={SUBMIT}>Ajouter la photo</button></div>
          </form>
          <div className={LIST}>
            {profile.galleryItems.length > 0 ? profile.galleryItems.map((item) => (
              <article key={item.id} className="grid grid-cols-[72px_1fr_auto] items-center gap-4 px-5 py-4">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={item.imageUrl} alt={item.title ?? "Photo"} className="h-16 w-16 rounded-lg object-cover" />
                <p className="font-semibold">{item.title ?? "Sans titre"}</p>
                <DeleteButton action={deleteGalleryItemAction.bind(null, item.id, token)} />
              </article>
            )) : <p className="px-5 py-8 text-sm text-aodi-violet-700/70">Aucune photo pour le moment.</p>}
          </div>
        </section>

      </div>
    </main>
  );
}

