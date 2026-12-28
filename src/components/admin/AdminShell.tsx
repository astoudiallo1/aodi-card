"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { FiChevronsLeft, FiChevronsRight, FiCreditCard, FiExternalLink, FiGrid, FiMenu, FiPlusCircle, FiShoppingBag, FiUsers } from "react-icons/fi";

/** Seuls les modules reellement branches au backend figurent dans le menu. */
const GROUPS = [
  { name: "Vue d'ensemble", items: [{ label: "Tableau de bord", href: "/admin", icon: FiGrid, exact: true }] },
  {
    name: "Identite & cartes",
    items: [
      { label: "Profils", href: "/admin/profiles", icon: FiUsers },
      { label: "Nouveau profil", href: "/admin/profiles/new", icon: FiPlusCircle },
      { label: "Cartes NFC", href: "/admin/cards", icon: FiCreditCard },
    ],
  },
  { name: "Commerce", items: [{ label: "Commandes", href: "/admin/orders", icon: FiShoppingBag }] },
];

const ALL_ITEMS = GROUPS.flatMap((group) => group.items);

function isActive(pathname: string, item: { href: string; exact?: boolean }) {
  if (item.exact) return pathname === item.href;
  if (item.href === "/admin/profiles") return pathname.startsWith("/admin/profiles") && !pathname.startsWith("/admin/profiles/new");
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    try {
      setCollapsed(window.localStorage.getItem("aodi-admin-collapsed") === "1");
    } catch {}
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  function toggleCollapsed() {
    setCollapsed((value) => {
      try {
        window.localStorage.setItem("aodi-admin-collapsed", value ? "0" : "1");
      } catch {}
      return !value;
    });
  }

  // Cadre d'apercu (iframe) : rendu brut, sans coque admin ni theme, pour garder l'apparence reelle du profil public.
  if (pathname.startsWith("/admin/preview-frame")) return <>{children}</>;

  const current = ALL_ITEMS.find((item) => isActive(pathname, item));

  return (
    <div className={`aodi-admin${collapsed ? " ad-collapsed" : ""}`}>
      <aside className={`ad-side${open ? " open" : ""}`} aria-label="Navigation de l'administration">
        <div className="ad-brand">
          <span className="ad-brand-mark" aria-hidden="true"><i /><i /><i /></span>
          <div>
            <b>AODI<span> CARD</span></b>
            <small>ADMINISTRATION</small>
          </div>
        </div>

        <nav className="ad-nav">
          {GROUPS.map((group) => (
            <div key={group.name}>
              <div className="ad-group">{group.name.toUpperCase()}</div>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <Link key={item.href} href={item.href} title={item.label} className={`ad-item${isActive(pathname, item) ? " active" : ""}`}>
                    <Icon size={18} aria-hidden="true" />
                    <span className="ad-label">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="ad-side-bottom">
          <div className="ad-system">
            <span className="ad-dot" />
            <div>Plateforme operationnelle<small>Donnees reelles</small></div>
          </div>
          <Link href="/" target="_blank" className="ad-item" title="Voir le site public">
            <FiExternalLink size={18} aria-hidden="true" />
            <span className="ad-label">Site public</span>
          </Link>
          <button type="button" className="ad-item ad-collapse-btn" onClick={toggleCollapsed} title="Reduire le menu">
            {collapsed ? <FiChevronsRight size={18} aria-hidden="true" /> : <FiChevronsLeft size={18} aria-hidden="true" />}
            <span className="ad-label">Reduire le menu</span>
          </button>
        </div>
      </aside>
      <div className={`ad-backdrop${open ? " open" : ""}`} onClick={() => setOpen(false)} />

      <div className="ad-main">
        <header className="ad-header">
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button type="button" className="ad-iconbtn ad-menu-toggle" aria-label="Ouvrir le menu" onClick={() => setOpen((value) => !value)}>
              <FiMenu size={22} />
            </button>
            <div className="ad-crumb">
              <span>Administration</span>
              <span>/</span>
              <b>{current?.label ?? "Gestion"}</b>
            </div>
          </div>
          <div className="ad-header-right">
            <span className="ad-avatar" aria-hidden="true">AD</span>
          </div>
        </header>
        <main className="ad-content">{children}</main>
      </div>
    </div>
  );
}
