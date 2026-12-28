import { parseYouTubeVideoId } from "@/lib/youtube";
import type { PublicYouTubeVideo } from "@/types/profile";
import { unstable_cache } from "next/cache";

/**
 * Sources du module VIDEOS : YouTube (chaine automatique ou selection manuelle) et TikTok (selection manuelle).
 *
 * TikTok : seules les integrations officielles sont utilisees. L'import automatique des videos d'un compte
 * exige une application TikTok approuvee et l'autorisation OAuth du proprietaire du compte (Display API) :
 * il n'existe pas d'API publique "dernieres videos d'un compte". La solution fonctionnelle est donc manuelle
 * (liens de videos). L'oEmbed officiel sert a verifier un compte ; pour une video il ne fournit ni titre ni
 * vignette, d'ou le titre et la couverture facultatifs saisis par l'administrateur.
 *
 * Tout est stocke dans `ProfileSection.config` de la section VIDEOS (aucune migration) ; les cles YouTube
 * existantes (`youtubeChannelUrl`...) ne sont jamais modifiees ici.
 */

import { MANUAL_VIDEO_LIMIT } from "@/lib/video-source-status";
export { MANUAL_VIDEO_LIMIT };
const FETCH_TIMEOUT_MS = 4000;

export type VideoPlatform = "youtube" | "tiktok";
export type VideoSourceKind = "youtube" | "tiktok";
export type VideoMode = "auto" | "manual";

export type ManualVideoEntry = {
  platform: VideoPlatform;
  id: string;
  url: string;
  title: string | null;
  cover: string | null;
};

export type VideoSourceConfig = {
  videoSource: VideoSourceKind;
  videoMode: VideoMode;
  tiktokAccountUrl: string | null;
  tiktokAccountTitle: string | null;
  manualVideos: ManualVideoEntry[];
};

export const EMPTY_VIDEO_SOURCE_CONFIG: VideoSourceConfig = {
  videoSource: "youtube",
  videoMode: "auto",
  tiktokAccountUrl: null,
  tiktokAccountTitle: null,
  manualVideos: [],
};

// ---------------------------------------------------------------------------------------------------------
// Lecture / ecriture de la configuration
// ---------------------------------------------------------------------------------------------------------

function text(value: unknown, max = 300): string | null {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;
}

function safeHttpUrl(value: unknown): string | null {
  const raw = text(value, 600);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function readVideoSourceConfig(config: unknown): VideoSourceConfig {
  if (!config || typeof config !== "object" || Array.isArray(config)) return EMPTY_VIDEO_SOURCE_CONFIG;
  const source = config as Record<string, unknown>;
  const videoSource: VideoSourceKind = source.videoSource === "tiktok" ? "tiktok" : "youtube";
  // TikTok n'a pas d'import automatique : la selection manuelle est toujours le mode effectif.
  const videoMode: VideoMode = videoSource === "tiktok" || source.videoMode === "manual" ? "manual" : "auto";

  const manualVideos: ManualVideoEntry[] = [];
  if (Array.isArray(source.manualVideos)) {
    for (const raw of source.manualVideos) {
      if (!raw || typeof raw !== "object") continue;
      const item = raw as Record<string, unknown>;
      const platform = item.platform === "tiktok" ? "tiktok" : item.platform === "youtube" ? "youtube" : null;
      const id = text(item.id, 40);
      const url = safeHttpUrl(item.url);
      if (!platform || !id || !url) continue;
      manualVideos.push({ platform, id, url, title: text(item.title, 140), cover: safeHttpUrl(item.cover) });
      if (manualVideos.length >= MANUAL_VIDEO_LIMIT) break;
    }
  }

  return {
    videoSource,
    videoMode,
    tiktokAccountUrl: safeHttpUrl(source.tiktokAccountUrl),
    tiktokAccountTitle: text(source.tiktokAccountTitle, 140),
    manualVideos,
  };
}

// ---------------------------------------------------------------------------------------------------------
// Analyse des liens
// ---------------------------------------------------------------------------------------------------------

const TIKTOK_HOSTS = new Set(["tiktok.com", "www.tiktok.com", "m.tiktok.com"]);
const TIKTOK_SHORT_HOSTS = new Set(["vm.tiktok.com", "vt.tiktok.com"]);
const TIKTOK_VIDEO_PATH = /^\/@([A-Za-z0-9._-]{1,40})\/(video|photo)\/(\d{8,25})\/?$/;
const TIKTOK_HANDLE = /^[A-Za-z0-9._]{2,24}$/;

function toUrl(rawValue: string): URL | null {
  let value = rawValue.trim();
  if (!value) return null;
  if (!/^https?:\/\//i.test(value)) value = `https://${value}`;
  try {
    return new URL(value);
  } catch {
    return null;
  }
}

/** Lien complet d'une video TikTok (youtube non gere ici). Les liens courts passent par `resolveTikTokShortLink`. */
export function parseTikTokVideoUrl(rawValue: string): { id: string; url: string } | null {
  const url = toUrl(rawValue);
  if (!url || !TIKTOK_HOSTS.has(url.hostname.toLowerCase())) return null;
  const match = TIKTOK_VIDEO_PATH.exec(url.pathname);
  if (!match) return null;
  return { id: match[3], url: `https://www.tiktok.com/@${match[1]}/${match[2]}/${match[3]}` };
}

export function isTikTokShortLink(rawValue: string): boolean {
  const url = toUrl(rawValue);
  if (!url) return false;
  const host = url.hostname.toLowerCase();
  return TIKTOK_SHORT_HOSTS.has(host) || (TIKTOK_HOSTS.has(host) && /^\/t\/[A-Za-z0-9]+\/?$/.test(url.pathname));
}

/**
 * Suit les redirections d'un lien court TikTok (vm.tiktok.com/..., tiktok.com/t/...). Seuls les hotes TikTok
 * sont suivis (pas de requete vers un domaine arbitraire), 3 sauts maximum.
 */
export async function resolveTikTokShortLink(rawValue: string): Promise<string | null> {
  let current = toUrl(rawValue);
  for (let hop = 0; hop < 3 && current; hop += 1) {
    const host = current.hostname.toLowerCase();
    if (!TIKTOK_SHORT_HOSTS.has(host) && !TIKTOK_HOSTS.has(host)) return null;
    if (parseTikTokVideoUrl(current.toString())) return current.toString();
    try {
      const response = await fetch(current.toString(), { redirect: "manual", signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), headers: { "user-agent": "Mozilla/5.0 (compatible; AODICard/1.0)" } });
      const location = response.headers.get("location");
      if (!location) return null;
      current = new URL(location, current);
    } catch {
      return null;
    }
  }
  return current && parseTikTokVideoUrl(current.toString()) ? current.toString() : null;
}

export type ParsedManualVideo = { platform: VideoPlatform; id: string; url: string } | { platform: "tiktok-short"; raw: string };

/** Reconnait un lien YouTube ou TikTok. Retourne null si le lien n'est ni l'un ni l'autre. */
export function parseManualVideoLink(rawValue: string): ParsedManualVideo | null {
  const value = rawValue.trim();
  if (!value) return null;
  const tiktok = parseTikTokVideoUrl(value);
  if (tiktok) return { platform: "tiktok", id: tiktok.id, url: tiktok.url };
  if (isTikTokShortLink(value)) return { platform: "tiktok-short", raw: value };
  const youtubeId = parseYouTubeVideoId(value);
  if (youtubeId) return { platform: "youtube", id: youtubeId, url: `https://www.youtube.com/watch?v=${youtubeId}` };
  return null;
}

export type TikTokAccountInput = { handle: string; url: string };

/** Accepte @compte, compte ou https://www.tiktok.com/@compte (avec ou sans /video...). */
export function parseTikTokAccountInput(rawValue: string): TikTokAccountInput | null {
  const value = rawValue.trim();
  if (!value) return null;
  const bare = value.replace(/^@/, "");
  if (TIKTOK_HANDLE.test(bare)) return { handle: bare, url: `https://www.tiktok.com/@${bare}` };
  const url = toUrl(value);
  if (!url || !TIKTOK_HOSTS.has(url.hostname.toLowerCase())) return null;
  const match = /^\/@([A-Za-z0-9._]{2,24})(?:\/|$)/.exec(url.pathname);
  return match ? { handle: match[1], url: `https://www.tiktok.com/@${match[1]}` } : null;
}

// ---------------------------------------------------------------------------------------------------------
// Verifications officielles (oEmbed)
// ---------------------------------------------------------------------------------------------------------

export type CheckResult<T = undefined> = { status: "ok"; data: T } | { status: "not-found" } | { status: "unavailable" };

/** oEmbed officiel TikTok d'un compte : 200 + nom si le compte existe, 400 sinon. */
export async function checkTikTokAccount(account: TikTokAccountInput): Promise<CheckResult<{ title: string | null }>> {
  try {
    const response = await fetch(`https://www.tiktok.com/oembed?url=${encodeURIComponent(account.url)}`, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), cache: "no-store" });
    if (response.status === 400 || response.status === 404) return { status: "not-found" };
    if (!response.ok) return { status: "unavailable" };
    const body = (await response.json()) as { author_name?: unknown };
    return { status: "ok", data: { title: text(body.author_name, 140) } };
  } catch {
    return { status: "unavailable" };
  }
}

/** oEmbed officiel YouTube d'une video : 404/401 si elle n'existe pas ou est privee. */
export async function checkYouTubeVideo(videoId: string): Promise<CheckResult<{ title: string | null }>> {
  try {
    const response = await fetch(youtubeOEmbedUrl(videoId), { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS), cache: "no-store" });
    if (response.status === 404 || response.status === 401 || response.status === 400) return { status: "not-found" };
    if (!response.ok) return { status: "unavailable" };
    const body = (await response.json()) as { title?: unknown };
    return { status: "ok", data: { title: text(body.title, 140) } };
  } catch {
    return { status: "unavailable" };
  }
}

function youtubeOEmbedUrl(videoId: string) {
  return `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${videoId}`)}&format=json`;
}

// ---------------------------------------------------------------------------------------------------------
// Resolution publique (cache serveur, jamais d'erreur)
// ---------------------------------------------------------------------------------------------------------

const VIDEO_META_CACHE_SECONDS = 1800;

// Les erreurs ne sont pas mises en cache par unstable_cache : une panne passagere ne fige pas un titre vide.
const cachedYouTubeMeta = unstable_cache(
  async (videoId: string) => {
    const response = await fetch(youtubeOEmbedUrl(videoId), { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`oembed ${response.status}`);
    const body = (await response.json()) as { title?: unknown };
    return { title: text(body.title, 140) };
  },
  ["video-sources-youtube-oembed"],
  { revalidate: VIDEO_META_CACHE_SECONDS },
);

const cachedYouTubeDates = unstable_cache(
  async (videoIdsKey: string) => {
    const key = process.env.YOUTUBE_API_KEY?.trim();
    if (!key) throw new Error("no key");
    const response = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet&id=${encodeURIComponent(videoIdsKey)}&key=${encodeURIComponent(key)}`, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
    if (!response.ok) throw new Error(`api ${response.status}`);
    const body = (await response.json()) as { items?: { id?: string; snippet?: { publishedAt?: string } }[] };
    const dates: Record<string, string> = {};
    for (const item of body.items ?? []) if (item.id && item.snippet?.publishedAt) dates[item.id] = item.snippet.publishedAt;
    return dates;
  },
  ["video-sources-youtube-dates"],
  { revalidate: VIDEO_META_CACHE_SECONDS },
);

/** Videos choisies a la main -> cartes publiques. Aucune exception : un echec reseau laisse titre/date vides. */
export async function resolveManualVideos(entries: ManualVideoEntry[]): Promise<PublicYouTubeVideo[]> {
  const limited = entries.slice(0, MANUAL_VIDEO_LIMIT);
  const youtubeIds = limited.filter((entry) => entry.platform === "youtube").map((entry) => entry.id);

  let dates: Record<string, string> = {};
  if (youtubeIds.length > 0 && process.env.YOUTUBE_API_KEY?.trim()) {
    try {
      dates = await cachedYouTubeDates([...youtubeIds].sort().join(","));
    } catch {
      dates = {};
    }
  }

  return Promise.all(
    limited.map(async (entry): Promise<PublicYouTubeVideo> => {
      if (entry.platform === "tiktok") {
        return { videoId: entry.id, title: entry.title ?? "", thumbnail: entry.cover ?? "", publishedAt: "", url: entry.url, platform: "tiktok" };
      }
      let title = entry.title;
      if (!title) {
        try {
          title = (await cachedYouTubeMeta(entry.id)).title;
        } catch {
          title = null;
        }
      }
      return { videoId: entry.id, title: title ?? "", thumbnail: entry.cover ?? `https://i.ytimg.com/vi/${entry.id}/hqdefault.jpg`, publishedAt: dates[entry.id] ?? "", url: entry.url, platform: "youtube" };
    }),
  );
}
