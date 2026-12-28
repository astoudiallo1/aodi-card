"use client";

import { isVideoSourceStatus, MANUAL_VIDEO_LIMIT, videoSourceMessages } from "@/lib/video-source-status";
import type { VideoMode, VideoSourceConfig, VideoSourceKind } from "@/lib/video-sources";
import { useState } from "react";

/**
 * Choix de la source du module Videos : YouTube (chaine automatique ou selection manuelle) ou TikTok
 * (selection manuelle : l'import automatique TikTok exige une application approuvee et l'accord du proprietaire).
 * Tous les champs restent dans le formulaire meme masques : changer de source ne fait rien perdre.
 */

const TONES = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-800",
  warning: "border-amber-200 bg-amber-50 text-amber-800",
  error: "border-red-200 bg-red-50 text-red-700",
} as const;

type Props = {
  action: string;
  config: VideoSourceConfig;
  status?: string | null;
  line?: number | null;
};

export function VideoSourcePanel({ action, config, status, line }: Props) {
  const [source, setSource] = useState<VideoSourceKind>(config.videoSource);
  const [mode, setMode] = useState<VideoMode>(config.videoMode);
  const manual = source === "tiktok" || mode === "manual";
  const message = isVideoSourceStatus(status) ? videoSourceMessages[status] : null;

  const optionClass = (active: boolean) =>
    `flex cursor-pointer items-start gap-3 rounded-lg border px-4 py-3 text-sm transition ${active ? "border-aodi-gold bg-white shadow-sm ring-2 ring-aodi-gold/20" : "border-aodi-violet-100 bg-white/60 hover:border-aodi-gold"}`;

  return (
    <section className="mt-6 rounded-lg border border-aodi-violet-100 bg-[#FBF8F1]/90 p-5 shadow-sm">
      <h2 className="font-display text-2xl font-semibold text-aodi-violet-900">Source des videos</h2>
      <p className="mt-1 text-sm text-aodi-violet-700/70">Choisis d&apos;ou viennent les videos affichees sur le profil public : jusqu&apos;a {MANUAL_VIDEO_LIMIT} videos YouTube ou TikTok.</p>

      {message ? <p role="status" className={`mt-4 rounded-lg border px-4 py-3 text-sm font-semibold ${TONES[message.tone]}`}>{message.text(line ?? undefined)}</p> : null}

      <form action={action} method="post" className="mt-5 space-y-5">
        <fieldset>
          <legend className="text-xs font-semibold uppercase tracking-[0.14em] text-aodi-violet-700/60">Plateforme</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            <label className={optionClass(source === "youtube")}>
              <input type="radio" name="videoSource" value="youtube" checked={source === "youtube"} onChange={() => setSource("youtube")} className="mt-1" />
              <span><strong className="block text-aodi-violet-900">YouTube</strong><span className="text-aodi-violet-700/70">Chaine automatique ou videos choisies.</span></span>
            </label>
            <label className={optionClass(source === "tiktok")}>
              <input type="radio" name="videoSource" value="tiktok" checked={source === "tiktok"} onChange={() => setSource("tiktok")} className="mt-1" />
              <span><strong className="block text-aodi-violet-900">TikTok</strong><span className="text-aodi-violet-700/70">Videos choisies a partir de leurs liens.</span></span>
            </label>
          </div>
        </fieldset>

        <div className={source === "youtube" ? "" : "hidden"}>
          <fieldset>
            <legend className="text-xs font-semibold uppercase tracking-[0.14em] text-aodi-violet-700/60">Mode d&apos;affichage YouTube</legend>
            <div className="mt-2 grid gap-3 sm:grid-cols-2">
              <label className={optionClass(mode === "auto")}>
                <input type="radio" name="videoMode" value="auto" checked={mode === "auto"} onChange={() => setMode("auto")} className="mt-1" />
                <span><strong className="block text-aodi-violet-900">Automatique</strong><span className="text-aodi-violet-700/70">Les {MANUAL_VIDEO_LIMIT} dernieres videos de la chaine (lien de la chaine ci-dessous).</span></span>
              </label>
              <label className={optionClass(mode === "manual")}>
                <input type="radio" name="videoMode" value="manual" checked={mode === "manual"} onChange={() => setMode("manual")} className="mt-1" />
                <span><strong className="block text-aodi-violet-900">Selection manuelle</strong><span className="text-aodi-violet-700/70">Tu choisis jusqu&apos;a {MANUAL_VIDEO_LIMIT} videos avec leurs liens.</span></span>
              </label>
            </div>
          </fieldset>
        </div>

        <div className={source === "tiktok" ? "" : "hidden"}>
          <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            L&apos;import automatique des videos d&apos;un compte TikTok exige une application approuvee par TikTok et l&apos;autorisation du proprietaire du compte.
            En attendant, colle les liens des videos a afficher : ils s&apos;ouvrent sur TikTok au clic.
          </p>
          <label className="mt-4 block">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-aodi-violet-700/60">Compte TikTok (facultatif)</span>
            <input name="tiktokAccountUrl" type="text" inputMode="url" autoComplete="off" defaultValue={config.tiktokAccountUrl ?? ""} placeholder="https://www.tiktok.com/@moncompte" className="mt-1 w-full rounded-lg border border-aodi-violet-100 bg-white px-3 py-2 text-sm outline-none focus:border-aodi-gold focus:ring-2 focus:ring-aodi-gold/20" />
            <span className="mt-1 block text-xs text-aodi-violet-700/60">Affiche le bouton &quot;Voir le compte TikTok&quot; sous les videos. Le compte est verifie aupres de TikTok.</span>
            {config.tiktokAccountTitle ? <span className="mt-1 block text-xs font-semibold text-emerald-700">&#10003; Compte reconnu : {config.tiktokAccountTitle}</span> : null}
          </label>
        </div>

        <div className={manual ? "" : "hidden"}>
          <h3 className="text-sm font-bold text-aodi-violet-900">Videos choisies ({MANUAL_VIDEO_LIMIT} maximum)</h3>
          <p className="mt-1 text-xs text-aodi-violet-700/65">Colle un lien YouTube (youtube.com/watch, youtu.be, shorts) ou TikTok (tiktok.com/@compte/video/..., lien court vm.tiktok.com). Les liens vides sont ignores.</p>
          <ol className="mt-3 space-y-3">
            {Array.from({ length: MANUAL_VIDEO_LIMIT }, (_, offset) => {
              const index = offset + 1;
              const entry = config.manualVideos[offset];
              return (
                <li key={index} className="rounded-lg border border-aodi-violet-100 bg-white p-3">
                  <div className="grid gap-3 lg:grid-cols-[2fr_1.4fr]">
                    <label className="block">
                      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-aodi-violet-700/60">Video {index}{entry ? ` - ${entry.platform === "tiktok" ? "TikTok" : "YouTube"}` : ""}</span>
                      <input name={`videoUrl${index}`} type="text" inputMode="url" autoComplete="off" defaultValue={entry?.url ?? ""} placeholder="https://..." className="mt-1 w-full rounded-lg border border-aodi-violet-100 bg-white px-3 py-2 text-sm outline-none focus:border-aodi-gold focus:ring-2 focus:ring-aodi-gold/20" />
                    </label>
                    <label className="block">
                      <span className="text-xs font-semibold uppercase tracking-[0.14em] text-aodi-violet-700/60">Titre (facultatif)</span>
                      <input name={`videoTitle${index}`} type="text" maxLength={140} defaultValue={entry?.title ?? ""} placeholder="Titre affiche sous la video" className="mt-1 w-full rounded-lg border border-aodi-violet-100 bg-white px-3 py-2 text-sm outline-none focus:border-aodi-gold focus:ring-2 focus:ring-aodi-gold/20" />
                    </label>
                  </div>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-xs font-semibold text-aodi-violet-700/70">Couverture personnalisee (avance)</summary>
                    <input name={`videoCover${index}`} type="text" inputMode="url" autoComplete="off" defaultValue={entry?.cover ?? ""} placeholder="https://... (image)" className="mt-2 w-full rounded-lg border border-aodi-violet-100 bg-white px-3 py-2 text-sm outline-none focus:border-aodi-gold focus:ring-2 focus:ring-aodi-gold/20" />
                    <span className="mt-1 block text-xs text-aodi-violet-700/60">YouTube : la vignette officielle est utilisee par defaut. TikTok ne fournit pas de vignette : sans couverture, une vignette sobre est affichee.</span>
                  </details>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="rounded-lg bg-aodi-violet-900 px-6 py-3 text-sm font-semibold text-white shadow-card transition hover:bg-aodi-violet-800">Enregistrer la source</button>
        </div>
      </form>
    </section>
  );
}
