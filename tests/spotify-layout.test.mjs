// How the connected Spotify account's playlists are pinned and ordered in Your Library.
import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "spotify-layout-")), "spotify-layout.mjs");
await build({ entryPoints: [path.join(root, "src/lib/spotifyLayout.ts")], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "silent" });

const data = new Map();
globalThis.localStorage = {
  getItem: (k) => (data.has(k) ? data.get(k) : null),
  setItem: (k, v) => void data.set(k, String(v)),
  removeItem: (k) => void data.delete(k),
};
const { layoutSpotify, useSpotifyLayout } = await import(pathToFileURL(out).href);

test("nothing saved: Spotify's own order, nothing pinned", () => {
  assert.deepEqual(layoutSpotify(["a", "b", "c"], [], []), { pinned: [], rest: ["a", "b", "c"] });
});

test("pinned playlists come first, in Spotify's order; the rest keep the dragged order", () => {
  const l = layoutSpotify(["a", "b", "c", "d"], ["d", "b"], ["c", "a"]);
  assert.deepEqual(l.pinned, ["b", "d"]);
  assert.deepEqual(l.rest, ["c", "a"]);
});

test("ids Spotify no longer lists are ignored; a new playlist lands where Spotify puts it", () => {
  const l = layoutSpotify(["a", "new", "b"], ["gone"], ["b", "a", "old"]);
  assert.deepEqual(l.pinned, []);
  assert.deepEqual(l.rest, ["b", "a", "new"]); // "new" follows "a", the one before it in Spotify's list
});

test("a duplicate id from Spotify shows once", () => {
  assert.deepEqual(layoutSpotify(["a", "a", "b"], [], []).rest, ["a", "b"]);
});

test("pin, unpin and order are kept, and survive a restart", () => {
  const s = useSpotifyLayout.getState();
  s.togglePin("a");
  useSpotifyLayout.getState().togglePin("b");
  useSpotifyLayout.getState().togglePin("a");
  useSpotifyLayout.getState().setOrder(["c", "b", "c"]);
  const now = useSpotifyLayout.getState();
  assert.deepEqual(now.pinned, ["b"]);
  assert.deepEqual(now.order, ["c", "b"]);
  const saved = JSON.parse(data.get("blutheist-spotify-layout"));
  assert.deepEqual(saved.state.pinned, ["b"]);
  assert.deepEqual(saved.state.order, ["c", "b"]);
  // an unpinned playlist is back among the rest ("a" is new to the saved order: first, as in Spotify's list)
  useSpotifyLayout.getState().togglePin("b");
  assert.deepEqual(layoutSpotify(["a", "b", "c"], useSpotifyLayout.getState().pinned, useSpotifyLayout.getState().order), { pinned: [], rest: ["a", "c", "b"] });
});

test("a removed playlist is hidden and unpinned, and comes back when added again", () => {
  const st = () => useSpotifyLayout.getState();
  st().togglePin("p1");
  assert.equal(st().pinned.includes("p1"), true);
  st().hide("p1");
  st().hide("p1");
  assert.deepEqual(st().hidden.filter((h) => h === "p1"), ["p1"]);
  assert.equal(st().pinned.includes("p1"), false);
  assert.equal(JSON.parse(data.get("blutheist-spotify-layout")).state.hidden.includes("p1"), true);
  st().show("p1");
  assert.equal(st().hidden.includes("p1"), false);
});
