import { prisma } from "@/lib/prisma";
import { MANUAL_VIDEO_LIMIT } from "@/lib/video-source-status";
import {
  checkTikTokAccount,
  checkYouTubeVideo,
  parseManualVideoLink,
  parseTikTokAccountInput,
  resolveTikTokShortLink,
  parseTikTokVideoUrl,
  type ManualVideoEntry,
  type VideoMode,
  type VideoSourceKind,
} from "@/lib/video-sources";
import { Prisma, ProfileSectionType } from "@prisma/client";
import { revalidatePath } from "next/cache";
import type { VideoSourceResult } from "@/lib/video-source-status";

/** Enregistrement du formulaire "Source des videos" : source, mode, compte TikTok et jusqu'a 6 videos choisies. */

function field(formData: FormData, key: string, max = 600): string | null {
  const value = formData.get(key);
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, max);
  return trimmed || null;
}

function httpUrlOrNull(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

type ProfileRef = { id: string; slug: string };

function revalidateVideos(profile: ProfileRef) {
  revalidatePath(`/admin/profiles/${profile.id}`);
  revalidatePath(`/admin/profiles/${profile.id}/videos`);
  revalidatePath(`/admin/profiles/${profile.id}/config`);
  revalidatePath(`/${profile.slug}`);
}

export async function submitVideoSource(profile: ProfileRef, formData: FormData): Promise<VideoSourceResult> {
  try {
    const videoSource: VideoSourceKind = field(formData, "videoSource") === "tiktok" ? "tiktok" : "youtube";
    const videoMode: VideoMode = videoSource === "tiktok" || field(formData, "videoMode") === "manual" ? "manual" : "auto";

    // Compte TikTok (facultatif) : valide via l'oEmbed officiel quand TikTok repond.
    let tiktokAccountUrl: string | null = null;
    let tiktokAccountTitle: string | null = null;
    const accountRaw = field(formData, "tiktokAccountUrl");
    if (accountRaw) {
      const account = parseTikTokAccountInput(accountRaw);
      if (!account) return { status: "invalid-account" };
      const check = await checkTikTokAccount(account);
      if (check.status === "not-found") return { status: "account-not-found" };
      tiktokAccountUrl = account.url;
      tiktokAccountTitle = check.status === "ok" ? check.data.title : null;
    }

    // Videos choisies a la main : on ne les analyse que si le mode manuel est actif, mais on les conserve sinon.
    const manualVideos: ManualVideoEntry[] = [];
    const seen = new Set<string>();
    let tiktokUnverified = false;
    for (let index = 1; index <= MANUAL_VIDEO_LIMIT; index += 1) {
      const raw = field(formData, `videoUrl${index}`);
      if (!raw) continue;

      const detected = parseManualVideoLink(raw);
      let parsed: { platform: "youtube" | "tiktok"; id: string; url: string } | null = null;
      if (detected?.platform === "tiktok-short") {
        const resolved = await resolveTikTokShortLink(detected.raw);
        const full = resolved ? parseTikTokVideoUrl(resolved) : null;
        parsed = full ? { platform: "tiktok", id: full.id, url: full.url } : null;
      } else if (detected) {
        parsed = detected;
      }
      if (!parsed) return { status: "invalid-link", line: index };

      const key = `${parsed.platform}:${parsed.id}`;
      if (seen.has(key)) return { status: "duplicate", line: index };
      seen.add(key);

      let title = field(formData, `videoTitle${index}`, 140);
      if (parsed.platform === "youtube") {
        const check = await checkYouTubeVideo(parsed.id);
        if (check.status === "not-found") return { status: "video-not-found", line: index };
        // Titre officiel enregistre seulement si l'admin n'en a pas saisi : il reste modifiable a tout moment.
        if (!title && check.status === "ok") title = check.data.title;
      } else {
        tiktokUnverified = true;
      }
      manualVideos.push({ platform: parsed.platform, id: parsed.id, url: parsed.url, title, cover: httpUrlOrNull(field(formData, `videoCover${index}`)) });
    }

    const existing = await prisma.profileSection.findUnique({ where: { profileId_type: { profileId: profile.id, type: ProfileSectionType.VIDEOS } }, select: { config: true } });
    const previous = existing?.config && typeof existing.config === "object" && !Array.isArray(existing.config) ? existing.config : {};
    // Seules les cles de la source des videos sont remplacees : la chaine YouTube enregistree est conservee.
    const nextConfig = {
      ...previous,
      videoSource,
      videoMode,
      tiktokAccountUrl,
      tiktokAccountTitle,
      manualVideos: manualVideos.map((entry) => ({ platform: entry.platform, id: entry.id, url: entry.url, title: entry.title, cover: entry.cover })),
    } satisfies Prisma.InputJsonObject;

    await prisma.profileSection.upsert({
      where: { profileId_type: { profileId: profile.id, type: ProfileSectionType.VIDEOS } },
      create: { profileId: profile.id, type: ProfileSectionType.VIDEOS, enabled: true, sortOrder: 75, title: null, config: nextConfig },
      update: { config: nextConfig },
    });
    revalidateVideos(profile);

    if (videoMode === "manual" && manualVideos.length === 0) return { status: "saved-empty" };
    if (videoMode === "manual" && tiktokUnverified) return { status: "saved-unverified" };
    return { status: "saved" };
  } catch (error) {
    console.error("[videos] enregistrement de la source impossible", { profileId: profile.id, error });
    return { status: "error" };
  }
}
