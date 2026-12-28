import { requireAdminAccess } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { submitVideoSource } from "@/lib/video-source-admin";
import { NextResponse, type NextRequest } from "next/server";

type RouteContext = { params: Promise<{ id: string }> };

// Source des videos (YouTube auto/manuel, TikTok manuel) : le formulaire poste ici, la page affiche le statut.
export async function POST(request: NextRequest, context: RouteContext) {
  await requireAdminAccess();
  const { id } = await context.params;

  const back = (status: string, line?: number) =>
    new Response(null, { status: 303, headers: { Location: `/admin/profiles/${id}/videos?video=${status}${line ? `&line=${line}` : ""}` } });

  try {
    const profile = await prisma.profile.findUnique({ where: { id }, select: { id: true, slug: true } });
    if (!profile) return NextResponse.redirect(new URL("/admin/profiles", request.url), { status: 303 });
    const result = await submitVideoSource(profile, await request.formData());
    return back(result.status, result.line);
  } catch (error) {
    console.error("[videos] formulaire de source illisible", { profileId: id, error });
    return back("error");
  }
}
