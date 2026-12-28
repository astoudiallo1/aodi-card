import { AdminHeader } from "@/components/admin/AdminHeader";
import { ProfileContentNav } from "@/components/admin/ProfileContentNav";
import { VideoSourcePanel } from "@/components/admin/VideoSourcePanel";
import { YouTubeChannelPanel } from "@/components/admin/YouTubeChannelPanel";
import { prisma } from "@/lib/prisma";
import { getProfileModuleContext } from "@/lib/profile-module-state";
import { getProfileModule, isModuleAvailable, isModuleDisabled, moduleLabel, PROFILE_TYPE_LABELS } from "@/lib/profile-modules";
import { readVideoSourceConfig, resolveManualVideos } from "@/lib/video-sources";
import { getYouTubeFeed } from "@/lib/youtube";
import { readSectionYouTubeConfig } from "@/lib/youtube-admin";
import { ProfileSectionType } from "@prisma/client";
import Link from "next/link";
import { notFound } from "next/navigation";

type PageProps = {
  params: Promise<{ id: string }>;
  searchParams?: Promise<{ youtube?: string; video?: string; line?: string }>;
};

const VIDEOS_MODULE = getProfileModule("videos");

// Vocabulaire admin par experience : le module, le moteur et le panneau restent les memes pour tous.
const VIDEO_HINTS: Record<string, string> = {
  CRAFT: "Realisations, fabrication, savoir-faire.",
  ARCHITECTURE: "Visites de projets, chantiers, realisations.",
  TECH: "Demonstrations, tutoriels, produits.",
  CORPORATE: "Interviews, presentations, conferences.",
  ACTOR_CREATOR: "Sketches, creations, contenus.",
  MUSIC: "Videos hors clips musicaux (interviews, coulisses...). Les clips restent dans Musique.",
};

/**
 * Module VIDEOS : chaine YouTube generique d'un profil, independante de MUSIC.
 * Meme panneau, meme moteur, meme cache que la section Musique de Youski.
 */
export default async function AdminProfileVideosPage({ params, searchParams }: PageProps) {
  const { id } = await params;
  const query = searchParams ? await searchParams : {};
  const profile = await prisma.profile.findUnique({ where: { id }, select: { id: true, displayName: true, slug: true, profileType: true } });
  if (!profile) notFound();

  const context = await getProfileModuleContext(profile.id);
  const label = moduleLabel(VIDEOS_MODULE, profile.profileType);
  const available = isModuleAvailable(VIDEOS_MODULE, context);
  const config = available ? await readSectionYouTubeConfig(profile.id, ProfileSectionType.VIDEOS) : null;
  const section = available ? await prisma.profileSection.findUnique({ where: { profileId_type: { profileId: profile.id, type: ProfileSectionType.VIDEOS } }, select: { config: true } }) : null;
  const source = readVideoSourceConfig(section?.config ?? null);
  const manualMode = source.videoMode === "manual";
  const feed = !manualMode && config?.youtubeChannelUrl ? await getYouTubeFeed(config) : null;
  const manualPreview = manualMode ? await resolveManualVideos(source.manualVideos) : [];
  const line = Number(query.line);
  const sectionDisabled = isModuleDisabled(VIDEOS_MODULE, context.sections);
  const hint = VIDEO_HINTS[profile.profileType] ?? "Videos professionnelles du profil.";

  return (
    <div>
      <AdminHeader eyebrow={label} title={profile.displayName} description={`Videos YouTube ou TikTok affichees dans la section videos de /${profile.slug}. ${hint}`} />
      <ProfileContentNav profileId={profile.id} active="videos" />

      {!available || !config ? (
        <p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          Le module Videos n&apos;est pas encore disponible sur cette base de donnees (migration &quot;videos_artists_modules&quot; a appliquer).
        </p>
      ) : (
        <>
          <VideoSourcePanel action={`/admin/profiles/${profile.id}/videos/source`} config={source} status={query.video} line={Number.isInteger(line) && line > 0 ? line : null} />

          {manualMode ? (
            <section className="mt-6 rounded-lg border border-aodi-violet-100 bg-[#FBF8F1]/90 p-5 shadow-sm">
              <h2 className="font-display text-2xl font-semibold text-aodi-violet-900">Apercu : videos affichees sur le profil</h2>
              {manualPreview.length === 0 ? (
                <p className="mt-2 text-sm text-aodi-violet-700/70">Aucune video selectionnee : la section reste masquee sur le profil public.</p>
              ) : (
                <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {manualPreview.map((video) => (
                    <li key={`${video.platform}-${video.videoId}`} className="flex items-center gap-3 rounded-lg bg-white p-2 shadow-sm">
                      {video.thumbnail ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={video.thumbnail} alt="" className="h-12 w-20 shrink-0 rounded object-cover" />
                      ) : (
                        <span aria-hidden className="flex h-12 w-20 shrink-0 items-center justify-center rounded bg-aodi-violet-950 text-[0.6rem] font-bold uppercase tracking-wide text-white">TikTok</span>
                      )}
                      <span className="min-w-0 text-xs">
                        <a href={video.url} target="_blank" rel="noopener noreferrer" className="line-clamp-2 font-semibold text-aodi-violet-900 hover:text-aodi-gold-dark">{video.title || "Sans titre"}</a>
                        <span className="mt-0.5 block text-aodi-violet-700/60">{video.platform === "tiktok" ? "TikTok" : "YouTube"} - ouvrir pour tester</span>
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}

          {source.videoSource === "youtube" ? <YouTubeChannelPanel
            showSync={!manualMode}
            action={`/admin/profiles/${profile.id}/videos/youtube`}
            config={config}
            feed={feed}
            status={query.youtube}
            title="Chaine YouTube du profil"
            description={manualMode ? "Facultatif en selection manuelle : le lien de la chaine alimente le bouton \"Voir la chaine\" sous les videos." : `Colle le lien de la chaine (URL ou @handle) : ses dernieres videos publiques s'affichent automatiquement dans la section "${label}" du profil public, pour l'experience ${PROFILE_TYPE_LABELS[profile.profileType]}.`}
            messageOverrides={{ cleared: "Chaine YouTube retiree. La section videos disparait du profil public." }}
            unavailableHint="La section videos reste masquee tant qu'aucune video n'est recuperee."
          /> : null}

          {config.youtubeChannelUrl && sectionDisabled ? (
            <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              La section Videos est desactivee dans <Link href={`/admin/profiles/${profile.id}/config`} className="font-semibold underline">Configuration</Link> : la chaine est enregistree mais n&apos;apparait pas sur le profil public.
            </p>
          ) : null}
        </>
      )}
    </div>
  );
}
