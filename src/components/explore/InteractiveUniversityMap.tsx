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
}: {
  points: ExploreMapPoint[];
  selectedUniversityId: string | null;
  onSelectUniversity: (id: string) => void;
  onTileWarning?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerGroupRef = useRef<L.LayerGroup | null>(null);
  const warnedRef = useRef(false);
  const onTileWarningRef = useRef(onTileWarning);
  const onSelectUniversityRef = useRef(onSelectUniversity);

  useEffect(() => {
    onTileWarningRef.current = onTileWarning;
    onSelectUniversityRef.current = onSelectUniversity;
  }, [onTileWarning, onSelectUniversity]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [34, 10],
      zoom: 2,
      minZoom: 2,
      maxZoom: 14,
      scrollWheelZoom: false,
      attributionControl: true,
    });

    const tileLayer = L.tileLayer(
      "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      {
        maxZoom: 19,
        attribution:
          '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      },
    );

    tileLayer.on("tileerror", () => {
      if (!warnedRef.current) {
        warnedRef.current = true;
        onTileWarningRef.current?.();
      }
    });

    tileLayer.addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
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
        html: `<div style="width:${isSelected ? 18 : 13}px;height:${isSelected ? 18 : 13}px;border-radius:9999px;background:${isSelected ? "#B6A17A" : "#183D32"};border:2.5px solid #FFFFFF;box-shadow:0 2px 6px rgba(23,27,25,0.35);"></div>`,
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
      className="h-[460px] w-full rounded-lg border border-[#E2DFD7] bg-[#EFEDE7] z-0"
    />
  );
}
