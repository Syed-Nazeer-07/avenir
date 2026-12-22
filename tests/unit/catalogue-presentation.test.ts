import { describe, expect, it } from "vitest";
import { clusterLocations, MAP_TARGET_SIZE } from "@/components/explore/map-targets";
import { firstCampusPhotoProgramIds, type DiscoverProgram } from "@/components/discover/discover-types";

describe("Map marker accessibility", () => {
  it("merges overlapping targets and preserves every selectable university", () => {
    const clusters = clusterLocations([
      { x: 0, y: 0, item: "Oxford" },
      { x: 12, y: 8, item: "Cambridge" },
      { x: 120, y: 0, item: "Edinburgh" },
      { x: 120, y: 0, item: "Glasgow" },
    ]);
    expect(clusters).toHaveLength(2);
    expect(clusters.flatMap((c) => c.items).sort()).toEqual(["Cambridge", "Edinburgh", "Glasgow", "Oxford"]);
    expect(MAP_TARGET_SIZE).toBeGreaterThanOrEqual(44);
  });

  it("keeps nearby but non-overlapping targets independent and splits groups after zooming", () => {
    const locations = [{ x: 50, y: 50, item: "Vienna" }, { x: 65, y: 50, item: "TU Wien" }];
    expect(clusterLocations(locations)).toHaveLength(1);
    expect(clusterLocations(locations.map(p => ({ ...p, x: p.x * 4 })))).toHaveLength(2);
    expect(clusterLocations([])).toEqual([]);
  });

  it("keeps all resulting targets separated, even in dense chains", () => {
    const locations = Array.from({ length: 60 }, (_, i) => ({ x: i % 5 * 15, y: Math.floor(i / 5) * 15, item: i }));
    const clusters = clusterLocations(locations);
    expect(clusters.flatMap(c => c.items).sort((a,b) => a-b)).toEqual(locations.map(p => p.item));
    for (let i = 0; i < clusters.length; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        expect(Math.hypot(clusters[i].x - clusters[j].x, clusters[i].y - clusters[j].y)).toBeGreaterThanOrEqual(MAP_TARGET_SIZE);
      }
    }
  });
});

describe("Discover campus photo deduplication", () => {
  const item = (id: string, src: string) => ({ program: { id }, university: { heroImage: src } }) as DiscoverProgram;
  it("shows each genuine campus image once, in the current sort order", () => {
    const programs = [item("1","/vienna.jpg"),item("2","/tuwien.jpg"),item("3","/tuwien.jpg"),item("4","/vienna.jpg"),item("5","")];
    expect([...firstCampusPhotoProgramIds(programs)]).toEqual(["1","2"]);
    expect([...firstCampusPhotoProgramIds(programs.slice(2))]).toEqual(["3","4"]);
    expect(programs).toHaveLength(5);
  });
});
