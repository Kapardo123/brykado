import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  CarFront,
  Eye,
  Heart,
  MessageCircle,
  ShieldCheck,
  TrendingUp,
} from "lucide-react";
import { getUserBusiness, requireUser } from "@/lib/auth";
import { getUserListings } from "@/lib/queries/listings";
import { getSellerPerformance, getUserStats } from "@/lib/queries/user";
import { EmptyState } from "@/components/ui/empty-state";
import { Badge } from "@/components/ui/badge";
import { LISTING_STATUS_META } from "@/lib/status";
import { formatPrice, formatRelative } from "@/lib/format";

export const metadata: Metadata = {
  title: "Statystyki firmy",
  robots: { index: false, follow: false },
};

export default async function BusinessStatsPage() {
  const user = await requireUser("/panel/firma/statystyki");
  const business = await getUserBusiness(user.id);
  const stats = getUserStats(user.id);
  const listings = getUserListings(user.id);
  const performance = getSellerPerformance(listings.map((listing) => listing.id));
  const totals = performance.reduce(
    (acc, row) => ({
      views: acc.views + row.views,
      conversations: acc.conversations + row.conversations,
      favorites: acc.favorites + row.favorites,
    }),
    { views: 0, conversations: 0, favorites: 0 },
  );
  const sorted = [...performance].sort((a, b) => b.views - a.views);
  const maxViews = Math.max(1, ...sorted.map((row) => row.views));
  const conversion = totals.views ? ((totals.conversations / totals.views) * 100).toFixed(1) : "0.0";

  return (
    <>
      <div className="panel-page-head">
        <div>
          <Link href="/panel/firma" className="link-arrow" style={{ marginBottom: 8 }}><ArrowLeft size={13} /> Profil firmy</Link>
          <h1>Statystyki sprzedaży</h1>
          <p>Rzeczywiste dane z Twoich ogłoszeń. Bez szacunków i sztucznych liczników.</p>
        </div>
        <div className="panel-page-actions">
          <Badge tone="mint"><BarChart3 size={11} /> {business?.name || "Twoja firma"}</Badge>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card stat-card-mint"><div className="stat-card-head"><span><CarFront size={14} /> Aktywne</span></div><strong>{stats.active_listings}</strong><small>ogłoszeń w katalogu</small></div>
        <div className="stat-card"><div className="stat-card-head"><span><Eye size={14} /> Wyświetlenia</span></div><strong>{totals.views.toLocaleString("pl-PL")}</strong><small>łącznie</small></div>
        <div className="stat-card"><div className="stat-card-head"><span><MessageCircle size={14} /> Kontakty</span></div><strong>{totals.conversations}</strong><small>rozmów z ogłoszeń</small></div>
        <div className="stat-card"><div className="stat-card-head"><span><Heart size={14} /> Ulubione</span></div><strong>{totals.favorites}</strong><small>zapisanych ofert</small></div>
      </div>

      <div className="stats-insight-row">
        <div className="stats-insight">
          <TrendingUp size={18} />
          <div><span>Kontakt na wyświetlenie</span><strong>{conversion}%</strong><small>relacja liczby rozmów do wyświetleń</small></div>
        </div>
        <div className="stats-insight">
          <ShieldCheck size={18} />
          <div><span>Średnia kompletność Proof</span><strong>{stats.average_proof == null ? "—" : `${stats.average_proof}%`}</strong><small>na Twoich ogłoszeniach</small></div>
        </div>
        <div className="stats-insight">
          <BarChart3 size={18} />
          <div><span>Sprzedane</span><strong>{listings.filter((listing) => listing.status === "sold").length}</strong><small>oznaczonych ogłoszeń</small></div>
        </div>
      </div>

      {sorted.length ? (
        <div className="panel-card">
          <div className="panel-card-head">
            <div><h2>Skuteczność ogłoszeń</h2><p>Dane narastające — nie są prognozą sprzedaży</p></div>
          </div>
          <div className="performance-table-wrap">
            <table className="data-table performance-table">
              <thead><tr><th>Ogłoszenie</th><th>Status</th><th>Wyświetlenia</th><th>Kontakty</th><th>Ulubione</th><th>Aktywność</th></tr></thead>
              <tbody>
                {sorted.map((row) => {
                  const listing = listings.find((item) => item.id === row.listing_id);
                  if (!listing) return null;
                  const status = LISTING_STATUS_META[listing.status] || LISTING_STATUS_META.draft;
                  return (
                    <tr key={listing.id}>
                      <td>
                        <div className="td-title">
                          {listing.primary_image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={listing.primary_image} alt="" className="td-thumb" />
                          ) : null}
                          <div>
                            <strong>{listing.brand} {listing.model}</strong>
                            <div className="tiny muted">{formatPrice(listing.price)}</div>
                          </div>
                        </div>
                      </td>
                      <td><Badge tone={status.tone}>{status.label}</Badge></td>
                      <td>
                        <div className="performance-bar">
                          <span>{row.views}</span>
                          <span className="performance-bar-track"><i style={{ width: `${(row.views / maxViews) * 100}%` }} /></span>
                        </div>
                      </td>
                      <td>{row.conversations}</td>
                      <td>{row.favorites}</td>
                      <td className="tiny muted">{formatRelative(listing.updated_at)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <EmptyState
          icon={<BarChart3 size={24} />}
          title="Statystyki pojawią się po pierwszym ogłoszeniu"
          description="Dane z ogłoszeń są liczone na podstawie rzeczywistych wyświetleń, rozmów i zapisów do ulubionych."
          action={{ href: "/panel/ogloszenia/dodaj", label: "Dodaj samochód" }}
        />
      )}

      <div className="settings-note">
        Analityka obejmuje zdarzenia zapisane w systemie. Przyszłe rozszerzenia B2B mogą dodać
        integracje magazynowe, import CSV/XML/API i bardziej szczegółowe raporty.
      </div>
    </>
  );
}
