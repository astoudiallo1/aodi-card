/**
 * Lien de commande d'un produit, commun au profil public et a la page Boutique.
 *
 * Priorite : URL de commande du produit > numero WhatsApp du produit > WhatsApp du profil.
 * La disponibilite (`isAvailable`) est un etat distinct : un produit disponible sans aucun lien reste
 * "Disponible" (jamais "Indisponible"), et un produit indisponible n'a jamais de lien de commande.
 */

export type OrderableProduct = {
  name: string;
  price: number;
  currency: string;
  orderUrl: string | null;
  whatsappNumber: string | null;
  isAvailable: boolean;
};

export function formatProductPrice(value: number | null, currency = "FCFA") {
  if (value === null) return null;
  return `${new Intl.NumberFormat("fr-FR").format(value)} ${currency}`;
}

/** Indicatif pays ajoute aux numeros locaux (8 chiffres) : Mali par defaut, modifiable via NEXT_PUBLIC_DEFAULT_COUNTRY_CODE. */
const DEFAULT_COUNTRY_CODE = (process.env.NEXT_PUBLIC_DEFAULT_COUNTRY_CODE ?? "223").replace(/\D/g, "") || "223";

/** Normalise des chiffres pour wa.me : retire "00" initial, ajoute l'indicatif pays aux numeros locaux. */
function normalizeWhatsappDigits(raw: string): string | null {
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("00")) digits = digits.slice(2);
  if (digits.length === 0) return null;
  if (digits.length <= 9) digits = `${DEFAULT_COUNTRY_CODE}${digits.replace(/^0+/, "")}`;
  return digits.length >= 8 ? digits : null;
}

/** Chiffres d'un numero WhatsApp saisi tel quel ("+223 64 76 32 48", "64 76 32 48") ou sous forme de lien (wa.me/..., ?phone=...). */
export function whatsappDigits(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  const asUrl = /^https?:\/\//i.test(trimmed) ? trimmed : /^(wa\.me|api\.whatsapp\.com|web\.whatsapp\.com)\//i.test(trimmed) ? `https://${trimmed}` : null;
  if (asUrl) {
    try {
      const url = new URL(asUrl);
      const fromQuery = url.searchParams.get("phone");
      const fromPath = url.pathname.split("/").filter(Boolean).pop() ?? "";
      return normalizeWhatsappDigits(fromQuery ?? fromPath);
    } catch {
      return null;
    }
  }
  return normalizeWhatsappDigits(trimmed);
}

export function productOrderHref(product: OrderableProduct, fallbackWhatsapp: string | null | undefined): string | null {
  if (!product.isAvailable) return null;
  if (product.orderUrl) return product.orderUrl;

  const digits = whatsappDigits(product.whatsappNumber) ?? whatsappDigits(fallbackWhatsapp);
  if (!digits) return null;

  const text = `Bonjour, je souhaite commander :\n${product.name}\nPrix : ${formatProductPrice(product.price, product.currency)}`;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
