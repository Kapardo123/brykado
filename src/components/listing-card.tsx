import Link from "next/link";
import {
  ArrowLeftRight,
  BadgeCheck,
  CalendarDays,
  Fuel,
  Gauge,
  HandCoins,
  MapPin,
  Settings2,
  ShieldCheck,
  Zap,
} from "lucide-react";
import { FavoriteButton } from "@/components/favorite-button";
import { Badge } from "@/components/ui/badge";
import {
  BODY_LABEL,
  FUEL_LABEL,
  TRANSMISSION_LABEL,
} from "@/lib/constants";
import { formatMileage, formatPrice, formatRelative, truncate } from "@/lib/format";
import type { Listing } from "@/lib/types";

export function ListingCard({
  listing,
  priority = false,
}: {
  listing: Listing;
  priority?: boolean;
}) {
  const title = `${listing.brand} ${listing.model}`;
  const subtitle = [listing.generation, listing.version].filter(Boolean).join(" · ");
  const isBusiness = Boolean(listing.business_name);

  return (
    <article className="car-card">
      <div className="car-card-media">
        <Link href={`/samochody/${listing.slug}`} className="car-card-image-link" aria-label={`${title}, ${formatPrice(listing.price)}`}>
          {listing.primary_image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={listing.primary_image}
              alt={`${title} — zdjęcie główne`}
              loading={priority ? "eager" : "lazy"}
              fetchPriority={priority ? "high" : "auto"}
              width={640}
              height={420}
            />
          ) : (
            <div className="car-card-placeholder">
              <span>{listing.brand}</span>
            </div>
          )}
        </Link>
        <div className="car-card-badges">
          {listing.deal_enabled === 1 ? (
            <Badge tone="deal">
              <HandCoins size={11} /> Można negocjować
            </Badge>
          ) : null}
          {listing.proof_media_count && listing.proof_media_count > 0 ? (
            <Badge tone="proof">
              <ShieldCheck size={11} /> Brykado Proof
            </Badge>
          ) : null}
          {listing.swap_available === 1 ? (
            <Badge tone="swap">
              <ArrowLeftRight size={11} /> Możliwa zamiana
            </Badge>
          ) : null}
          {listing.is_demo === 1 ? <Badge tone="warning">Demo</Badge> : null}
        </div>
        <div className="car-card-favorite">
          <FavoriteButton listingId={listing.id} initial={listing.is_favorite === 1} />
        </div>
        {listing.image_count && listing.image_count > 1 ? (
          <span className="car-card-photo-count">{listing.image_count} zdjęć</span>
        ) : null}
      </div>
      <div className="car-card-body">
        <div className="car-card-kicker">
          <span>{formatRelative(listing.published_at)}</span>
          {listing.is_featured === 1 ? <Badge tone="mint">Wyróżnione</Badge> : null}
        </div>
        <h3 className="car-card-title">
          <Link href={`/samochody/${listing.slug}`}>{title}</Link>
        </h3>
        <p className="car-card-subtitle">{subtitle || BODY_LABEL[listing.body_type || ""] || "Sprawdzone ogłoszenie"}</p>
        <div className="car-card-specs">
          <span>
            <CalendarDays size={13} /> {listing.year}
          </span>
          <span>
            <Gauge size={13} /> {formatMileage(listing.mileage)}
          </span>
          <span>
            <Fuel size={13} /> {FUEL_LABEL[listing.fuel] || listing.fuel}
          </span>
          <span>
            <Settings2 size={13} /> {TRANSMISSION_LABEL[listing.transmission] || listing.transmission}
          </span>
          {listing.power_hp ? (
            <span>
              <Zap size={13} /> {listing.power_hp} KM
            </span>
          ) : null}
          {listing.engine_cc ? <span>{listing.engine_cc} cm³</span> : null}
        </div>
        <div className="car-card-price-row">
          <strong className="car-card-price">{formatPrice(listing.price)}</strong>
          {listing.deal_enabled === 1 && listing.price ? (
            <span className="car-card-deal-note">cena do negocjacji</span>
          ) : null}
        </div>
        <div className="car-card-foot">
          <span className="car-card-seller">
            {isBusiness ? <BadgeCheck size={13} /> : null}
            {listing.business_name || listing.seller_name || "Sprzedawca"}
          </span>
          <span className="car-card-location">
            <MapPin size={12} /> {listing.location_city}
          </span>
        </div>
        {listing.description ? (
          <p className="car-card-desc">{truncate(listing.description, 88)}</p>
        ) : null}
      </div>
    </article>
  );
}
