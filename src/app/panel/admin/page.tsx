import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CarFront,
  Check,
  ClipboardCheck,
  Copy,
  Flag,
  ScrollText,
  ShieldCheck,
  TriangleAlert,
  Users,
} from "lucide-react";
import {
  adminBusinesses,
  adminReports,
  findDuplicateListings,
  getAdminAnalytics,
  getAdminStats,
  getModerationLog,
} from "@/lib/queries/admin";
import { listProofsForAdmin } from "@/lib/queries/proof";
import { formatRelative } from "@/lib/format";

export const metadata: Metadata = {
  title: "Panel administratora",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  const stats = getAdminStats();
  const analytics = getAdminAnalytics();
  const reports = adminReports("open");
  const businesses = adminBusinesses().filter((business) => business.verification_status === "pending");
  const proofs = listProofsForAdmin();
  const duplicates = findDuplicateListings();
  const log = getModerationLog(6);
  const maxDaily = Math.max(1, ...analytics.daily.map((day) => day.count));

  return (
    <>
      <div className="panel-page-head">
        <div>
          <h1>Przegląd platformy</h1>
          <p>Rzeczywiste dane systemu, kolejka moderacji i ostatnie działania administracji.</p>
        </div>
        <div className="panel-page-actions">
          <Link href="/panel/admin/ogloszenia" className="btn btn-primary"><CarFront size={14} /> Moderuj ogłoszenia</Link>
        </div>
      </div>

      <div className="admin-stat-grid">
        <Link href="/panel/admin/ogloszenia" className="admin-stat-card">
          <span className="admin-stat-icon"><CarFront size={17} /></span>
          <strong>{stats.listings.active}</strong>
          <span>aktywnych ogłoszeń</span>
          <small>{stats.listings.total} łącznie · {stats.listings.hidden} ukrytych</small>
        </Link>
        <Link href="/panel/admin/uzytkownicy" className="admin-stat-card">
          <span className="admin-stat-icon"><Users size={17} /></span>
          <strong>{stats.users.active}</strong>
          <span>aktywnych użytkowników</span>
          <small>{stats.users.professionals} profili firmowych · {stats.users.new_7d} nowych / 7 dni</small>
        </Link>
        <Link href="/panel/admin/zgloszenia" className="admin-stat-card admin-stat-alert">
          <span className="admin-stat-icon"><Flag size={17} /></span>
          <strong>{stats.reports.open}</strong>
          <span>zgłoszeń do działania</span>
          <small>{stats.reports.total} zgłoszeń łącznie</small>
        </Link>
        <Link href="/panel/admin/firmy" className="admin-stat-card">
          <span className="admin-stat-icon"><Building2 size={17} /></span>
          <strong>{stats.businesses.pending}</strong>
          <span>firm do weryfikacji</span>
          <small>{stats.businesses.verified} zweryfikowanych</small>
        </Link>
      </div>

      <div className="admin-columns">
        <div className="stack-md">
          <section className="panel-card">
            <div className="panel-card-head">
              <div><h2><Flag size={16} /> Zgłoszenia wymagające uwagi</h2><p>Najnowsze otwarte zgłoszenia od użytkowników</p></div>
              <Link href="/panel/admin/zgloszenia" className="link-arrow">Wszystkie <ArrowRight size={13} /></Link>
            </div>
            {reports.length ? (
              <div className="panel-list panel-card-body-flush">
                {reports.slice(0, 4).map((report) => (
                  <Link href="/panel/admin/zgloszenia" key={report.id} className="panel-list-item">
                    <span className="admin-report-icon"><TriangleAlert size={15} /></span>
                    <span className="panel-list-main">
                      <strong>{report.reason}</strong>
                      <span>{report.listing_name || "Zgłoszenie bez ogłoszenia"} · {report.reporter_name}</span>
                      <small>{report.description.slice(0, 100)}</small>
                    </span>
                    <span className="panel-list-meta"><span>{formatRelative(report.created_at)}</span></span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="panel-empty"><Check size={20} /><span>Brak otwartych zgłoszeń.</span></div>
            )}
          </section>

          <section className="panel-card">
            <div className="panel-card-head">
              <div><h2>Aktywność platformy</h2><p>Dodane ogłoszenia w ostatnich 14 dniach</p></div>
            </div>
            <div className="panel-card-body">
              {analytics.daily.length ? (
                <div className="admin-bars">
                  {analytics.daily.map((day) => (
                    <div key={day.day} className="admin-bar">
                      <span className="admin-bar-track"><i style={{ height: `${Math.max(3, (day.count / maxDaily) * 100)}%` }} /></span>
                      <span>{day.day.slice(5)}</span>
                      <strong>{day.count}</strong>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="tiny muted">Brak nowych ogłoszeń w analizowanym okresie.</p>
              )}
              <div className="admin-event-grid">
                {analytics.events.slice(0, 6).map((event) => (
                  <div key={event.event_type} className="admin-event">
                    <span>{eventLabel(event.event_type)}</span>
                    <strong>{event.count}</strong>
                  </div>
                ))}
              </div>
            </div>
          </section>

          <section className="panel-card">
            <div className="panel-card-head">
              <div><h2><ScrollText size={16} /> Ostatnie działania administracji</h2></div>
              <Link href="/panel/admin/dzialania" className="link-arrow">Dziennik <ArrowRight size={13} /></Link>
            </div>
            {log.length ? (
              <div className="panel-list panel-card-body-flush">
                {log.map((action) => (
                  <div key={action.id} className="panel-list-item">
                    <span className="panel-list-thumb panel-list-thumb-placeholder"><ShieldCheck size={14} /></span>
                    <span className="panel-list-main">
                      <strong>{action.action}</strong>
                      <span>{action.admin_name} · {action.target_type} #{action.target_id}</span>
                      <small>{action.notes || "Brak notatki"}</small>
                    </span>
                    <span className="panel-list-meta"><span>{formatRelative(action.created_at)}</span></span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="panel-empty"><span>Brak zapisanych działań.</span></div>
            )}
          </section>
        </div>

        <div className="stack-md">
          <section className="panel-card">
            <div className="panel-card-head"><div><h2>Kolejka moderacji</h2></div></div>
            <div className="panel-list panel-card-body-flush">
              <Link href="/panel/admin/firmy" className="admin-queue-row">
                <Building2 size={15} /><span>Firmy do weryfikacji</span><strong>{businesses.length}</strong>
              </Link>
              <Link href="/panel/admin/proof" className="admin-queue-row">
                <ClipboardCheck size={15} /><span>Dokumentacje Proof</span><strong>{proofs.length}</strong>
              </Link>
              <Link href="/panel/admin/duplikaty" className="admin-queue-row">
                <Copy size={15} /><span>Możliwe duplikaty</span><strong>{duplicates.length}</strong>
              </Link>
              <Link href="/panel/admin/ogloszenia" className="admin-queue-row">
                <CarFront size={15} /><span>Ogłoszenia ukryte</span><strong>{stats.listings.hidden}</strong>
              </Link>
            </div>
          </section>

          <section className="panel-card">
            <div className="panel-card-head">
              <div><h2><Copy size={16} /> Możliwe duplikaty</h2><p>Podobieństwo marki, modelu, rocznika, przebiegu i ceny</p></div>
            </div>
            {duplicates.length ? (
              <div className="panel-list panel-card-body-flush">
                {duplicates.slice(0, 3).map((pair) => (
                  <Link href="/panel/admin/duplikaty" key={`${pair.a_id}-${pair.b_id}`} className="panel-list-item">
                    <span className="panel-list-thumb panel-list-thumb-placeholder"><Copy size={14} /></span>
                    <span className="panel-list-main">
                      <strong>{pair.a_brand} {pair.a_model} {pair.a_year}</strong>
                      <span>{pair.a_seller} ↔ {pair.b_seller}</span>
                      <small>#{pair.a_id} i #{pair.b_id}</small>
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="panel-empty"><span>Brak par o wysokim podobieństwie.</span></div>
            )}
          </section>

          <section className="panel-card">
            <div className="panel-card-head"><div><h2>Statystyki systemu</h2></div></div>
            <div className="panel-card-body">
              <div className="settings-side-row"><span>Sprzedane ogłoszenia</span><strong>{stats.listings.sold}</strong></div>
              <div className="settings-side-row"><span>Wyróżnione</span><strong>{stats.listings.featured}</strong></div>
              <div className="settings-side-row"><span>Szkice</span><strong>{stats.listings.drafts}</strong></div>
              <div className="settings-side-row"><span>Zablokowani użytkownicy</span><strong>{stats.users.suspended}</strong></div>
              <div className="settings-side-row"><span>Dokumentacje Proof</span><strong>{stats.proof.total}</strong></div>
            </div>
          </section>

          <div className="admin-warning">
            <TriangleAlert size={17} />
            <p>
              Weryfikuj firmy i Formaty Proof tylko po faktycznym sprawdzeniu danych.
              Odznaki nie mogą sugerować stanu technicznego pojazdu.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

function eventLabel(type: string): string {
  const labels: Record<string, string> = {
    listing_view: "Wyświetlenia ogłoszeń",
    listing_created: "Nowe ogłoszenia",
    listing_updated: "Aktualizacje",
    deal_offer_created: "Propozycje Deal",
    deal_accepted: "Porozumienia Deal",
    swap_proposal_created: "Propozycje Swap",
    favorite_added: "Dodania do ulubionych",
    proof_media_added: "Materiały Proof",
    login: "Logowania",
  };
  return labels[type] || type;
}
