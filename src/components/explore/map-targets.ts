/** A 44px pointer target follows the WCAG enhanced target-size recommendation. */
export const MAP_TARGET_SIZE = 44;
const TARGET_SPACING = MAP_TARGET_SIZE + 4;

export interface ProjectedLocation<T> {
  x: number;
  y: number;
  item: T;
}

export interface LocationCluster<T> {
  x: number;
  y: number;
  items: T[];
}

/**
 * Group overlapping targets in screen pixels, not geographic degrees.
 * The visible count is a chooser for every campus in the group, not an
 * approximate location to which we silently route the user.
 */
export function clusterLocations<T>(locations: readonly ProjectedLocation<T>[]): LocationCluster<T>[] {
  const clusters: LocationCluster<T>[] = locations.map(({ x, y, item }) => ({ x, y, items: [item] }));
  // Merge closest centers first and recalculate the weighted center after each merge.
  // End only when every pair of remaining target centers has sufficient separation.
  for (;;) {
    let pair: [number, number] | null = null;
    let closest = TARGET_SPACING ** 2;
    for (let i = 0; i < clusters.length; i++) {
      for (let j = i + 1; j < clusters.length; j++) {
        const dx = clusters[i].x - clusters[j].x;
        const dy = clusters[i].y - clusters[j].y;
        const distance = dx * dx + dy * dy;
        if (distance < closest) {
          closest = distance;
          pair = [i, j];
        }
      }
    }
    if (!pair) return clusters;
    const [i, j] = pair;
    const a = clusters[i];
    const b = clusters[j];
    const total = a.items.length + b.items.length;
    clusters[i] = {
      x: (a.x * a.items.length + b.x * b.items.length) / total,
      y: (a.y * a.items.length + b.y * b.items.length) / total,
      items: [...a.items, ...b.items],
    };
    clusters.splice(j, 1);
  }
}
