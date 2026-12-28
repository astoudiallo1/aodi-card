"use client";

import { useProfileImage, type AdminProfileFormData } from "@/components/admin/ProfileForm";
import { IMAGE_HELP_TEXT } from "@/lib/browser-image";
import type { ProfileSectionType, ProfileType, PublicProfile, PublicProfileSection } from "@/types/profile";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { FiBriefcase, FiCamera, FiCompass, FiFileText, FiLink, FiPhone, FiShare2, FiUser } from "react-icons/fi";

const PROFILE_TYPES = [
  { value: "GENERAL", label: "General" },
  { value: "CORPORATE", label: "Corporate" },
  { value: "ARCHITECTURE", label: "Architecture" },
  { value: "COMMERCE", label: "Commerce" },
  { value: "MUSIC", label: "Musique" },
  { value: "ACTOR_CREATOR", label: "Artiste / Createur" },
  { value: "TECH", label: "Tech" },
  { value: "CRAFT", label: "Artisan / Metier" },
];
const POSITIONS = [
  { value: "center", label: "Centre" },
  { value: "top", label: "Haut" },
  { value: "bottom", label: "Bas" },
  { value: "left", label: "Gauche" },
  { value: "right", label: "Droite" },
];

const TEXT_KEYS = [
  "firstName", "lastName", "displayName", "profileType", "tagline", "tags", "appointmentUrl", "finalCtaLabel", "finalCtaUrl",
  "heroImagePosition", "coverImagePosition", "jobTitle", "company", "bio", "phone", "whatsapp", "email", "instagram", "snapchat",
  "tiktok", "facebook", "linkedin", "website", "address",
] as const;
type TextKey = (typeof TEXT_KEYS)[number];
type Fields = Record<TextKey, string>;

function nullable(value: string | undefined) {
  const trimmed = (value ?? "").trim();
  return trimmed ? trimmed : null;
}

/** Complete la vraie donnee publique (ou une base vide) avec les valeurs en cours de saisie. */
function buildPreviewProfile(base: PublicProfile | null, fields: Fields, slug: string, photo: string | null, cover: string | null): PublicProfile {
  const tags = fields.tags.split(",").map((tag) => tag.trim()).filter(Boolean);
  const merged: PublicProfile = {
    products: [], services: [], projects: [], galleryItems: [], customLinks: [], sections: [], stats: [], musicTracks: [],
    youtubeVideos: [], youtubeChannel: null, videos: [], videoChannel: null, artists: [], events: [],
    ...(base ?? {}),
    firstName: fields.firstName,
    lastName: fields.lastName,
    displayName: fields.displayName || [fields.firstName, fields.lastName].filter(Boolean).join(" ") || "Nom du client",
    slug,
    jobTitle: nullable(fields.jobTitle),
    company: nullable(fields.company),
    bio: nullable(fields.bio),
    profilePhoto: photo,
    coverPhoto: cover,
    profileType: (fields.profileType || "GENERAL") as ProfileType,
    tagline: nullable(fields.tagline),
    tags,
    appointmentUrl: nullable(fields.appointmentUrl),
    finalCtaLabel: nullable(fields.finalCtaLabel),
    finalCtaUrl: nullable(fields.finalCtaUrl),
    heroImagePosition: fields.heroImagePosition || "center",
    coverImagePosition: fields.coverImagePosition || "center",
    phone: nullable(fields.phone),
    whatsapp: nullable(fields.whatsapp),
    email: nullable(fields.email),
    instagram: nullable(fields.instagram),
    snapchat: nullable(fields.snapchat),
    tiktok: nullable(fields.tiktok),
    facebook: nullable(fields.facebook),
    linkedin: nullable(fields.linkedin),
    website: nullable(fields.website),
    address: nullable(fields.address),
  };

  // Sections de base (A propos, Reseaux, Contact) ajoutees des qu'elles ont du contenu, comme sur la page publique.
  const have = new Set(merged.sections.map((section) => section.type));
  const extra: [ProfileSectionType, boolean][] = [
    ["ABOUT", Boolean(merged.bio)],
    ["SOCIALS", Boolean(merged.instagram || merged.snapchat || merged.tiktok || merged.facebook || merged.linkedin || merged.website)],
    ["CONTACT", Boolean(merged.phone || merged.whatsapp || merged.email || merged.appointmentUrl)],
  ];
  const added: PublicProfileSection[] = extra
    .filter(([type, hasContent]) => hasContent && !have.has(type))
    .map(([type], index) => ({ id: `preview-${type}`, type, enabled: true, sortOrder: 1000 + index, title: null, config: null }));
  return { ...merged, sections: [...merged.sections, ...added] };
}

function Field({ label, name, defaultValue, type = "text", required, wide, placeholder, textarea, rows = 4, options }: {
  label: string; name: TextKey; defaultValue: string; type?: string; required?: boolean; wide?: boolean; placeholder?: string;
  textarea?: boolean; rows?: number; options?: { value: string; label: string }[];
}) {
  return (
    <label className={`ad-label-field${wide ? " wide" : ""}`}>
      <span>{label}{required ? <i className="req">*</i> : null}</span>
      {options ? (
        <select name={name} defaultValue={defaultValue}>{options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select>
      ) : textarea ? (
        <textarea name={name} defaultValue={defaultValue} rows={rows} placeholder={placeholder} required={required} />
      ) : (
        <input name={name} type={type} defaultValue={defaultValue} placeholder={placeholder} required={required} />
      )}
    </label>
  );
}

function Section({ id, icon, title, subtitle, children }: { id: string; icon: ReactNode; title: string; subtitle: string; children: ReactNode }) {
  return (
    <section id={id} className="ad-card ad-section" style={{ scrollMarginTop: 84 }}>
      <div className="ad-section-head">
        <span className="ad-metric-icon">{icon}</span>
        <div><h2>{title}</h2><p>{subtitle}</p></div>
      </div>
      <div className="ad-fields">{children}</div>
    </section>
  );
}

type Props = {
  action: (formData: FormData) => void | Promise<void>;
  submitLabel: string;
  profile?: AdminProfileFormData;
  /** Donnees publiques reelles du profil (edition) : les modules (produits, services...) restent affiches dans l'apercu. */
  previewBase?: PublicProfile | null;
  slug?: string | null;
  cancelHref?: string;
};

const EMPTY: AdminProfileFormData = {
  firstName: "", lastName: "", displayName: "", jobTitle: "", company: "", bio: "", phone: "", whatsapp: "", email: "",
  instagram: "", snapchat: "", tiktok: "", facebook: "", linkedin: "", website: "", address: "", profilePhoto: null, coverPhoto: null,
};

export function ProfileFormV3({ action, submitLabel, profile, previewBase = null, slug = null, cancelHref = "/admin/profiles" }: Props) {
  const values = profile ?? EMPTY;
  const photo = useProfileImage(values.profilePhoto);
  const cover = useProfileImage(values.coverPhoto);
  const formRef = useRef<HTMLFormElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [pending, setPending] = useState(false);

  const initialFields = useMemo<Fields>(() => {
    const source = values as unknown as Record<string, string | undefined>;
    return Object.fromEntries(TEXT_KEYS.map((key) => [key, key === "profileType" ? source[key] || "GENERAL" : source[key] ?? ""])) as Fields;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [fields, setFields] = useState<Fields>(initialFields);

  const readFields = useCallback(() => {
    const form = formRef.current;
    if (!form) return;
    const data = new FormData(form);
    setFields(Object.fromEntries(TEXT_KEYS.map((key) => [key, String(data.get(key) ?? "")])) as Fields);
  }, []);

  // Auto-remplissage du nom affiche tant que l'utilisateur ne l'a pas modifie lui-meme.
  const displayTouched = useRef(Boolean(values.displayName));
  function onInput(event: React.FormEvent<HTMLFormElement>) {
    const target = event.target as HTMLInputElement;
    const form = formRef.current;
    if (form && target.name === "displayName") displayTouched.current = Boolean(target.value);
    if (form && (target.name === "firstName" || target.name === "lastName") && !displayTouched.current) {
      const first = (form.elements.namedItem("firstName") as HTMLInputElement).value;
      const last = (form.elements.namedItem("lastName") as HTMLInputElement).value;
      (form.elements.namedItem("displayName") as HTMLInputElement).value = [first, last].filter(Boolean).join(" ");
    }
    readFields();
  }

  const photoPreview = photo.state.preview;
  const coverPreview = cover.state.preview;
  const previewProfile = useMemo(
    () => buildPreviewProfile(previewBase, fields, slug ?? "apercu", photoPreview, coverPreview),
    [previewBase, fields, slug, photoPreview, coverPreview],
  );

  const send = useCallback(() => {
    frameRef.current?.contentWindow?.postMessage({ type: "aodi-preview", profile: previewProfile }, window.location.origin);
  }, [previewProfile]);

  useEffect(() => {
    const timer = setTimeout(send, 150);
    return () => clearTimeout(timer);
  }, [send]);

  useEffect(() => {
    function onMessage(event: MessageEvent) {
      if (event.origin === window.location.origin && event.data?.type === "aodi-preview-ready") send();
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [send]);

  const anchors = [
    ["photos", "Photos"], ["identite", "Identite"], ["experience", "Experience"], ["pro", "Professionnel"], ["contact", "Contact"], ["reseaux", "Reseaux"], ["autres", "Autres"],
  ];

  return (
    <div className="ad-editor">
      <form id="profile-form-v3" ref={formRef} action={action} className="ad-editor-form" onInput={onInput} onChange={onInput} onSubmit={() => setPending(true)}>
        <nav className="ad-tabs" style={{ margin: 0 }} aria-label="Sections du formulaire">
          {anchors.map(([id, label]) => <a key={id} href={`#${id}`} className="ad-tab">{label}</a>)}
        </nav>

        <section id="photos" className="ad-card ad-section" style={{ scrollMarginTop: 84 }}>
          <div className="ad-section-head">
            <span className="ad-metric-icon"><FiCamera size={19} /></span>
            <div><h2>Photos & couverture</h2><p>Personnalisez l&apos;apparence du profil public.</p></div>
          </div>
          <div className="ad-media">
            <div className="ad-media-slot">
              <b>Photo de profil</b>
              <div className="ad-drop round">
                {photoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photoPreview} alt="Apercu de la photo de profil" />
                ) : <span><FiUser size={26} aria-hidden="true" />Portrait du client</span>}
              </div>
              <input ref={photo.inputRef} name="profilePhoto" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => void photo.onChange(event)} />
              <input type="hidden" name="removeProfilePhoto" value={photo.state.removed ? "true" : "false"} />
              <div className="ad-media-actions">
                <button type="button" className="ad-btn sm" onClick={photo.replace}>{photoPreview ? "Remplacer" : "Ajouter une photo"}</button>
                {photoPreview ? <button type="button" className="ad-btn sm danger" data-remove="profilePhoto" onClick={() => photo.remove("Supprimer la photo de profil ? La couverture et les autres informations sont conservees.")}>Supprimer</button> : null}
              </div>
              {photo.state.status ? <p className={`ad-status${photo.state.status.tone === "error" ? " error" : ""}`} aria-live="polite">{photo.state.status.text}</p> : null}
            </div>
            <div className="ad-media-slot">
              <b>Photo de couverture</b>
              <div className="ad-drop cover">
                {coverPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={coverPreview} alt="Apercu de la couverture" />
                ) : <span><FiFileText size={26} aria-hidden="true" />Motif Bogolan AODI automatique</span>}
              </div>
              <input ref={cover.inputRef} name="coverPhoto" type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(event) => void cover.onChange(event)} />
              <input type="hidden" name="removeCoverPhoto" value={cover.state.removed ? "true" : "false"} />
              <div className="ad-media-actions">
                <button type="button" className="ad-btn sm" onClick={cover.replace}>{coverPreview ? "Remplacer" : "Ajouter une couverture"}</button>
                {coverPreview ? <button type="button" className="ad-btn sm danger" data-remove="coverPhoto" onClick={() => cover.remove("Supprimer la photo de couverture ? La photo de profil et les autres informations sont conservees.")}>Supprimer</button> : null}
              </div>
              {cover.state.status ? <p className={`ad-status${cover.state.status.tone === "error" ? " error" : ""}`} aria-live="polite">{cover.state.status.text}</p> : null}
            </div>
          </div>
          <p className="ad-note">{IMAGE_HELP_TEXT}. Les images sont optimisees dans le navigateur puis stockees en fichiers (jamais en base64 dans PostgreSQL).</p>
        </section>

        <Section id="identite" icon={<FiUser size={19} />} title="Informations personnelles" subtitle="Identite affichee sur la carte.">
          <Field label="Prenom" name="firstName" defaultValue={initialFields.firstName} required placeholder="Mariam" />
          <Field label="Nom" name="lastName" defaultValue={initialFields.lastName} required placeholder="Diarra" />
          <Field label="Nom affiche" name="displayName" defaultValue={initialFields.displayName} required wide placeholder="Mariam Diarra" />
          <div className="ad-slug">
            <b>Identifiant public (slug)</b>
            <code>{slug ? `/${slug}` : "/nom-du-client"}</code>
            {slug ? "Stable : il ne change pas quand le nom change (la carte NFC et le QR restent valides)." : "Genere a la creation depuis le nom affiche, puis conserve."}
          </div>
        </Section>

        <Section id="experience" icon={<FiCompass size={19} />} title="Experience publique" subtitle="Adaptez la presentation a l'activite du client.">
          <Field label="Type d'experience" name="profileType" defaultValue={initialFields.profileType} options={PROFILE_TYPES} />
          <Field label="Slogan court" name="tagline" defaultValue={initialFields.tagline} placeholder="Une phrase qui vous represente" />
          <Field label="Tags publics (separes par des virgules)" name="tags" defaultValue={initialFields.tags} wide placeholder="Entrepreneure, innovation, conseil" />
          <Field label="URL rendez-vous" name="appointmentUrl" defaultValue={initialFields.appointmentUrl} wide placeholder="https://..." />
          <Field label="Label CTA final" name="finalCtaLabel" defaultValue={initialFields.finalCtaLabel} placeholder="Demander un devis" />
          <Field label="URL CTA final" name="finalCtaUrl" defaultValue={initialFields.finalCtaUrl} placeholder="https://..." />
          <Field label="Position photo hero" name="heroImagePosition" defaultValue={initialFields.heroImagePosition || "center"} options={POSITIONS} />
          <Field label="Position couverture" name="coverImagePosition" defaultValue={initialFields.coverImagePosition || "center"} options={POSITIONS} />
        </Section>

        <Section id="pro" icon={<FiBriefcase size={19} />} title="Informations professionnelles" subtitle="Ce qui valorise le client.">
          <Field label="Profession" name="jobTitle" defaultValue={initialFields.jobTitle} placeholder="Developpeuse web" />
          <Field label="Entreprise" name="company" defaultValue={initialFields.company} placeholder="Nom de l'entreprise" />
          <Field label="Presentation" name="bio" defaultValue={initialFields.bio} textarea wide placeholder="Parcours, competences, services..." />
        </Section>

        <Section id="contact" icon={<FiPhone size={19} />} title="Contact" subtitle="Comment les visiteurs joignent le client.">
          <Field label="Telephone" name="phone" defaultValue={initialFields.phone} type="tel" placeholder="+223 ..." />
          <Field label="WhatsApp" name="whatsapp" defaultValue={initialFields.whatsapp} type="tel" placeholder="+223 ..." />
          <Field label="E-mail" name="email" defaultValue={initialFields.email} type="email" wide placeholder="contact@exemple.com" />
        </Section>

        <Section id="reseaux" icon={<FiShare2 size={19} />} title="Reseaux sociaux" subtitle="Liens ou identifiants publics.">
          <Field label="Instagram" name="instagram" defaultValue={initialFields.instagram} placeholder="@identifiant ou URL" />
          <Field label="Snapchat" name="snapchat" defaultValue={initialFields.snapchat} placeholder="@identifiant ou URL" />
          <Field label="TikTok" name="tiktok" defaultValue={initialFields.tiktok} placeholder="@identifiant ou URL" />
          <Field label="Facebook" name="facebook" defaultValue={initialFields.facebook} placeholder="URL de la page" />
          <Field label="LinkedIn" name="linkedin" defaultValue={initialFields.linkedin} wide placeholder="URL du profil" />
        </Section>

        <Section id="autres" icon={<FiLink size={19} />} title="Autres informations" subtitle="Site web et adresse.">
          <Field label="Site web" name="website" defaultValue={initialFields.website} wide placeholder="https://..." />
          <Field label="Adresse" name="address" defaultValue={initialFields.address} textarea rows={3} wide />
        </Section>

        <div className="ad-editor-footer">
          <a href={cancelHref} className="ad-btn">Annuler</a>
          <button type="submit" className="ad-btn primary" disabled={pending}>{pending ? "Enregistrement..." : submitLabel}</button>
        </div>
      </form>

      <aside className="ad-card ad-preview" aria-label="Apercu en direct">
        <div className="ad-preview-head">
          <div><h2>Apercu en direct</h2><p>Rendu reel du profil public</p></div>
          <span className="ad-live"><i /> En direct</span>
        </div>
        <div className="ad-phone">
          <iframe ref={frameRef} src="/admin/preview-frame" title="Apercu du profil public" onLoad={send} />
        </div>
        <p className="ad-preview-help">Apercu local : rien n&apos;est publie avant l&apos;enregistrement.</p>
      </aside>
    </div>
  );
}
