import { AdminHeader } from "@/components/admin/AdminHeader";
import { ProfileForm, type AdminProfileFormData } from "@/components/admin/ProfileForm";
import { ProductForm } from "@/components/dashboard/ProductForm";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createProductAction, deleteProductAction, updateClientProfileAction } from "./actions";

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
      </div>
    </main>
  );
}

