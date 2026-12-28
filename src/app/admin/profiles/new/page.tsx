import Link from "next/link";
import { ProfileFormV3 } from "@/components/admin/ProfileFormV3";
import { createProfileAction } from "../actions";

export default function NewProfilePage() {
  return (
    <div>
      <section className="ad-intro">
        <div>
          <h1>Nouveau profil</h1>
          <p>Creez un client et personnalisez son identite numerique. Le slug est genere automatiquement, puis reste stable.</p>
        </div>
        <div className="ad-actions">
          <Link href="/admin/profiles" className="ad-btn">Annuler</Link>
          <button type="submit" form="profile-form-v3" className="ad-btn primary">Creer le profil</button>
        </div>
      </section>
      <ProfileFormV3 action={createProfileAction} submitLabel="Creer le profil" />
    </div>
  );
}
