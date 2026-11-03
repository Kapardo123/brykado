import type { ReactNode } from "react";
import Link from "next/link";
import { AlertTriangle, ArrowLeft } from "lucide-react";

export function LegalPage({
  title,
  updated,
  intro,
  children,
  draft = true,
}: {
  title: string;
  updated: string;
  intro: string;
  children: ReactNode;
  draft?: boolean;
}) {
  return (
    <div className="legal-page">
      <div className="container-narrow">
        <Link href="/" className="link-arrow" style={{ marginBottom: 24 }}><ArrowLeft size={13} /> Strona główna</Link>
        <span className="section-index">Dokumenty BRYKADO</span>
        <h1>{title}</h1>
        <p className="legal-meta">Wersja robocza · ostatnia aktualizacja: {updated}</p>
        {draft ? (
          <div className="legal-draft">
            <AlertTriangle size={18} />
            <p>
              Ten dokument jest wzorem roboczym. Przed produkcyjnym uruchomieniem platformy
              wymaga uzupełnienia danych operatora i weryfikacji przez profesjonalnego
              doradcę prawnego. Nie stanowi gotowej porady prawnej.
            </p>
          </div>
        ) : null}
        <p className="legal-intro">{intro}</p>
        <div className="legal-prose">{children}</div>
      </div>
    </div>
  );
}
