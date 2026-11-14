import type { CSSProperties } from "react";
import type { VehicleCategory } from "@/lib/constants";
import { VEHICLE_TYPE_ICON } from "@/lib/vehicle-icons";

export function VehicleTypeIcon({
  category,
  className = "",
}: {
  category: VehicleCategory;
  className?: string;
}) {
  const src = VEHICLE_TYPE_ICON[category];
  if (!src) return null;

  return (
    <span
      aria-hidden="true"
      className={`vehicle-type-icon${className ? ` ${className}` : ""}`}
      style={
        {
          WebkitMaskImage: `url("${src}")`,
          maskImage: `url("${src}")`,
        } as CSSProperties
      }
    />
  );
}
