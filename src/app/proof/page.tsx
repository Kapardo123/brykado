import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Camera,
  Check,
  CircleAlert,
  FileText,
  Info,
  Play,
  Sparkles,
  TriangleAlert,
  Video,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getPlatformStats, getProofListings } from "@/lib/queries/listings";
import { ListingCard } from "@/components/listing-card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ProofIcon } from "@/components/ui/service-icon";

export const metadata: Metadata = {
  title: "Brykado Proof — dokumentacja stanu samochodu",
  description:
    "Zobacz więcej niż na zwykłych zdjęciach. Brykado Proof porządkuje zdjęcia, filmy, stan licznika i zgłoszone wady. To dokumentacja sprzedającego, nie certyfikacja.",
  alternates: { canonical: "/proof" },
};

const stages = [
  {
    title: "Nadwozie",
    icon: Camera,
    items: ["Przód, tył i oba boki", "Dach, felgi, opony"],
    description: "Spójny zestaw ujęć z zewnątrz pokazuje auto tak, jak wygląda w rzeczywistości.",
  },
  {
    title: "Wnętrze",
    icon: Sparkles,
    items: ["Deska i kierownica", "Fotele, kanapa, bagażnik", "Stan licznika"],
    description: "Wnętrze często zdradza więcej o eksploatacji niż sam lakier.",
  },
  {
    title: "Stan techniczny",
    icon: FileText,
    items: ["Komora silnika", "Uruchomienie i wskaźniki", "Dokumenty serwisowe"],
    description: "Możesz pokazać działanie wybranych funkcji. Dokumenty mogą pozostać prywatne.",
  },
  {
    title: "Wady i uszkodzenia",
    icon: TriangleAlert,
    items: ["Interaktywne wskazanie na sylwetce", "Rodzaj i waga wady", "Zdjęcie miejsca"],
    description: "Uczciwe wskazanie rys i usterek jest częścią wiarygodnej prezentacji.",
  },
  {
    title: "Filmy",
    icon: Video,
    items: ["Auto z zewnątrz", "Wnętrze", "Uruchomienie silnika"],
    description: "Krótkie nagrania pozwalają usłyszeć silnik i zobaczyć auto w ruchu.",
  },
];

export default async function ProofFeaturePage() {
  const viewer = await getCurrentUser();
  const listings = getProofListings(3, viewer?.id ?? null);
  const stats = getPlatformStats();

  return (
    <>
      <section className="feature-page-hero proof-feature-hero">
        <div className="container feature-page-hero-inner">
          <div className="feature-page-hero-copy">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/brykado-proof-logo.webp"
              alt="Brykado Proof"
              width={900}
              height={310}
              className="feature-brand-logo"
            />
            <h1>Zobacz więcej niż na zwykłych zdjęciach.</h1>
            <p>
              Proof prowadzi sprzedającego przez uporządkowaną dokumentację stanu:
              zewnątrz, wnętrze, technikę, wady i filmy. Wszystko w jednym profilu.
            </p>
            <div className="hero-actions">
              <Link href="/samochody?proof=1" className="btn btn-primary btn-lg">Samochody z Proof <ArrowRight size={16} /></Link>
              <Link href="/panel/proof" className="btn btn-light btn-lg">Dodaj dokumentację</Link>
            </div>
            <div className="feature-page-proof-line">
              <span><Check size={13} /> Zdjęcia i filmy</span>
              <span><Check size={13} /> Zgłoszone wady</span>
              <span><Check size={13} /> Kompletność materiałów</span>
            </div>
          </div>
          <div className="proof-feature-visual">
            <div className="proof-feature-viewer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/pexels-car-2.jpg" alt="" />
              <span className="proof-feature-tag">Lewy bok</span>
              <span className="proof-feature-play"><Play size={16} /> Film silnika</span>
            </div>
            <div className="proof-feature-list">
              <div><span className="proof-feature-list-icon"><Camera size={14} /></span><strong>Nadwozie</strong><span>7/7</span></div>
              <div><span className="proof-feature-list-icon"><Camera size={14} /></span><strong>Wnętrze</strong><span>5/6</span></div>
              <div><span className="proof-feature-list-icon"><Video size={14} /></span><strong>Filmy</strong><span>1/3</span></div>
              <div className="proof-feature-warning"><CircleAlert size={14} /><strong>Zgłoszone wady</strong><span>2</span></div>
            </div>
            <span className="proof-feature-demo">Przykładowy profil</span>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Pięć etapów</span>
              <h2>Jedna uporządkowana dokumentacja</h2>
              <p>Sprzedający decyduje, które materiały doda. Proof nigdy nie blokuje publikacji ogłoszenia.</p>
            </div>
            <Badge tone="proof">{stats?.with_proof || 0} aut z materiałami Proof</Badge>
          </div>
          <div className="proof-process">
            {stages.map((stage, index) => {
              const Icon = stage.icon;
              return (
                <div className="proof-process-card" key={stage.title}>
                  <div className="proof-process-top">
                    <span className="proof-process-number">{String(index + 1).padStart(2, "0")}</span>
                    <span className="proof-process-icon"><Icon size={20} /></span>
                  </div>
                  <h3>{stage.title}</h3>
                  <p>{stage.description}</p>
                  <ul>
                    {stage.items.map((item) => <li key={item}><Check size={11} /> {item}</li>)}
                  </ul>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section-alt">
        <div className="container feature-split">
          <div className="feature-info-panel">
            <div className="feature-info-panel-icon"><Info size={24} /></div>
            <h3>Czego Proof nie oznacza</h3>
            <p>Nie jest badaniem technicznym, certyfikacją ani niezależną inspekcją. Nie potwierdza bezwypadkowości. Nie jest gwarancją stanu pojazdu.</p>
            <p>Materiały są dodawane przez sprzedającego. Kompletność odnosi się do wymaganych materiałów, a nie do sprawności samochodu.</p>
            <Link href="/bezpieczenstwo" className="link-arrow link-arrow-mint">Jak bezpiecznie kupować <ArrowRight size={14} /></Link>
          </div>
          <div>
            <span className="section-index">Uczciwe oznaczenia</span>
            <h2>Wiesz, co widzisz.</h2>
            <p className="feature-lead">Rozdzielamy dodanie materiałów od ich formalnej weryfikacji i od rzeczywistej inspekcji.</p>
            <div className="trust-label-list">
              <div>
                <Badge tone="info">Materiały dodane przez sprzedającego</Badge>
                <span>Domyślny stan. Oznacza źródło materiałów, nie ich niezależne potwierdzenie.</span>
              </div>
              <div>
                <Badge tone="mint">Format zweryfikowany</Badge>
                <span>Moderator sprawdził zgodność materiałów z formatem. To nie potwierdza stanu technicznego.</span>
              </div>
              <div>
                <Badge tone="neutral">Niezależna inspekcja</Badge>
                <span>Tylko jeśli taka usługa zostanie faktycznie wykonana. Nie używamy jej dziś jako domyślnej odznaki.</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div className="section-head-copy">
              <span className="section-index">Zobacz w praktyce</span>
              <h2>Samochody z dokumentacją Proof</h2>
              <p>Otwórz ogłoszenie i przejdź do sekcji Proof, aby zobaczyć materiały i zgłoszone wady.</p>
            </div>
            <Link href="/samochody?proof=1" className="link-arrow">Wszystkie z Proof <ArrowRight size={14} /></Link>
          </div>
          {listings.length ? (
            <div className="car-grid car-grid-3">
              {listings.map((listing) => <ListingCard key={listing.id} listing={listing} />)}
            </div>
          ) : (
            <EmptyState icon={<ProofIcon size={24} />} title="Brak aut z dokumentacją Proof" description="Sprzedający mogą dodać dokumentację w panelu po utworzeniu ogłoszenia. Proof jest bezpłatny i opcjonalny." action={{ href: "/panel/proof", label: "Przejdź do Proof" }} compact />
          )}
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="feature-faq-grid">
            <div><h2>Proof — FAQ</h2><p>Zrównoważone informacje zamiast obietnic.</p></div>
            <div>
              <details className="faq-item"><summary>Czy Proof jest płatny?<span className="faq-icon">+</span></summary><p>Nie. Podstawowa dokumentacja jest bezpłatna i nie blokuje publikacji ogłoszenia.</p></details>
              <details className="faq-item"><summary>Kto dodaje zdjęcia i filmy?<span className="faq-icon">+</span></summary><p>Sprzedający. Dlatego przy materiałach jasno oznaczamy źródło i datę aktualizacji.</p></details>
              <details className="faq-item"><summary>Czy kompletność 100% oznacza, że auto jest sprawne?<span className="faq-icon">+</span></summary><p>Nie. Procent dotyczy obecności wymaganych materiałów, nie stanu technicznego ani bezwypadkowości.</p></details>
              <details className="faq-item"><summary>Co jeśli materiał jest niezgodny?<span className="faq-icon">+</span></summary><p>Możesz zgłosić ogłoszenie do moderacji. Oznaczymy lub usuniemy materiały wymagające sprawdzenia.</p></details>
            </div>
          </div>
        </div>
      </section>

      <section className="section final-cta-section">
        <div className="container">
          <div className="final-cta">
            <div className="final-cta-mark"><ProofIcon size={45} /></div>
            <div><span className="section-index">Pokaż prawdziwy stan</span><h2>Zbuduj dokumentację, którą kupujący zrozumie.</h2><p>Pięć etapów, jasne oznaczenia i Twoja historia pojazdu.</p></div>
            <div className="final-cta-actions"><Link href="/panel/proof" className="btn btn-primary btn-lg">Otwórz Proof <ArrowRight size={16} /></Link></div>
          </div>
        </div>
      </section>
    </>
  );
}
