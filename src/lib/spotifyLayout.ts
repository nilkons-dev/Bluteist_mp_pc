/**
 * How the connected Spotify account's playlists sit in Your Library: they all join it by themselves; which the
 * listener took out (they stay in Spotify's own page and can be added back), which are pinned (they stay on top,
 * like a pinned playlist of Blutheist's own) and the order the listener dragged the rest into. Kept on this computer
 * only, apart from the library store (which syncs and is backed up): the library never learns of these.
 */
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { arrange } from "./libraryOrder";

interface SpotifyLayoutState {
  /** ids of the pinned Spotify playlists */
  pinned: string[];
  /** the dragged order of the unpinned ones (ids Spotify no longer lists are ignored) */
  order: string[];
  /** ids the listener removed from Your Library (the playlist itself stays on Spotify) */
  hidden: string[];
  togglePin(id: string): void;
  /** Take a playlist out of Your Library; it is unpinned too, so adding it back starts it plain. */
  hide(id: string): void;
  /** Put a removed playlist back. */
  show(id: string): void;
  setOrder(ids: string[]): void;
}

/** Quota or privacy errors must never break the sidebar: the layout just isn't kept. */
const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value);
    } catch {
      /* not kept */
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch {
      /* nothing to remove */
    }
  },
};

/**
 * `ids` are the playlists as Spotify lists them. Pinned ones come first, in Spotify's order (like a library
 * playlist, a pinned row isn't dragged); `rest` are the others in the listener's dragged order, a playlist
 * the saved order doesn't know yet landing where it sits in Spotify's list.
 */
export function layoutSpotify(ids: readonly string[], pinned: readonly string[], order: readonly string[]): { pinned: string[]; rest: string[] } {
  const wanted = new Set(pinned);
  const unique = [...new Set(ids)];
  return {
    pinned: unique.filter((id) => wanted.has(id)),
    rest: arrange(unique.filter((id) => !wanted.has(id)), order),
  };
}

export const useSpotifyLayout = create<SpotifyLayoutState>()(
  persist(
    (set, get) => ({
      pinned: [],
      order: [],
      hidden: [],
      hide(id) {
        const { hidden, pinned } = get();
        set({ hidden: hidden.includes(id) ? hidden : [...hidden, id], pinned: pinned.filter((p) => p !== id) });
      },
      show(id) {
        set({ hidden: get().hidden.filter((h) => h !== id) });
      },
      togglePin(id) {
        const { pinned } = get();
        set({ pinned: pinned.includes(id) ? pinned.filter((p) => p !== id) : [...pinned, id] });
      },
      setOrder(ids) {
        set({ order: [...new Set(ids)] });
      },
    }),
    { name: "blutheist-spotify-layout", version: 1, storage: createJSONStorage(() => safeStorage) },
  ),
);
