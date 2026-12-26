"use server";

import { prisma } from "@/lib/prisma";
import { saveProfilePhoto, saveUploadedImage, type MediaFolder } from "@/lib/profile-photo-storage";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

type ProfileInput = {
  firstName: string;
  lastName: string;
  displayName: string;
  jobTitle: string | null;
  company: string | null;
  bio: string | null;
  phone: string | null;
  whatsapp: string | null;
  email: string | null;
  instagram: string | null;
  snapchat: string | null;
  tiktok: string | null;
  facebook: string | null;
  linkedin: string | null;
  website: string | null;
  address: string | null;
};

function optionalString(formData: FormData, key: string): string | null {
  const value = formData.get(key);

  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function requiredString(formData: FormData, key: string, label: string): string {
  const value = optionalString(formData, key);

  if (!value) {
    throw new Error(`${label} est obligatoire.`);
  }

  return value;
}

function readProfileInput(formData: FormData): ProfileInput {
  return {
    firstName: requiredString(formData, "firstName", "Le prenom"),
    lastName: requiredString(formData, "lastName", "Le nom"),
    displayName: requiredString(formData, "displayName", "Le nom affiche"),
    jobTitle: optionalString(formData, "jobTitle"),
    company: optionalString(formData, "company"),
    bio: optionalString(formData, "bio"),
    phone: optionalString(formData, "phone"),
    whatsapp: optionalString(formData, "whatsapp"),
    email: optionalString(formData, "email"),
    instagram: optionalString(formData, "instagram"),
    snapchat: optionalString(formData, "snapchat"),
    tiktok: optionalString(formData, "tiktok"),
    facebook: optionalString(formData, "facebook"),
    linkedin: optionalString(formData, "linkedin"),
    website: optionalString(formData, "website"),
    address: optionalString(formData, "address"),
  };
}

async function readUploadedFile(formData: FormData, key: string, folder: MediaFolder): Promise<string | null> {
  const file = formData.get(key);

  if (!(file instanceof File)) {
    return null;
  }

  return folder === "profiles" ? saveProfilePhoto(file) : saveUploadedImage(file, folder);
}

async function requireProfileOwner(profileId: string, ownerToken: string) {
  const profile = await prisma.profile.findUnique({
    where: { id: profileId },
    select: { id: true, slug: true, ownerToken: true },
  });

  if (!profile || profile.ownerToken !== ownerToken) {
    throw new Error("Acces client refuse.");
  }

  return profile;
}

function dashboardPath(slug: string, ownerToken: string) {
  return `/dashboard?slug=${encodeURIComponent(slug)}&token=${encodeURIComponent(ownerToken)}`;
}

export async function updateClientProfileAction(profileId: string, ownerToken: string, formData: FormData) {
  const current = await requireProfileOwner(profileId, ownerToken);
  const input = readProfileInput(formData);
  const profilePhoto = await readUploadedFile(formData, "profilePhoto", "profiles");
  const coverPhoto = await readUploadedFile(formData, "coverPhoto", "profiles");

  const profile = await prisma.profile.update({
    where: { id: current.id },
    data: {
      ...input,
      ...(profilePhoto ? { profilePhoto } : {}),
      ...(coverPhoto ? { coverPhoto } : {}),
    },
    select: { slug: true },
  });

  revalidatePath(`/${profile.slug}`);
  revalidatePath("/dashboard");
  redirect(dashboardPath(profile.slug, ownerToken));
}

export async function createProductAction(profileId: string, ownerToken: string, formData: FormData) {
  const profile = await requireProfileOwner(profileId, ownerToken);
  const imageUrl = await readUploadedFile(formData, "image", "products");
  const rawPrice = requiredString(formData, "price", "Le prix").replace(/[^0-9]/g, "");
  const price = Number.parseInt(rawPrice, 10);

  if (!Number.isFinite(price) || price < 0) {
    throw new Error("Le prix doit etre un nombre valide.");
  }

  await prisma.product.create({
    data: {
      profileId: profile.id,
      name: requiredString(formData, "name", "Le nom du produit"),
      description: optionalString(formData, "description"),
      price,
      currency: optionalString(formData, "currency") ?? "FCFA",
      imageUrl,
      isActive: true,
    },
  });

  revalidatePath(`/${profile.slug}`);
  revalidatePath("/dashboard");
  redirect(dashboardPath(profile.slug, ownerToken) + "#boutique");
}

export async function deleteProductAction(productId: string, ownerToken: string) {
  const product = await prisma.product.findUnique({
    where: { id: productId },
    include: { profile: { select: { id: true, slug: true, ownerToken: true } } },
  });

  if (!product || product.profile.ownerToken !== ownerToken) {
    throw new Error("Acces produit refuse.");
  }

  await prisma.product.delete({ where: { id: product.id } });

  revalidatePath(`/${product.profile.slug}`);
  revalidatePath("/dashboard");
  redirect(dashboardPath(product.profile.slug, ownerToken) + "#boutique");
}

function optionalHttpUrl(formData: FormData, key: string, label: string): string | null {
  const value = optionalString(formData, key);
  if (!value) return null;
  const candidate = /^https?:\/\//i.test(value) ? value : `https://${value}`;
  try {
    const url = new URL(candidate);
    if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error();
    return candidate;
  } catch {
    throw new Error(`${label} doit etre une URL valide.`);
  }
}

function finishClientChange(slug: string, ownerToken: string, anchor: string): never {
  revalidatePath(`/${slug}`);
  revalidatePath("/dashboard");
  redirect(dashboardPath(slug, ownerToken) + anchor);
}

export async function createServiceAction(profileId: string, ownerToken: string, formData: FormData) {
  const profile = await requireProfileOwner(profileId, ownerToken);
  const rawPrice = optionalString(formData, "price")?.replace(/[^0-9]/g, "");
  await prisma.service.create({
    data: {
      profileId: profile.id,
      name: requiredString(formData, "name", "Le nom du service"),
      description: optionalString(formData, "description"),
      price: rawPrice ? Number.parseInt(rawPrice, 10) : null,
      currency: rawPrice ? optionalString(formData, "currency") ?? "FCFA" : null,
      ctaUrl: optionalHttpUrl(formData, "ctaUrl", "Le lien du service"),
      ctaLabel: optionalString(formData, "ctaLabel"),
    },
  });
  finishClientChange(profile.slug, ownerToken, "#services");
}

export async function deleteServiceAction(serviceId: string, ownerToken: string) {
  const item = await prisma.service.findUnique({ where: { id: serviceId }, include: { profile: { select: { slug: true, ownerToken: true } } } });
  if (!item || item.profile.ownerToken !== ownerToken) throw new Error("Acces service refuse.");
  await prisma.service.delete({ where: { id: item.id } });
  finishClientChange(item.profile.slug, ownerToken, "#services");
}

export async function createLinkAction(profileId: string, ownerToken: string, formData: FormData) {
  const profile = await requireProfileOwner(profileId, ownerToken);
  const url = optionalHttpUrl(formData, "url", "Le lien");
  if (!url) throw new Error("Le lien est obligatoire.");
  await prisma.customLink.create({
    data: { profileId: profile.id, label: requiredString(formData, "label", "Le titre du lien"), url },
  });
  finishClientChange(profile.slug, ownerToken, "#liens");
}

export async function deleteLinkAction(linkId: string, ownerToken: string) {
  const item = await prisma.customLink.findUnique({ where: { id: linkId }, include: { profile: { select: { slug: true, ownerToken: true } } } });
  if (!item || item.profile.ownerToken !== ownerToken) throw new Error("Acces lien refuse.");
  await prisma.customLink.delete({ where: { id: item.id } });
  finishClientChange(item.profile.slug, ownerToken, "#liens");
}

export async function createGalleryItemAction(profileId: string, ownerToken: string, formData: FormData) {
  const profile = await requireProfileOwner(profileId, ownerToken);
  const imageUrl = await readUploadedFile(formData, "image", "gallery");
  if (!imageUrl) throw new Error("Choisissez une image.");
  await prisma.galleryItem.create({
    data: { profileId: profile.id, imageUrl, title: optionalString(formData, "title") },
  });
  finishClientChange(profile.slug, ownerToken, "#galerie");
}

export async function deleteGalleryItemAction(itemId: string, ownerToken: string) {
  const item = await prisma.galleryItem.findUnique({ where: { id: itemId }, include: { profile: { select: { slug: true, ownerToken: true } } } });
  if (!item || item.profile.ownerToken !== ownerToken) throw new Error("Acces galerie refuse.");
  await prisma.galleryItem.delete({ where: { id: item.id } });
  finishClientChange(item.profile.slug, ownerToken, "#galerie");
}
