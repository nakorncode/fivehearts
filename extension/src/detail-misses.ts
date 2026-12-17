// Songs that YouTube Music gave no title for, remembered in page memory only. A reload asks again at once.

// A song that was missed is not asked for again within this window.
export const MISS_WINDOW_MS = 24 * 60 * 60 * 1000;

export type MissTracker = {
  // Returns the ids that were not missed within the window, in the order given.
  due: (ids: string[]) => string[];
  // Records the ids as missed now.
  note: (ids: string[]) => void;
};

export function createMissTracker(now: () => number = Date.now): MissTracker {
  const missed = new Map<string, number>();
  return {
    due: (ids) => {
      const time = now();
      return ids.filter((id) => {
        const at = missed.get(id);
        return at === undefined || time - at >= MISS_WINDOW_MS;
      });
    },
    note: (ids) => {
      const time = now();
      for (const id of ids) {
        missed.set(id, time);
      }
    },
  };
}
