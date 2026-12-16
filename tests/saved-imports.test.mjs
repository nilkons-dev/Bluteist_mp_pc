// Imported playlists (a Spotify link, a CSV, a pasted list) are kept for the Your Library list.
import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath, pathToFileURL } from "node:url";
import path from "node:path";
import fs from "node:fs";
import os from "node:os";

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "saved-imports-")), "saved-imports.mjs");
await build({ entryPoints: [path.join(root, "src/lib/savedImports.ts")], bundle: true, format: "esm", platform: "node", outfile: out, logLevel: "silent" });

const data = new Map();
globalThis.localStorage = {
  getItem: (k) => (data.has(k) ? data.get(k) : null),
  setItem: (k, v) => void data.set(k, String(v)),
  removeItem: (k) => void data.delete(k),
};
const { useSavedImports, importKey } = await import(pathToFileURL(out).href);

const songs = [{ title: "Loser", artist: "Tame Impala", duration: 0 }];

test("an import is kept, newest first, and importing it again refreshes it instead of doubling it", () => {
  const s = useSavedImports.getState();
  const a = s.add({ name: "Road trip", songs, total: 1 }, true);
  const b = useSavedImports.getState().add({ name: "Gym", songs, total: 1 }, false);
  assert.notEqual(a, b);
  assert.deepEqual(useSavedImports.getState().items.map((i) => i.name), ["Gym", "Road trip"]);
  const again = useSavedImports.getState().add({ name: " road trip ", songs, total: 1 }, true);
  assert.equal(again, a);
  assert.equal(useSavedImports.getState().items.length, 2);
  assert.equal(useSavedImports.getState().items[0].id, a);
});

test("an import survives a restart and can be removed", () => {
  assert.ok(data.get("blutheist-saved-imports")?.includes("road trip"));
  const id = useSavedImports.getState().items[0].id;
  useSavedImports.getState().remove(id);
  assert.equal(useSavedImports.getState().items.some((i) => i.id === id), false);
  assert.ok(!data.get("blutheist-saved-imports").includes("road trip"));
});

test("the id depends on name, size and source only", () => {
  assert.equal(importKey("A", 3, true), importKey(" a ", 3, true));
  assert.notEqual(importKey("A", 3, true), importKey("A", 3, false));
  assert.notEqual(importKey("A", 3, true), importKey("A", 4, true));
});
