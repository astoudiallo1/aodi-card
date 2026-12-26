import { AdminHeader } from "@/components/admin/AdminHeader";
import { PrintButton } from "@/components/admin/PrintButton";
import { getProfilePublicUrl } from "@/lib/public-url";
import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

type PrintPageProps = {
  params: Promise<{ id: string }>;
};

/** Planche d'impression : QR a la taille d'une carte de visite (85,6 x 54 mm) et QR seul, en SVG vectoriel. */
export default async function PrintQrPage({ params }: PrintPageProps) {
  const { id } = await params;
  const profile = await prisma.profile.findUnique({ where: { id }, select: { displayName: true, slug: true, jobTitle: true, company: true } });
  if (!profile) notFound();

  const publicUrl = getProfilePublicUrl(profile.slug);
  const qr = `/api/qr/${profile.slug}/svg`;
  const shortUrl = publicUrl.replace(/^https?:\/\//, "");

  return (
    <div>
      <style>{`
        @page { size: A4; margin: 12mm; }
        @media print {
          body * { visibility: hidden; }
          #print-sheet, #print-sheet * { visibility: visible; }
          #print-sheet { position: absolute; left: 0; top: 0; }
        }
      `}</style>
      <div className="print:hidden">
        <AdminHeader
          eyebrow="Impression"
          title="QR Code a imprimer"
          description="Imprimez cette page en taille reelle (100 %, sans marges ajustees). Le QR est vectoriel : il reste net sur la carte."
          action={{ href: `/admin/profiles/${id}/card`, label: "Retour carte" }}
        />
        <div className="mt-6 flex flex-wrap gap-3">
          <PrintButton label="Imprimer la planche" />
          <a href={`/api/qr/${profile.slug}/png`} download className="rounded-lg border border-aodi-violet-200 bg-white px-5 py-3 text-sm font-semibold text-aodi-violet-900 hover:border-aodi-gold">PNG haute resolution</a>
          <a href={qr} download={`aodi-card-${profile.slug}-qr.svg`} className="rounded-lg border border-aodi-violet-200 bg-white px-5 py-3 text-sm font-semibold text-aodi-violet-900 hover:border-aodi-gold">SVG vectoriel</a>
        </div>
      </div>

      <div id="print-sheet" className="mt-8 flex flex-wrap gap-8 print:mt-0">
        <div style={{ width: "85.6mm", height: "54mm" }} className="flex items-center gap-[4mm] rounded-[3mm] border border-dashed border-aodi-violet-300 bg-white p-[4mm]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt={`QR ${profile.displayName}`} style={{ width: "36mm", height: "36mm" }} />
          <div style={{ width: "36mm" }} className="text-aodi-violet-950">
            <p style={{ fontSize: "10pt", lineHeight: 1.15 }} className="font-display font-bold">{profile.displayName}</p>
            {profile.jobTitle || profile.company ? <p style={{ fontSize: "6.5pt" }} className="mt-[1mm]">{[profile.jobTitle, profile.company].filter(Boolean).join(" - ")}</p> : null}
            <p style={{ fontSize: "6pt" }} className="mt-[2mm] break-all font-semibold">{shortUrl}</p>
            <p style={{ fontSize: "5.5pt", letterSpacing: "0.2em" }} className="mt-[2mm] font-bold uppercase text-aodi-gold-dark">AODI Card</p>
          </div>
        </div>

        <div style={{ width: "50mm" }} className="rounded-[3mm] border border-dashed border-aodi-violet-300 bg-white p-[3mm] text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt={`QR ${profile.displayName}`} style={{ width: "44mm", height: "44mm" }} />
          <p style={{ fontSize: "7pt" }} className="mt-[1mm] font-bold text-aodi-violet-950">Scannez-moi</p>
        </div>
      </div>
    </div>
  );
}
