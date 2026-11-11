import Link from "next/link";
import {
  ArrowUpRight,
  BadgeCheck,
  CarFront,
  MapPin,
} from "lucide-react";
import { FavoriteButton } from "@/components/favorite-button";
import {
  BODY_LABEL,
  CATEGORY_LABEL,
  FUEL_LABEL,
  TRANSMISSION_LABEL,
} from "@/lib/constants";
import { formatMileage, formatPrice, formatRelative } from "@/lib/format";
import type { Listing } from "@/lib/types";

export function ListingRowCard({
  listing,
  priority = false,
}: {
  listing: Listing;
  priority?: boolean;
}) {
  const title = `${listing.brand} ${listing.model}`;
  const category = CATEGORY_LABEL[listing.vehicle_category as keyof typeof CATEGORY_LABEL] || "Osobowe";
  const subtitle = [listing.generation, listing.version].filter(Boolean).join(" · ");
  const engine = [
    listing.power_hp ? `${listing.power_hp} KM` : null,
    listing.engine_cc ? `${listing.engine_cc.toLocaleString("pl-PL")} cm³` : null,
    listing.body_type ? BODY_LABEL[listing.body_type] || listing.body_type : null,
  ].filter(Boolean).join(" · ");
  const seller = listing.business_name || listing.seller_name || "Sprzedawca";
  const href = `/samochody/${listing.slug}`;
  const isTrailer = listing.vehicle_category === "trailer";
  const isWorkingMachine =
    listing.vehicle_category === "agricultural" ||
    listing.vehicle_category === "construction";
  const usageLabel = isWorkingMachine ? "Motogodziny" : isTrailer ? "DMC" : "Przebieg";
  const usageValue = isWorkingMachine
    ? listing.operating_hours != null
      ? `${listing.operating_hours.toLocaleString("pl-PL")} mth`
      : "—"
    : isTrailer
      ? listing.gross_weight_kg != null
        ? `${listing.gross_weight_kg.toLocaleString("pl-PL")} kg`
        : "—"
      : formatMileage(listing.mileage);

  return (
    <article className="listing-row-card">
      <div className="listing-row-media">
        <Link href={href} className="listing-row-image" aria-label={`${title}, ${formatPrice(listing.price)}`}>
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
            <span className="listing-row-placeholder">
              <CarFront size={28} />
              <span>Brak zdjęcia</span>
            </span>
          )}
        </Link>
        <div className="listing-row-favorite">
          <FavoriteButton listingId={listing.id} initial={listing.is_favorite === 1} />
        </div>
        {listing.image_count && listing.image_count > 1 ? (
          <span className="listing-row-photo-count">{listing.image_count} zdjęć</span>
        ) : null}
      </div>

      <div className="listing-row-main">
        <div className="listing-row-kicker">
          <span>{formatRelative(listing.published_at)}</span>
          {listing.is_featured === 1 ? <span className="listing-row-featured">Wyróżnione</span> : null}
        </div>

        <h3 className="listing-row-title">
          <Link href={href}>{title}</Link>
        </h3>
        {subtitle || engine ? (
          <p className="listing-row-subline">
            {[category, subtitle, engine].filter(Boolean).join(" · ")}
          </p>
        ) : null}

        <div className="listing-row-tags">
          {listing.deal_enabled === 1 ? (
            <span className="listing-row-tag listing-row-tag-deal" title="Można negocjować przez Brykado Deal">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/icons/deal.svg" alt="" width={13} height={13} className="listing-row-tag-icon" /> Deal
            </span>
          ) : null}
          {listing.proof_media_count && listing.proof_media_count > 0 ? (
            <span className="listing-row-tag listing-row-tag-proof" title="Dokumentacja Brykado Proof">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/icons/proof.svg" alt="" width={13} height={13} className="listing-row-tag-icon" /> Proof
            </span>
          ) : null}
          {listing.swap_available === 1 ? (
            <span className="listing-row-tag listing-row-tag-swap" title="Możliwa zamiana">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/icons/swap.svg" alt="" width={13} height={13} className="listing-row-tag-icon" /> Swap
            </span>
          ) : null}
        </div>

        <div className="listing-row-specs">
          <span><small>Rok</small><strong>{listing.year}</strong></span>
          <span><small>{usageLabel}</small><strong>{usageValue}</strong></span>
          {!isTrailer ? <span><small>Paliwo</small><strong>{FUEL_LABEL[listing.fuel] || listing.fuel}</strong></span> : null}
          {!isTrailer ? <span><small>Skrzynia</small><strong>{TRANSMISSION_LABEL[listing.transmission] || listing.transmission}</strong></span> : null}
        </div>

        <div className="listing-row-meta">
          <span><MapPin size={14} /> {listing.location_city}</span>
          <span>
            {listing.business_name ? <BadgeCheck size={14} /> : null}
            {seller}
          </span>
        </div>
      </div>

      <div className="listing-row-side">
        <div className="listing-row-price-block">
          <strong className="listing-row-price">{formatPrice(listing.price)}</strong>
        </div>
        <Link href={href} className="listing-row-cta">
          Zobacz ogłoszenie <ArrowUpRight size={15} />
        </Link>
      </div>
    </article>
  );
}
