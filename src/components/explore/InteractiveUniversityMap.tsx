"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
import { clusterLocations, MAP_TARGET_SIZE } from "./map-targets";
import "leaflet/dist/leaflet.css";
import type { UniversityRecord } from "@/types/domain";

export interface ExploreMapPoint {
  university: UniversityRecord;
  countryName: string;
  matchingProgramsCount: number;
  lowestTuitionLabel: string;
}

export default function InteractiveUniversityMap({
  points,
  selectedUniversityId,
  onSelectUniversity,
  onTileWarning,
  onAutoFallback,
}: {
  points: ExploreMapPoint[];
  selectedUniversityId: string | null;
  onSelectUniversity: (id: string) => void;
  onTileWarning?: () => void;
  onAutoFallback?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const warnedRef = useRef(false);
  const fallbackTriggeredRef = useRef(false);
  const loadedTilesRef = useRef(0);
  const failedTilesRef = useRef(0);
  const onTileWarningRef = useRef(onTileWarning);
  const onAutoFallbackRef = useRef(onAutoFallback);
  const onSelectUniversityRef = useRef(onSelectUniversity);

  useEffect(() => {
    onTileWarningRef.current = onTileWarning;
    onAutoFallbackRef.current = onAutoFallback;
    onSelectUniversityRef.current = onSelectUniversity;
  }, [onTileWarning, onAutoFallback, onSelectUniversity]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    loadedTilesRef.current = 0;
    failedTilesRef.current = 0;
    warnedRef.current = false;
    fallbackTriggeredRef.current = false;

    const map = L.map(el, {
      center: [34, 10],
      zoom: 2,
      minZoom: 2,
      maxZoom: 14,
      scrollWheelZoom: true,
      wheelDebounceTime: 40,
      attributionControl: true,
    });

    el.dataset.zoom = String(map.getZoom());
    map.on("zoomend", () => { el.dataset.zoom = String(map.getZoom()); });

    const tileLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
    });

    const triggerFallbackIfBlocked = () => {
      if (fallbackTriggeredRef.current) return;
      if (loadedTilesRef.current === 0 && failedTilesRef.current >= 2) {
        fallbackTriggeredRef.current = true;
        onAutoFallbackRef.current?.();
      }
    };

    tileLayer.on("tileload", () => {
      loadedTilesRef.current += 1;
    });

    tileLayer.on("tileerror", () => {
      failedTilesRef.current += 1;
      if (!warnedRef.current) {
        warnedRef.current = true;
        onTileWarningRef.current?.();
      }
      triggerFallbackIfBlocked();
    });

    tileLayer.addTo(map);

    const safetyTimer = window.setTimeout(() => {
      if (!fallbackTriggeredRef.current && loadedTilesRef.current === 0 && failedTilesRef.current > 0) {
        fallbackTriggeredRef.current = true;
        onAutoFallbackRef.current?.();
      }
    }, 2500);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      window.clearTimeout(safetyTimer);
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    function drawMarkers() {
      // Screen-space grouping keeps hit targets separate at every zoom level.
      if (!map || !group) return;
      group.clearLayers();
      const clusters = clusterLocations(points.map((item) => {
        const projected = map.latLngToContainerPoint([item.university.latitude, item.university.longitude]);
        return { x: projected.x, y: projected.y, item };
      }));

      for (const cluster of clusters) {
        const items = cluster.items;
        const count = items.length;
        const first = items[0];
        const isSelected = items.some((pt) => pt.university.id === selectedUniversityId);
        const position = count === 1
          ? L.latLng(first.university.latitude, first.university.longitude)
          : map.containerPointToLatLng([cluster.x, cluster.y]);
        const label = count === 1 ? `Select ${first.university.name}` : `Choose from ${count} nearby universities`;
        const icon = L.divIcon({
          className: "avenir-map-pin",
          html: `<span class="avenir-map-dot${isSelected ? " is-selected" : ""}${count > 1 ? " is-cluster" : ""}">${count > 1 ? count : ""}</span>`,
          iconSize: [MAP_TARGET_SIZE, MAP_TARGET_SIZE],
          iconAnchor: [MAP_TARGET_SIZE / 2, MAP_TARGET_SIZE / 2],
        });

        const marker = L.marker(position, {
          icon,
          title: label,
          alt: label,
          keyboard: true,
          zIndexOffset: isSelected ? 100 : 0,
        });

        const tooltip = document.createElement("div");
        if (count === 1) {
          const name = document.createElement("strong");
          name.textContent = first.university.shortName + " · " + first.countryName;
          const details = document.createElement("div");
          details.textContent = `${first.matchingProgramsCount} matching · ${first.lowestTuitionLabel}`;
          tooltip.append(name, details);
        } else {
          tooltip.textContent = `${count} nearby universities — select to view`;
        }
        marker.bindTooltip(tooltip, { direction: "top", offset: [0, -18] });

        marker.on("click", () => {
          if (count === 1) {
            map.closePopup();
            onSelectUniversityRef.current(first.university.id);
            return;
          }

          const list = document.createElement("div");
          list.className = "avenir-map-options";
          const heading = document.createElement("strong");
          heading.textContent = `Choose a university (${count})`;
          list.append(heading);
          const scrollList = document.createElement("div");
          scrollList.className = "avenir-map-option-list";
          for (const pt of [...items].sort((a, b) => a.university.name.localeCompare(b.university.name))) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "avenir-map-option";
            const name = document.createElement("span");
            name.textContent = pt.university.name;
            const detail = document.createElement("small");
            detail.textContent = `${pt.university.city} · ${pt.matchingProgramsCount} programs`;
            button.append(name, detail);
            button.addEventListener("click", () => {
              map.closePopup();
              onSelectUniversityRef.current(pt.university.id);
            });
            scrollList.append(button);
          }
          list.append(scrollList);
          if (map.getZoom() < map.getMaxZoom()) {
            const zoom = document.createElement("button");
            zoom.type = "button";
            zoom.className = "avenir-map-zoom-option";
            zoom.textContent = "Zoom in";
            zoom.addEventListener("click", () => {
              map.closePopup();
              map.setView(position, Math.min(map.getZoom() + 2, map.getMaxZoom()));
            });
            list.append(zoom);
          }
          L.DomEvent.disableClickPropagation(list);
          L.DomEvent.disableScrollPropagation(list);
          L.popup({ maxWidth: 300, minWidth: 210, closeButton: true })
            .setLatLng(position)
            .setContent(list)
            .openOn(map);
          scrollList.querySelector("button")?.focus({ preventScroll: true });
        });
        marker.addTo(group);
        const element = marker.getElement();
        element?.setAttribute("aria-label", label);
        element?.setAttribute("data-map-target", count > 1 ? "cluster" : "university");
        element?.addEventListener("keydown", (event) => {
          if (event.key === " ") {
            event.preventDefault();
            marker.fire("click");
          }
        });
      }
    }

    map.closePopup();
    drawMarkers();
    map.on("zoomend", drawMarkers);

    if (selectedUniversityId) {
      const selected = points.find((p) => p.university.id === selectedUniversityId);
      if (selected) {
        map.panTo([selected.university.latitude, selected.university.longitude], {
          animate: true,
        });
      }
    }
    return () => { map.off("zoomend", drawMarkers); };
  }, [points, selectedUniversityId]);

  return (
    <div
      ref={containerRef}
      data-testid="leaflet-explore-map"
      aria-label="Interactive university world map"
      className="h-[460px] w-full rounded-xl border border-[#DDD8DF] bg-[#F0EDF1] z-0 overscroll-contain"
    />
  );
}
