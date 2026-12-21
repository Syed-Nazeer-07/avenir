"use client";

import React, { useEffect, useRef } from "react";
import L from "leaflet";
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

    group.clearLayers();

    for (const pt of points) {
      const { university, countryName, matchingProgramsCount, lowestTuitionLabel } = pt;
      const isSelected = university.id === selectedUniversityId;

      const icon = L.divIcon({
        className: "avenir-map-pin",
        html: `<div style="width:${isSelected ? 18 : 13}px;height:${isSelected ? 18 : 13}px;border-radius:9999px;background:${isSelected ? "#8A263F" : "#221C25"};border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(24,24,24,0.35);"></div>`,
        iconSize: [isSelected ? 18 : 13, isSelected ? 18 : 13],
        iconAnchor: [isSelected ? 9 : 6, isSelected ? 9 : 6],
      });

      const marker = L.marker([university.latitude, university.longitude], {
        icon,
        title: university.name,
        alt: `${university.name}, ${university.city}`,
      });

      marker.bindTooltip(
        `<div style="font-family:sans-serif;font-size:12px;line-height:1.35">
          <strong>${university.shortName}</strong> · ${countryName}<br/>
          <span>${matchingProgramsCount} matching · ${lowestTuitionLabel}</span>
        </div>`,
        { direction: "top", offset: [0, -8] },
      );

      marker.on("click", () => {
        onSelectUniversityRef.current(university.id);
      });

      marker.addTo(group);
    }

    if (selectedUniversityId) {
      const selected = points.find((p) => p.university.id === selectedUniversityId);
      if (selected) {
        map.panTo([selected.university.latitude, selected.university.longitude], {
          animate: true,
        });
      }
    }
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
