import { MapPin } from "lucide-react";

function openStreetMapUrl(latitude: number, longitude: number): string {
  const deltaLng = 0.2;
  const deltaLat = 0.14;
  const bbox = [
    longitude - deltaLng,
    latitude - deltaLat,
    longitude + deltaLng,
    latitude + deltaLat,
  ]
    .map((value) => value.toFixed(5))
    .join(",");
  return `https://www.openstreetmap.org/export/embed.html?bbox=${encodeURIComponent(bbox)}&layer=mapnik`;
}

export function ListingMap({
  city,
  region,
  latitude,
  longitude,
  title,
}: {
  city: string;
  region?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  title: string;
}) {
  const hasCoordinates = latitude != null && longitude != null;
  const apiKey =
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_EMBED_API_KEY ||
    process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  const embedUrl =
    apiKey && hasCoordinates
      ? `https://www.google.com/maps/embed/v1/view?key=${encodeURIComponent(apiKey)}&center=${latitude},${longitude}&zoom=9&language=pl&region=PL`
      : !apiKey && hasCoordinates
        ? openStreetMapUrl(latitude, longitude)
        : null;
  const query = hasCoordinates
    ? `${latitude},${longitude}`
    : [city, region, "Polska"].filter(Boolean).join(", ");
  const externalUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
  const label = [city, region].filter(Boolean).join(", ");

  return (
    <div className="listing-map">
      <div className="listing-map-head">
        <span className="listing-map-icon"><MapPin size={16} /></span>
        <div>
          <strong>{label || "Polska"}</strong>
          <span>Lokalizacja ogłoszenia</span>
        </div>
      </div>
      <div className={`listing-map-frame${embedUrl ? "" : " listing-map-frame-empty"}`}>
        {embedUrl ? (
          <>
            <iframe
              src={embedUrl}
              title={title}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
            <span className="listing-map-pin" aria-hidden="true">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/brand/brykado-pin.png" alt="" width={52} height={52} />
              <span className="listing-map-pin-tail" />
            </span>
            <a
              href={externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="listing-map-hit"
              aria-label={`Otwórz lokalizację ${label || "w Polsce"} w Google Maps`}
            />
          </>
        ) : (
          <a
            href={externalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="listing-map-fallback"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/brand/brykado-pin.png" alt="" width={52} height={52} />
            <strong>{label || "Polska"}</strong>
            <span>Otwórz w Google Maps</span>
          </a>
        )}
      </div>
    </div>
  );
}
