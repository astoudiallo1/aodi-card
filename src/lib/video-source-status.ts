// Fichier neutre (aucune dependance serveur) : utilisable par le composant client et par la couche admin.
export const MANUAL_VIDEO_LIMIT = 6;

export type VideoSourceStatus =
  | "saved"
  | "saved-unverified"
  | "saved-empty"
  | "invalid-link"
  | "video-not-found"
  | "invalid-account"
  | "account-not-found"
  | "duplicate"
  | "error";

const STATUSES = new Set<VideoSourceStatus>(["saved", "saved-unverified", "saved-empty", "invalid-link", "video-not-found", "invalid-account", "account-not-found", "duplicate", "error"]);

export function isVideoSourceStatus(value: unknown): value is VideoSourceStatus {
  return typeof value === "string" && STATUSES.has(value as VideoSourceStatus);
}

export type VideoSourceResult = { status: VideoSourceStatus; line?: number };

export const videoSourceMessages: Record<VideoSourceStatus, { tone: "success" | "warning" | "error"; text: (line?: number) => string }> = {
  saved: { tone: "success", text: () => "Source des videos enregistree. Le profil public est mis a jour." },
  "saved-unverified": { tone: "warning", text: () => "Enregistre. L'existence des videos TikTok ne peut pas etre verifiee automatiquement : ouvre chaque lien pour controler qu'il s'affiche bien." },
  "saved-empty": { tone: "warning", text: () => "Enregistre, mais aucune video n'est selectionnee : la section videos reste masquee sur le profil public." },
  "invalid-link": { tone: "error", text: (line) => `Le lien de la video ${line ?? ""} n'est ni un lien YouTube ni un lien TikTok valide. Exemples : https://youtu.be/... ou https://www.tiktok.com/@compte/video/123...`.replace("  ", " ") },
  "video-not-found": { tone: "error", text: (line) => `La video ${line ?? ""} est introuvable ou privee sur YouTube. Verifie le lien.`.replace("  ", " ") },
  "invalid-account": { tone: "error", text: () => "Lien du compte TikTok invalide. Utilise https://www.tiktok.com/@compte ou @compte." },
  "account-not-found": { tone: "error", text: () => "Compte TikTok introuvable. Verifie le nom du compte." },
  duplicate: { tone: "error", text: (line) => `La video ${line ?? ""} est deja dans la liste.`.replace("  ", " ") },
  error: { tone: "error", text: () => "Impossible d'enregistrer pour le moment. Reessaie dans quelques instants." },
};

