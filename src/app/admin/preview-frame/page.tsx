"use client";

import { ProfileCard } from "@/components/profile/ProfileCard";
import type { PublicProfile } from "@/types/profile";
import { useEffect, useState } from "react";

/**
 * Cadre d'apercu en direct du formulaire profil : il rend le VRAI composant public `ProfileCard`
 * (aucune copie, aucun style admin : AdminShell n'enveloppe pas cette route) avec les donnees recues
 * de la fenetre parente via postMessage (meme origine uniquement). Aucune donnee n'est lue ni ecrite en base.
 */
export default function ProfilePreviewFrame() {
  const [profile, setProfile] = useState<PublicProfile | null>(null);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin !== window.location.origin) return;
      if (event.data?.type === "aodi-preview" && event.data.profile) setProfile(event.data.profile as PublicProfile);
    }
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "aodi-preview-ready" }, window.location.origin);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  return (
    <main className="bogolan-page md:flex md:min-h-dvh md:items-center md:justify-center md:px-4 md:py-10">
      {profile ? <ProfileCard profile={profile} /> : <p style={{ padding: 24, fontFamily: "sans-serif", color: "#666" }}>Chargement de l&apos;apercu...</p>}
    </main>
  );
}
