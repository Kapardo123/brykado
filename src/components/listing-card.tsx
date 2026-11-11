import Link from "next/link";
import { ArrowUpRight, BadgeCheck, MapPin } from "lucide-react";
import { FavoriteButton } from "@/components/favorite-button";
import { Badge } from "@/components/ui/badge";
import {
  BODY_LABEL,
  CATEGORY_LABEL,
  FUEL_LABEL,
  TRANSMISSION_LABEL,
} from "@/lib/constants";
import { formatMileage, formatPrice, formatRelative } from "@/lib/format";
import type { Listing } from "@/lib/types";

export function ListingCard({
  listing,
  priority = false,
}: {
  listing: Listing;
  priority?: boolean;
}) {
  const title = `${listing.brand} ${listing.model}`;
  const category = CATEGORY_LABEL[listing.vehicle_category as keyof typeof CATEGORY_LABEL] || "Osobowe";
  const subtitle = [listing.generation, listing.version].filter(Boolean).join(" · ");
  const isBusiness = Boolean(listing.business_name);
  const isFeatured = listing.is_featured === 1;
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
  const hasTags =
    listing.deal_enabled === 1 ||
    Boolean(listing.proof_media_count) ||
    listing.swap_available === 1;
  const href = `/samochody/${listing.slug}`;

  return (
    <article className="car-card">
      <div className="car-card-media">
        <Link href={href} className="car-card-image-link" aria-label={`${title}, ${formatPrice(listing.price)}`}>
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
        {isFeatured && hasTags ? (
          <div className="car-tag-stack">
            {listing.deal_enabled === 1 ? (
            <span className="car-tag car-tag-deal" title="Można negocjować przez Brykado Deal">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/icons/deal.svg" alt="" width={12} height={12} /> Deal <small>/ negocjacje</small>
            </span>
          ) : null}
          {listing.proof_media_count && listing.proof_media_count > 0 ? (
            <span className="car-tag car-tag-proof" title="Dokumentacja Brykado Proof">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/icons/proof.svg" alt="" width={12} height={12} /> Proof <small>/ dokumentacja</small>
            </span>
          ) : null}
          {listing.swap_available === 1 ? (
            <span className="car-tag car-tag-swap" title="Możliwa zamiana">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/icons/swap.svg" alt="" width={12} height={12} /> Swap <small>/ zamiana</small>
            </span>
            ) : null}
          </div>
        ) : null}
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
          <Link href={href}>{title}</Link>
        </h3>
        <p className="car-card-subtitle">{[category, subtitle || BODY_LABEL[listing.body_type || ""]].filter(Boolean).join(" · ") || "Sprawdzone ogłoszenie"}</p>
        <p className="car-card-techline">
          {[listing.power_hp ? `${listing.power_hp} KM` : null, listing.engine_cc ? `${listing.engine_cc} cm³` : null, BODY_LABEL[listing.body_type || ""]].filter(Boolean).join(" · ")}
        </p>
        {!isFeatured && hasTags ? (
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
        ) : null}
        <div className="car-card-data">
          <span><small>Rok</small><strong>{listing.year}</strong></span>
          <span><small>{usageLabel}</small><strong>{usageValue}</strong></span>
          {!isTrailer ? <span><small>Paliwo</small><strong>{FUEL_LABEL[listing.fuel] || listing.fuel}</strong></span> : null}
          {!isTrailer ? <span><small>Skrzynia</small><strong>{TRANSMISSION_LABEL[listing.transmission] || listing.transmission}</strong></span> : null}
        </div>
        <div className="car-card-price-row">
          <strong className="car-card-price">{formatPrice(listing.price)}</strong>
          <Link href={href} className="car-card-open" aria-label={`Zobacz ${title}`}>
            Zobacz <ArrowUpRight size={14} />
          </Link>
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
      </div>
    </article>
  );
}
