/**
 * Playlists brought in from outside (a Spotify link, a CSV, a pasted list), kept so they stay in the Your Library
 * list after Blutheist closes. They hold the songs as the source listed them; each opens its matched page
 * (views/MatchedPlaylistView), where the songs are found on YouTube Music and "Save to library" turns it into a
 * regular playlist. Kept on this computer only.
 */
import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import type { ImportedPlaylist } from "../types";

export interface SavedImport extends ImportedPlaylist {
  id: string;
  fromSpotify: boolean;
  savedAt: number;
}

interface SavedImportsState {
  items: SavedImport[];
  /** Keeps an import and returns its id; the same playlist imported again refreshes its entry instead of doubling it. */
  add(playlist: ImportedPlaylist, fromSpotify: boolean): string;
  remove(id: string): void;
}

/** Quota or privacy errors must never break an import: the list just isn't kept. */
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

/** A short stable id for "this playlist from this source", so importing it twice finds the first. */
export function importKey(name: string, total: number, fromSpotify: boolean): string {
  const text = `${fromSpotify ? "s" : "l"}|${name.trim().toLowerCase()}|${total}`;
  let h = 5381;
  for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0;
  return `i${(h >>> 0).toString(36)}`;
}

export const useSavedImports = create<SavedImportsState>()(
  persist(
    (set, get) => ({
      items: [],
      add(playlist, fromSpotify) {
        const name = playlist.name.trim() || "Imported playlist";
        const id = importKey(name, playlist.total, fromSpotify);
        const item: SavedImport = { ...playlist, name, id, fromSpotify, savedAt: Date.now() };
        set({ items: [item, ...get().items.filter((i) => i.id !== id)] });
        return id;
      },
      remove(id) {
        set({ items: get().items.filter((i) => i.id !== id) });
      },
    }),
    { name: "blutheist-saved-imports", version: 1, storage: createJSONStorage(() => safeStorage) },
  ),
);
