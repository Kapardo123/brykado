import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowLeftRight,
  ArrowRight,
  Bell,
  Bookmark,
  CarFront,
  Check,
  Eye,
  HandCoins,
  Heart,
  MessageCircle,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { requireUser } from "@/lib/auth";
import { getUserListings } from "@/lib/queries/listings";
import { getConversationsForUser } from "@/lib/queries/messages";
import { getDealsForUser } from "@/lib/queries/deal";
import { getSwapProposalsForUser } from "@/lib/queries/swap";
import { getNotifications, getUserStats, getSavedSearches } from "@/lib/queries/user";
import { Badge } from "@/components/ui/badge";
import { LISTING_STATUS_META, DEAL_TONE, SWAP_TONE } from "@/lib/status";
import { DEAL_STATUS_LABELS, SWAP_STATUS_LABELS } from "@/lib/constants";
import { formatPrice, formatRelative, truncate } from "@/lib/format";

export const metadata: Metadata = {
  title: "Mój panel",
  robots: { index: false, follow: false },
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ witaj?: string }>;
}) {
  const user = await requireUser("/panel");
  const params = await searchParams;
  const stats = getUserStats(user.id);
  const listings = getUserListings(user.id);
  const conversations = getConversationsForUser(user.id);
  const deals = getDealsForUser(user.id, "all").filter((deal) =>
    ["sent", "viewed", "countered"].includes(deal.status),
  );
  const swaps = getSwapProposalsForUser(user.id).filter((proposal) =>
    ["sent", "viewed", "countered"].includes(proposal.status),
  );
  const notifications = getNotifications(user.id, 4);
  const savedSearches = getSavedSearches(user.id);
  const firstName = user.display_name.split(" ")[0];
  const activeListings = listings.filter((listing) => listing.status === "active");
  const recentListings = listings.slice(0, 4);
  const recentConversations = conversations.slice(0, 4);

  return (
    <>
      {params.witaj === "1" ? (
        <div className="alert alert-success panel-alert">
          <Check size={17} /> Konto zostało utworzone. Możesz bezpłatnie wystawić pierwszy samochód.
        </div>
      ) : null}

      <section className="dashboard-hero">
        <div>
          <Badge tone="mint"><Sparkles size={11} /> Twoje centrum sprzedaży</Badge>
          <h1>Cześć, {firstName}.</h1>
          <p>
            Wszystkie ogłoszenia, rozmowy, negocjacje i zamiany w jednym miejscu.
            Dodawanie ogłoszeń pozostaje bezpłatne.
          </p>
        </div>
        <div className="dashboard-hero-actions">
          <Link href="/panel/ogloszenia/dodaj" className="btn btn-primary">
            <Plus size={15} /> Dodaj samochód
          </Link>
          <Link href="/samochody" className="btn btn-light">
            Przeglądaj katalog
          </Link>
        </div>
      </section>

      <div className="stats-grid">
        <div className="stat-card stat-card-mint">
          <div className="stat-card-head">
            <span><CarFront size={14} /> Aktywne ogłoszenia</span>
            <span className="stat-card-icon"><CarFront size={14} /></span>
          </div>
          <strong>{stats.active_listings}</strong>
          <small>{listings.length} ogłoszeń łącznie</small>
        </div>
        <div className="stat-card">
          <div className="stat-card-head">
            <span><Eye size={14} /> Wyświetlenia</span>
            <span className="stat-card-icon"><Eye size={14} /></span>
          </div>
          <strong>{stats.total_views.toLocaleString("pl-PL")}</strong>
          <small>łącznie na Twoich ogłoszeniach</small>
        </div>
        <div className="stat-card">
          <div className="stat-card-head">
            <span><HandCoins size={14} /> Aktywne negocjacje</span>
            <span className="stat-card-icon"><HandCoins size={14} /></span>
          </div>
          <strong>{stats.active_deals}</strong>
          <small>{deals.filter((deal) => deal.seller_id === user.id).length} oczekuje po Twojej stronie</small>
        </div>
        <div className="stat-card">
          <div className="stat-card-head">
            <span><MessageCircle size={14} /> Kontakty</span>
            <span className="stat-card-icon"><MessageCircle size={14} /></span>
          </div>
          <strong>{stats.conversations}</strong>
          <small>{stats.unread_messages} nieprzeczytanych wiadomości</small>
        </div>
      </div>

      {!listings.length ? (
        <div className="panel-card" style={{ marginTop: 16 }}>
          <div className="panel-empty">
            <CarFront size={27} />
            <strong>Twoje pierwsze ogłoszenie czeka</strong>
            <span>Wystaw samochód za 0 zł. Możesz dodać zdjęcia, włączyć negocjacje i zamianę.</span>
            <Link href="/panel/ogloszenia/dodaj" className="btn btn-primary btn-sm">
              <Plus size={14} /> Dodaj samochód
            </Link>
          </div>
        </div>
      ) : null}

      <div className="dashboard-columns">
        <div className="stack-md">
          <section className="panel-card">
            <div className="panel-card-head">
              <div>
                <h2>Twoje ogłoszenia</h2>
                <p>{activeListings.length} aktywnych z {listings.length}</p>
              </div>
              <Link href="/panel/ogloszenia" className="link-arrow">
                Zarządzaj <ArrowRight size={13} />
              </Link>
            </div>
            {recentListings.length ? (
              <div className="panel-list panel-card-body-flush">
                {recentListings.map((listing) => {
                  const status = LISTING_STATUS_META[listing.status];
                  return (
                    <Link key={listing.id} href={listing.status === "active" ? `/samochody/${listing.slug}` : `/panel/ogloszenia/${listing.id}/edytuj`} className="panel-list-item">
                      {listing.primary_image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={listing.primary_image} alt="" className="panel-list-thumb" />
                      ) : (
                        <span className="panel-list-thumb panel-list-thumb-placeholder"><CarFront size={17} /></span>
                      )}
                      <span className="panel-list-main">
                        <strong>{listing.brand} {listing.model}</strong>
                        <span>{listing.year} · {listing.location_city}</span>
                        <small><Badge tone={status.tone}>{status.label}</Badge></small>
                      </span>
                      <span className="panel-list-meta">
                        <strong>{formatPrice(listing.price)}</strong>
                        <span>{listing.views} wyświetleń</span>
                      </span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="panel-empty"><span>Brak ogłoszeń. Dodaj pierwsze auto.</span></div>
            )}
            {listings.length > 4 ? (
              <div className="panel-card-foot">
                <Link href="/panel/ogloszenia" className="btn btn-ghost btn-sm">Pokaż wszystkie</Link>
              </div>
            ) : null}
          </section>

          <section className="panel-card">
            <div className="panel-card-head">
              <div>
                <h2>Ostatnie wiadomości</h2>
                <p>Rozmowy powiązane z Twoimi ogłoszeniami</p>
              </div>
              <Link href="/panel/wiadomosci" className="link-arrow">
                Zobacz wszystkie <ArrowRight size={13} />
              </Link>
            </div>
            {recentConversations.length ? (
              <div className="panel-list panel-card-body-flush">
                {recentConversations.map((conversation) => (
                  <Link key={conversation.id} href={`/panel/wiadomosci/${conversation.id}`} className="panel-list-item">
                    {conversation.listing_image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={conversation.listing_image} alt="" className="panel-list-thumb" />
                    ) : (
                      <span className="panel-list-thumb panel-list-thumb-placeholder"><MessageCircle size={17} /></span>
                    )}
                    <span className="panel-list-main">
                      <strong>{conversation.other_user_name || conversation.listing_brand}</strong>
                      <span>{conversation.listing_brand} {conversation.listing_model}</span>
                      <small>{truncate(conversation.last_message || "Brak wiadomości", 70)}</small>
                    </span>
                    <span className="panel-list-meta">
                      <span>{conversation.last_message_at ? formatRelative(conversation.last_message_at) : ""}</span>
                      {conversation.unread_count ? <span className="pill pill-mint">{conversation.unread_count}</span> : null}
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="panel-empty">
                <MessageCircle size={22} />
                <strong>Brak rozmów</strong>
                <span>Kiedy kupujący napiszą, ich wiadomości pojawią się tutaj.</span>
              </div>
            )}
          </section>
        </div>

        <div className="stack-md">
          <section className="panel-card">
            <div className="panel-card-head">
              <div><h2>Szybkie akcje</h2></div>
            </div>
            <div className="dashboard-quick-actions">
              <Link href="/panel/ogloszenia/dodaj" className="quick-action-card">
                <span><Plus size={15} /></span>
                <strong>Dodaj auto</strong>
                <small>Zawsze za 0 zł</small>
              </Link>
              <Link href="/panel/deal" className="quick-action-card">
                <span><HandCoins size={15} /></span>
                <strong>Centrum Deal</strong>
                <small>{stats.active_deals} aktywnych rozmów</small>
              </Link>
              <Link href="/panel/swap" className="quick-action-card">
                <span><ArrowLeftRight size={15} /></span>
                <strong>Panel zamian</strong>
                <small>{stats.incoming_swaps} propozycji do Ciebie</small>
              </Link>
              <Link href="/panel/proof" className="quick-action-card">
                <span><ShieldCheck size={15} /></span>
                <strong>Dokumentacja Proof</strong>
                <small>{stats.average_proof != null ? `Średnio ${stats.average_proof}%` : "Uzupełnij materiały"}</small>
              </Link>
            </div>
          </section>

          <section className="panel-card">
            <div className="panel-card-head">
              <div><h2>Deal i Swap</h2><p>Aktywne propozycje</p></div>
            </div>
            <div className="panel-list panel-card-body-flush">
              {deals.slice(0, 2).map((deal) => (
                <Link key={`deal-${deal.id}`} href={`/panel/deal/${deal.id}`} className="panel-list-item">
                  <span className="panel-list-thumb panel-list-thumb-placeholder"><HandCoins size={17} /></span>
                  <span className="panel-list-main">
                    <strong>{deal.listing_brand} {deal.listing_model}</strong>
                    <span>{deal.buyer_id === user.id ? "Twoja propozycja" : "Propozycja kupującego"} · {formatPrice(deal.current_offer_amount)}</span>
                    <small><Badge tone={DEAL_TONE[deal.status] || "neutral"}>{DEAL_STATUS_LABELS[deal.status]}</Badge></small>
                  </span>
                  <span className="panel-list-meta"><span>{formatRelative(deal.updated_at)}</span></span>
                </Link>
              ))}
              {swaps.slice(0, 2).map((proposal) => (
                <Link key={`swap-${proposal.id}`} href={`/panel/swap/${proposal.id}`} className="panel-list-item">
                  <span className="panel-list-thumb panel-list-thumb-placeholder"><ArrowLeftRight size={17} /></span>
                  <span className="panel-list-main">
                    <strong>{proposal.initiator_brand} ↔ {proposal.receiver_brand}</strong>
                    <span>{proposal.receiver_id === user.id ? "Propozycja do Ciebie" : "Twoja propozycja"}</span>
                    <small><Badge tone={SWAP_TONE[proposal.status] || "neutral"}>{SWAP_STATUS_LABELS[proposal.status]}</Badge></small>
                  </span>
                  <span className="panel-list-meta"><span>{formatRelative(proposal.updated_at)}</span></span>
                </Link>
              ))}
              {!deals.length && !swaps.length ? (
                <div className="panel-empty">
                  <span>Brak aktywnych negocjacji i propozycji zamiany.</span>
                </div>
              ) : null}
            </div>
          </section>

          <section className="panel-card">
            <div className="panel-card-head">
              <div><h2>Powiadomienia</h2><p>{stats.unread_notifications} nieprzeczytanych</p></div>
              <Link href="/panel/powiadomienia" className="icon-button" aria-label="Wszystkie powiadomienia"><Bell size={15} /></Link>
            </div>
            {notifications.length ? (
              <div className="panel-list panel-card-body-flush">
                {notifications.slice(0, 3).map((notification) => (
                  <Link key={notification.id} href={notification.link || "/panel/powiadomienia"} className="panel-list-item">
                    {!notification.read_at ? <span className="notification-unread-dot" /> : null}
                    <span className="panel-list-main">
                      <strong>{notification.title}</strong>
                      <span>{truncate(notification.body, 75)}</span>
                      <small>{formatRelative(notification.created_at)}</small>
                    </span>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="panel-empty"><span>Brak powiadomień.</span></div>
            )}
          </section>

          {savedSearches.length ? (
            <section className="panel-card">
              <div className="panel-card-head">
                <div><h2>Zapisane szukania</h2></div>
                <Link href="/panel/zapisane-wyszukiwania" className="icon-button" aria-label="Zapisane wyszukiwania"><Bookmark size={15} /></Link>
              </div>
              <div className="panel-list panel-card-body-flush">
                {savedSearches.slice(0, 2).map((search) => (
                  <Link key={search.id} href="/panel/zapisane-wyszukiwania" className="panel-list-item">
                    <span className="panel-list-thumb panel-list-thumb-placeholder"><Search size={15} /></span>
                    <span className="panel-list-main">
                      <strong>{search.name}</strong>
                      <span>{search.notify ? "Powiadomienia włączone" : "Powiadomienia wyłączone"}</span>
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          ) : (
            <section className="panel-cta-banner">
              <div>
                <h3>Szukasz konkretnego auta?</h3>
                <p>Zapisz wyszukiwanie i wróć do niego albo włącz powiadomienia o nowych ofertach.</p>
              </div>
              <Link href="/samochody" className="btn btn-dark btn-sm"><Search size={14} /> Do katalogu</Link>
            </section>
          )}

          {stats.incoming_swaps > 0 ? (
            <Link href="/panel/swap" className="panel-cta-banner">
              <div>
                <h3><ArrowLeftRight size={16} /> Masz {stats.incoming_swaps} propozycji zamiany</h3>
                <p>Sprawdź warunki i odpowiedz w panelu Swap.</p>
              </div>
              <ArrowRight size={17} />
            </Link>
          ) : null}

          {stats.average_proof != null && stats.average_proof < 100 ? (
            <section className="panel-cta-banner">
              <div>
                <h3><ShieldCheck size={16} /> Proof jest uzupełniony w {stats.average_proof}%</h3>
                <p>Dodaj kolejne etapy, aby kupujący zobaczył więcej materiałów.</p>
              </div>
              <Link href="/panel/proof" className="btn btn-dark btn-sm">Uzupełnij</Link>
            </section>
          ) : null}

          <section className="panel-card">
            <div className="panel-list-item" style={{ border: 0 }}>
              <span className="panel-list-main">
                <strong>Ulubione i obserwowane auta</strong>
                <span>Twoje zapisane ogłoszenia</span>
              </span>
              <Link href="/panel/ulubione" className="icon-button" aria-label="Ulubione"><Heart size={15} /></Link>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
