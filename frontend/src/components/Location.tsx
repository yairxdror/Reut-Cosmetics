"use client";

import { useMemo, useRef } from "react";
import { useLanguage } from "@/context/LanguageContext";
import { WazeIcon } from "@/components/icons";
import Editable from "@/components/Editable";
import TieredTitle from "@/components/TieredTitle";
import { useIsNear } from "@/lib/nearViewport";

export default function Location() {
  const { t, getHebrewText } = useLanguage();
  const address = t("locationAddress");
  // What the map and Waze look up. Always the Hebrew address: Google places
  // the English spelling of the street in another neighbourhood.
  const mapAddress = getHebrewText("locationAddress");
  const sectionRef = useRef<HTMLElement>(null);
  // The map (a heavy Google embed) loads only as the visitor scrolls near it.
  const loadMap = useIsNear(sectionRef);

  // Derived via useMemo (keyed on the resolved, possibly admin-edited
  // address) rather than a module-level const, so editing the address
  // updates these links too instead of leaving them pointed at whatever
  // address was hardcoded at build time.
  const mapsEmbedSrc = useMemo(
    () => `https://www.google.com/maps?q=${encodeURIComponent(mapAddress)}&output=embed`,
    [mapAddress]
  );
  const wazeUrl = useMemo(
    () => `https://waze.com/ul?q=${encodeURIComponent(mapAddress)}&navigate=yes`,
    [mapAddress]
  );

  return (
    <section className="location-section" id="location" ref={sectionRef}>
      <TieredTitle contentKey="locationTitle" className="location-title" />
      <div className="location-content">
        <div className="location-map-wrap">
          {loadMap && (
            <iframe
              className="location-map"
              src={mapsEmbedSrc}
              title={t("locationTitle")}
              loading="eager"
              referrerPolicy="no-referrer-when-downgrade"
            />
          )}
        </div>
        <div className="location-info">
          <p className="location-address">
            <Editable contentKey="locationAddress">{address}</Editable>
          </p>
          <a className="btn btn-blue" href={wazeUrl} target="_blank" rel="noopener noreferrer">
            <WazeIcon size={18} />
            <Editable contentKey="wazeCta">{t("wazeCta")}</Editable>
          </a>
        </div>
      </div>
    </section>
  );
}
