import type { Metadata } from "next";
import Link from "next/link";
import { Copy, ExternalLink, EyeOff, TriangleAlert } from "lucide-react";
import { findDuplicateListings } from "@/lib/queries/admin";
import { adminListingAction } from "@/lib/actions/admin";
import { Badge } from "@/components/ui/badge";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = {
  title: "Możliwe duplikaty",
  robots: { index: false, follow: false },
};

export default async function AdminDuplicatesPage({
  searchParams,
}: {
  searchParams: Promise<{ komunikat?: string }>;
}) {
  const params = await searchParams;
  const duplicates = findDuplicateListings();

  return (
    <>
      <div className="panel-page-head">
        <div><h1>Możliwe duplikaty</h1><p>Pary ogłoszeń o podobnej marce, modelu, roczniku, przebiegu i cenie. To sygnał do sprawdzenia, nie automatyczne potwierdzenie duplikatu.</p></div>
        <div className="panel-page-actions"><Badge tone="warning"><Copy size={11} /> {duplicates.length} par</Badge></div>
      </div>
      {params.komunikat ? <div className="alert alert-success panel-alert">{params.komunikat}</div> : null}

      {duplicates.length ? (
        <div className="duplicate-list">
          {duplicates.map((pair) => (
            <article className="duplicate-card" key={`${pair.a_id}-${pair.b_id}`}>
              <div className="duplicate-card-head">
                <TriangleAlert size={15} />
                <span>Podobne ogłoszenia: {pair.a_brand} {pair.a_model}</span>
                <Badge tone="warning">Do weryfikacji</Badge>
              </div>
              <div className="duplicate-grid">
                {[
                  { id: pair.a_id, seller: pair.a_seller, price: pair.a_price, year: pair.a_year, slug: pair.a_slug },
                  { id: pair.b_id, seller: pair.b_seller, price: pair.b_price, year: pair.b_year, slug: pair.b_slug },
                ].map((item, index) => (
                  <div className="duplicate-item" key={item.id}>
                    <span className="tiny muted">Ogłoszenie {index === 0 ? "A" : "B"} · #{item.id}</span>
                    <strong>{pair.a_brand} {pair.a_model}</strong>
                    <span>{item.year} · {formatPrice(item.price)}</span>
                    <span>{item.seller}</span>
                    <div className="cluster">
                      <Link href={`/samochody/${item.slug}`} target="_blank" className="btn btn-outline btn-sm"><ExternalLink size={12} /> Zobacz</Link>
                      <form action={adminListingAction}>
                        <input type="hidden" name="listingId" value={item.id} />
                        <input type="hidden" name="notes" value={`Możliwy duplikat z ogłoszeniem #${index === 0 ? pair.b_id : pair.a_id}`} />
                        <button type="submit" name="action" value="hide" className="btn btn-ghost btn-sm"><EyeOff size={12} /> Ukryj</button>
                      </form>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="panel-card"><div className="panel-empty"><Copy size={23} /><strong>Brak par do sprawdzenia</strong><span>Nie wykryto ogłoszeń o wysokim podobieństwie.</span></div></div>
      )}

      <div className="admin-warning">
        <Copy size={17} />
        <p>Kryteria: ta sama marka i model, różnica rocznika do 1 roku, przebiegu do 10 000 km i ceny do 12%. Zawsze sprawdź zdjęcia i opisy przed podjęciem decyzji.</p>
      </div>
    </>
  );
}
