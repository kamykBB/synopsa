// Dostęp do plików danych. Dwa tryby:
//   "fs"    – File System Access API (Edge/Chrome): odczyt i zapis bezpośrednio w folderze projektu (data/*.json),
//   "fetch" – tylko odczyt przez HTTP; „zapis” pobiera plik JSON (do wrzucenia do data/ ręcznie).
// Nic nie jest wysyłane w sieć: wszystko dzieje się w przeglądarce.

const DB = "synopsa-editor";
const STORE = "handles";

function idb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function idbGet(key) {
  const db = await idb();
  return new Promise((resolve) => { const r = db.transaction(STORE).objectStore(STORE).get(key); r.onsuccess = () => resolve(r.result); r.onerror = () => resolve(undefined); });
}
async function idbSet(key, value) {
  const db = await idb();
  return new Promise((resolve) => { const tx = db.transaction(STORE, "readwrite"); tx.objectStore(STORE).put(value, key); tx.oncomplete = () => resolve(); tx.onerror = () => resolve(); });
}

export const canUseFs = () => typeof window.showDirectoryPicker === "function";

/** Znajduje katalog data/ w wybranym folderze (można wskazać katalog projektu albo sam data/). */
async function resolveDataDir(handle) {
  try { await handle.getFileHandle("timeline.json"); return handle; } catch { /* nie jest to data/ */ }
  try { return await handle.getDirectoryHandle("data"); } catch { /* brak data/ */ }
  throw new Error("W wybranym folderze nie ma katalogu data/ ani pliku timeline.json. Wskaż folder projektu (sklonowane repozytorium).");
}

async function subdir(dir, parts, create) {
  let cur = dir;
  for (const p of parts) cur = await cur.getDirectoryHandle(p, { create });
  return cur;
}

function fsStore(dir, name) {
  return {
    mode: "fs", label: `folder: ${name}`,
    async readText(rel) {
      const parts = rel.split("/");
      const d = await subdir(dir, parts.slice(0, -1), false);
      return (await (await d.getFileHandle(parts.at(-1))).getFile()).text();
    },
    async writeText(rel, text) {
      const parts = rel.split("/");
      const d = await subdir(dir, parts.slice(0, -1), true);
      const w = await (await d.getFileHandle(parts.at(-1), { create: true })).createWritable();
      await w.write(text);
      await w.close();
    },
  };
}

function fetchStore() {
  return {
    mode: "fetch", label: "tryb tylko do odczytu (zapis = pobranie pliku)",
    async readText(rel) {
      // Adres liczony względem tego modułu (editor/), nie strony: działa też na GitHub Pages w podkatalogu.
      const res = await fetch(new URL(`../data/${rel}?_=${Date.now()}`, import.meta.url));
      if (!res.ok) throw new Error(`Nie udało się wczytać ${rel}: HTTP ${res.status}`);
      return res.text();
    },
    async writeText(rel, text) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([text], { type: "application/json;charset=utf-8" }));
      a.download = rel.split("/").at(-1);
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    },
  };
}

/** Wybór folderu projektu przez użytkownika (wymaga gestu, np. kliknięcia). */
export async function pickFolder() {
  const handle = await window.showDirectoryPicker({ mode: "readwrite", id: "synopsa-project" });
  const dir = await resolveDataDir(handle);
  await idbSet("project", handle);
  return fsStore(dir, handle.name);
}

/** Próba odtworzenia poprzednio wybranego folderu (bez okna wyboru, o ile przeglądarka pamięta zgodę). */
export async function restoreFolder({ ask = false } = {}) {
  if (!canUseFs()) return null;
  const handle = await idbGet("project");
  if (!handle) return null;
  let perm = await handle.queryPermission({ mode: "readwrite" });
  if (perm !== "granted" && ask) perm = await handle.requestPermission({ mode: "readwrite" });
  if (perm !== "granted") return { needsPermission: true, name: handle.name };
  return fsStore(await resolveDataDir(handle), handle.name);
}

export const fetchOnly = fetchStore;
