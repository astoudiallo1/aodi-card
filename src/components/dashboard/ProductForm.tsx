type ProductFormProps = {
  action: (formData: FormData) => void | Promise<void>;
};

export function ProductForm({ action }: ProductFormProps) {
  return (
    <form action={action} className="mt-5 grid gap-4 rounded-lg border border-aodi-violet-100 bg-[#FBF8F1]/90 p-5 shadow-sm sm:grid-cols-2">
      <label className="block">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-aodi-violet-700/70">Produit</span>
        <input name="name" required className="mt-2 w-full rounded-lg border border-aodi-violet-100 bg-white px-4 py-3 text-sm outline-none transition focus:border-aodi-gold focus:ring-2 focus:ring-aodi-gold/20" />
      </label>
      <label className="block">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-aodi-violet-700/70">Prix</span>
        <input name="price" inputMode="numeric" required className="mt-2 w-full rounded-lg border border-aodi-violet-100 bg-white px-4 py-3 text-sm outline-none transition focus:border-aodi-gold focus:ring-2 focus:ring-aodi-gold/20" />
      </label>
      <label className="block">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-aodi-violet-700/70">Devise</span>
        <input name="currency" defaultValue="FCFA" className="mt-2 w-full rounded-lg border border-aodi-violet-100 bg-white px-4 py-3 text-sm outline-none transition focus:border-aodi-gold focus:ring-2 focus:ring-aodi-gold/20" />
      </label>
      <label className="block">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-aodi-violet-700/70">Image</span>
        <input name="image" type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="mt-2 w-full rounded-lg border border-aodi-violet-100 bg-white px-4 py-2.5 text-sm outline-none transition focus:border-aodi-gold focus:ring-2 focus:ring-aodi-gold/20" />
      </label>
      <label className="block sm:col-span-2">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-aodi-violet-700/70">Description</span>
        <textarea name="description" rows={3} className="mt-2 w-full resize-y rounded-lg border border-aodi-violet-100 bg-white px-4 py-3 text-sm outline-none transition focus:border-aodi-gold focus:ring-2 focus:ring-aodi-gold/20" />
      </label>
      <div className="sm:col-span-2 sm:text-right">
        <button type="submit" className="inline-flex items-center justify-center rounded-lg bg-aodi-violet-900 px-6 py-3 text-sm font-semibold text-white shadow-card transition hover:bg-aodi-violet-800">
          Ajouter le produit
        </button>
      </div>
    </form>
  );
}
