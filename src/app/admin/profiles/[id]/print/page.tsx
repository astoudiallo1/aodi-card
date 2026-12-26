import { PrintButton } from "@/components/admin/PrintButton";
import { buildHref } from "@/lib/admin-list";
import { getProfilePublicUrl } from "@/lib/public-url";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

type PrintPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ format?: string }>;
};

const FORMATS = [
  { key: "card", label: "Carte de visite (85,6 x 54 mm)" },
  { key: "qr", label: "QR seul (50 mm)" },
  { key: "sheet", label: "Planche d'autocollants (A4, 12 QR)" },
] as const;

/** Planche d'impression : QR vectoriel (SVG) a taille reelle, sans donnee personnelle dans le QR (URL publique seulement). */
export default async function PrintQrPage({ params, searchParams }: PrintPageProps) {
  const { id } = await params;
  const raw = await searchParams;
  const format = FORMATS.find((item) => item.key === raw.format)?.key ?? "card";
  const profile = await prisma.profile.findUnique({ where: { id }, select: { displayName: true, slug: true, jobTitle: true, company: true, isActive: true } });
  if (!profile) notFound();

  const publicUrl = getProfilePublicUrl(profile.slug);
  const shortUrl = publicUrl.replace(/^https?:\/\//, "");
  const qr = `/api/qr/${profile.slug}/svg`;
  const localUrl = /localhost|127\.0\.0\.1/i.test(publicUrl);

  return (
    <div>
      <style>{`
        @page { size: A4; margin: 10mm; }
        @media print {
          .aodi-admin .ad-side, .aodi-admin .ad-header, .aodi-admin .ad-backdrop, .aodi-admin .ad-noprint { display: none !important; }
          .aodi-admin, .aodi-admin .ad-main, .aodi-admin .ad-content { margin: 0 !important; padding: 0 !important; background: #fff !important; }
          .aodi-admin .print-sheet { margin: 0 !important; box-shadow: none !important; }
        }
      `}</style>

      <div className="ad-noprint">
        <section className="ad-intro">
          <div>
            <h1>QR Code a imprimer</h1>
            <p>{profile.displayName} - {shortUrl}. Imprimez en taille reelle (echelle 100 %, sans « ajuster a la page »).</p>
          </div>
          <div className="ad-actions">
            <Link href={`/admin/profiles/${id}/card`} className="ad-btn">Retour a la carte</Link>
            <a href={`/api/qr/${profile.slug}/png`} download className="ad-btn">PNG haute resolution</a>
            <a href={qr} download={`aodi-card-${profile.slug}-qr.svg`} className="ad-btn">SVG vectoriel</a>
            <PrintButton label="Imprimer" />
          </div>
        </section>

        {localUrl ? <p className="ad-status error" style={{ marginTop: 16 }}>Attention : l&apos;adresse publique pointe vers localhost. N&apos;imprimez pas ce QR pour une carte reelle.</p> : null}
        {!profile.isActive ? <p className="ad-status error" style={{ marginTop: 16 }}>Ce profil est desactive : le QR affichera une page « profil indisponible ».</p> : null}

        <nav className="ad-tabs" aria-label="Format d'impression">
          {FORMATS.map((item) => (
            <Link key={item.key} href={buildHref(`/admin/profiles/${id}/print`, { format: item.key })} className={`ad-tab${format === item.key ? " active" : ""}`}>{item.label}</Link>
          ))}
        </nav>
      </div>

      <div className="print-sheet">
        {format === "card" ? (
          <div style={{ width: "85.6mm", height: "54mm", display: "flex", alignItems: "center", gap: "4mm", padding: "4mm", background: "#fff", border: "1px dashed #b9c4d0", borderRadius: "3mm" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={`QR ${profile.displayName}`} style={{ width: "36mm", height: "36mm" }} />
            <div style={{ width: "37mm", color: "#142139" }}>
              <p style={{ fontSize: "10pt", lineHeight: 1.15, fontWeight: 700 }}>{profile.displayName}</p>
              {profile.jobTitle || profile.company ? <p style={{ fontSize: "6.5pt", marginTop: "1mm" }}>{[profile.jobTitle, profile.company].filter(Boolean).join(" - ")}</p> : null}
              <p style={{ fontSize: "6pt", marginTop: "2mm", fontWeight: 600, wordBreak: "break-all" }}>{shortUrl}</p>
              <p style={{ fontSize: "5.5pt", letterSpacing: "0.2em", marginTop: "2mm", fontWeight: 700, color: "#008c80" }}>AODI CARD</p>
            </div>
          </div>
        ) : null}

        {format === "qr" ? (
          <div style={{ width: "62mm", padding: "6mm", textAlign: "center", background: "#fff", border: "1px dashed #b9c4d0", borderRadius: "3mm" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={qr} alt={`QR ${profile.displayName}`} style={{ width: "50mm", height: "50mm" }} />
            <p style={{ fontSize: "8pt", fontWeight: 700, marginTop: "2mm", color: "#142139" }}>Scannez-moi</p>
          </div>
        ) : null}

        {format === "sheet" ? (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 60mm)", gap: "4mm", width: "fit-content" }}>
            {Array.from({ length: 12 }, (_, index) => (
              <div key={index} style={{ width: "60mm", height: "60mm", padding: "3mm", textAlign: "center", background: "#fff", border: "1px dashed #b9c4d0", borderRadius: "3mm" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt="" style={{ width: "48mm", height: "48mm" }} />
                <p style={{ fontSize: "7pt", fontWeight: 700, color: "#142139" }}>{profile.displayName}</p>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      <p className="ad-print-note ad-noprint">Les pointilles sont un guide de decoupe a l&apos;ecran. Le QR encode uniquement l&apos;URL publique stable du profil.</p>
    </div>
  );
}
