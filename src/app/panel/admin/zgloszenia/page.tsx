import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink, Flag, MessageSquare, ShieldAlert, UserRound } from "lucide-react";
import { adminReports } from "@/lib/queries/admin";
import { adminReportAction } from "@/lib/actions/admin";
import { Badge } from "@/components/ui/badge";
import { REPORT_REASONS } from "@/lib/constants";
import { REPORT_STATUS_LABELS } from "@/lib/status";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = {
  title: "Zgłoszenia",
  robots: { index: false, follow: false },
};

const statuses = [
  { value: "all", label: "Wszystkie" },
  { value: "open", label: "Nowe" },
  { value: "in_review", label: "W trakcie" },
  { value: "resolved", label: "Rozwiązane" },
  { value: "dismissed", label: "Odrzucone" },
];

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; komunikat?: string }>;
}) {
  const params = await searchParams;
  const status = statuses.some((item) => item.value === params.status) ? params.status || "all" : "all";
  const reports = adminReports(status);

  return (
    <>
      <div className="panel-page-head">
        <div><h1>Zgłoszenia</h1><p>Reaguj na zgłoszenia oszustw, niezgodnych informacji, spamu i duplikatów.</p></div>
        <div className="panel-page-actions"><Badge tone="warning"><Flag size={11} /> {reports.length} w widoku</Badge></div>
      </div>
      {params.komunikat ? <div className="alert alert-success panel-alert">{params.komunikat}</div> : null}

      <div className="panel-tabs">
        {statuses.map((item) => (
          <Link key={item.value} href={`/panel/admin/zgloszenia${item.value === "all" ? "" : `?status=${item.value}`}`} className={`panel-tab${status === item.value ? " active" : ""}`}>{item.label}</Link>
        ))}
      </div>

      {reports.length ? (
        <div className="admin-report-list">
          {reports.map((report) => (
            <article className="admin-report-card" key={report.id}>
              <div className="admin-report-card-head">
                <div className="cluster">
                  <Badge tone={report.status === "open" ? "warning" : report.status === "in_review" ? "info" : report.status === "resolved" ? "mint" : "neutral"}>
                    {REPORT_STATUS_LABELS[report.status] || report.status}
                  </Badge>
                  <span className="tiny muted">Zgłoszenie #{report.id} · {formatDateTime(report.created_at)}</span>
                </div>
                <span className="tiny muted">Zgłaszający: {report.reporter_name}</span>
              </div>
              <div className="admin-report-content">
                <div>
                  <strong>{REPORT_REASONS.find((reason) => reason.value === report.reason)?.label || report.reason}</strong>
                  <p>{report.description}</p>
                </div>
                <div className="admin-report-targets">
                  {report.listing_id ? (
                    report.listing_slug ? (
                      <Link href={`/samochody/${report.listing_slug}`} target="_blank">Ogłoszenie: {report.listing_name} <ExternalLink size={11} /></Link>
                    ) : <span>Ogłoszenie #{report.listing_id}</span>
                  ) : null}
                  {report.reported_user_name ? <span><UserRound size={12} /> Zgłoszony: {report.reported_user_name}</span> : null}
                </div>
              </div>
              {report.status === "open" || report.status === "in_review" ? (
                <form action={adminReportAction} className="admin-moderation-form">
                  <input type="hidden" name="reportId" value={report.id} />
                  <input name="notes" className="input" placeholder="Notatka wewnętrzna (opcjonalnie)" maxLength={1000} />
                  <button type="submit" name="action" value="review" className="btn btn-outline btn-sm"><ShieldAlert size={13} /> W trakcie</button>
                  <button type="submit" name="action" value="resolve" className="btn btn-primary btn-sm">Rozwiąż</button>
                  <button type="submit" name="action" value="dismiss" className="btn btn-ghost btn-sm">Odrzuć</button>
                </form>
              ) : (
                <div className="admin-report-closed">
                  <MessageSquare size={13} /> Zgłoszenie zamknięte {formatDateTime(report.resolved_at)}
                </div>
              )}
            </article>
          ))}
        </div>
      ) : (
        <div className="panel-card"><div className="panel-empty"><ShieldAlert size={23} /><strong>Brak zgłoszeń</strong><span>W wybranym statusie nie ma zgłoszeń do obsługi.</span></div></div>
      )}
    </>
  );
}
