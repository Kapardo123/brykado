import type { Metadata } from "next";
import { BookOpen, Plus } from "lucide-react";
import { getDictionaryData } from "@/lib/queries/admin";
import { addDictionaryEntryAction } from "@/lib/actions/admin";
import { Badge } from "@/components/ui/badge";

export const metadata: Metadata = {
  title: "Słowniki danych",
  robots: { index: false, follow: false },
};

export default async function AdminDictionariesPage({
  searchParams,
}: {
  searchParams: Promise<{ komunikat?: string }>;
}) {
  const params = await searchParams;
  const { brands, models } = getDictionaryData();

  return (
    <>
      <div className="panel-page-head">
        <div><h1>Słowniki danych</h1><p>Zarządzaj markami i modelami dostępnymi w podpowiedziach wyszukiwarki i kreatora.</p></div>
        <div className="panel-page-actions"><Badge tone="neutral"><BookOpen size={11} /> {brands.length} marek · {models.length} modeli</Badge></div>
      </div>
      {params.komunikat ? <div className="alert alert-success panel-alert">{params.komunikat}</div> : null}

      <div className="dictionary-forms">
        <form action={addDictionaryEntryAction} className="dictionary-form">
          <input type="hidden" name="type" value="brand" />
          <div className="field">
            <label htmlFor="new-brand">Nowa marka</label>
            <input id="new-brand" name="name" className="input" required maxLength={80} placeholder="np. Cupra" />
          </div>
          <button type="submit" className="btn btn-primary btn-sm"><Plus size={14} /> Dodaj markę</button>
        </form>
        <form action={addDictionaryEntryAction} className="dictionary-form">
          <input type="hidden" name="type" value="model" />
          <div className="field">
            <label htmlFor="new-model-brand">Marka</label>
            <select id="new-model-brand" name="brandId" className="select" required>
              <option value="">Wybierz</option>
              {brands.map((brand) => <option key={brand.id} value={brand.id}>{brand.name}</option>)}
            </select>
          </div>
          <div className="field">
            <label htmlFor="new-model">Nowy model</label>
            <input id="new-model" name="name" className="input" required maxLength={80} placeholder="np. Formentor" />
          </div>
          <button type="submit" className="btn btn-primary btn-sm"><Plus size={14} /> Dodaj model</button>
        </form>
      </div>

      <div className="dictionary-list">
        {brands.map((brand) => {
          const brandModels = models.filter((model) => model.brand_id === brand.id);
          return (
            <details key={brand.id} className="dictionary-brand">
              <summary>
                <span>{brand.name}</span>
                <span>{brandModels.length} modeli · {brand.listing_count} ogłoszeń</span>
              </summary>
              <div className="dictionary-model-list">
                {brandModels.map((model) => <span key={model.id}>{model.name}</span>)}
                {!brandModels.length ? <span className="muted">Brak modeli.</span> : null}
              </div>
            </details>
          );
        })}
      </div>
      <div className="admin-warning">
        <BookOpen size={17} />
        <p>Zmiany w słownikach wpływają na podpowiedzi, nie modyfikują nazw już opublikowanych ogłoszeń.</p>
      </div>
    </>
  );
}
