// Versioned local checkpoint persistence. World and player records commit atomically.
export const SAVE_SCHEMA_VERSION = 1;
const DATABASE_NAME = "the-woods-unknown-predator-v4-test-saves";
const DATABASE_VERSION = 1;
const STORE_NAME = "saveRecords";

function checksumFor(kind, schemaVersion, generationId, updatedAt, data) {
  const source = JSON.stringify({ kind, schemaVersion, generationId, updatedAt, data });
  let hash = 0x811c9dc5;
  for (let index = 0; index < source.length; index += 1) {
    hash ^= source.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

function makeRecord(kind, key, generationId, updatedAt, data) {
  const safeData = JSON.parse(JSON.stringify(data));
  return {
    key,
    kind,
    schemaVersion: SAVE_SCHEMA_VERSION,
    generationId,
    updatedAt,
    checksum: checksumFor(kind, SAVE_SCHEMA_VERSION, generationId, updatedAt, safeData),
    data: safeData,
  };
}

function isValidRecord(record, kind, key) {
  if (!record || record.key !== key || record.kind !== kind
    || record.schemaVersion !== SAVE_SCHEMA_VERSION
    || typeof record.generationId !== "string"
    || !Number.isFinite(record.updatedAt)
    || !record.data || typeof record.data !== "object") return false;
  return record.checksum === checksumFor(record.kind, record.schemaVersion, record.generationId, record.updatedAt, record.data);
}

function isValidPair(records, suffix) {
  const world = records[`world:${suffix}`];
  const player = records[`player:${suffix}`];
  return isValidRecord(world, "world", `world:${suffix}`)
    && isValidRecord(player, "player", `player:${suffix}`)
    && world.generationId === player.generationId
    && world.updatedAt === player.updatedAt;
}

function openDatabase() {
  if (!globalThis.indexedDB) return Promise.reject(new Error("Toto zariadenie nepodporuje IndexedDB."));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION);
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "key" });
      }
    };
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
    request.onerror = () => reject(request.error ?? new Error("Databázu sa nepodarilo otvoriť."));
    request.onblocked = () => reject(new Error("Databázu blokuje iná otvorená karta hry."));
  });
}

function readAllRecords(database) {
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, "readonly");
    const request = transaction.objectStore(STORE_NAME).getAll();
    let records = [];
    request.onsuccess = () => { records = request.result ?? []; };
    request.onerror = () => reject(request.error ?? new Error("Uloženie sa nepodarilo prečítať."));
    transaction.oncomplete = () => resolve(Object.fromEntries(records.map((record) => [record.key, record])));
    transaction.onerror = () => reject(transaction.error ?? new Error("Čítanie uloženia zlyhalo."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Čítanie uloženia bolo prerušené."));
  });
}

export function createSaveSystem() {
  let databasePromise = null;

  function database() {
    if (!databasePromise) databasePromise = openDatabase().catch((error) => {
      databasePromise = null;
      throw error;
    });
    return databasePromise;
  }

  async function save({ world, player }) {
    if (!world || !player) throw new TypeError("Checkpoint potrebuje stav sveta aj hráča.");
    const db = await database();
    const updatedAt = Date.now();
    const generationId = `${updatedAt}-${Math.random().toString(36).slice(2, 10)}`;
    const worldRecord = makeRecord("world", "world:current", generationId, updatedAt, world);
    const playerRecord = makeRecord("player", "player:current", generationId, updatedAt, player);

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(STORE_NAME, "readwrite");
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => {
        const records = Object.fromEntries((request.result ?? []).map((record) => [record.key, record]));
        if (isValidPair(records, "current")) {
          store.put({ ...records["world:current"], key: "world:backup" });
          store.put({ ...records["player:current"], key: "player:backup" });
        }
        store.put(worldRecord);
        store.put(playerRecord);
      };
      request.onerror = () => {
        try { transaction.abort(); } catch {}
        reject(request.error ?? new Error("Predchádzajúci checkpoint sa nepodarilo prečítať."));
      };
      transaction.oncomplete = () => resolve({ savedAt: updatedAt, generationId });
      transaction.onerror = () => reject(transaction.error ?? new Error("Checkpoint sa nepodarilo uložiť."));
      transaction.onabort = () => reject(transaction.error ?? new Error("Ukladanie checkpointu bolo prerušené."));
    });
  }

  async function load() {
    const db = await database();
    const records = await readAllRecords(db);
    const suffix = isValidPair(records, "current")
      ? "current"
      : isValidPair(records, "backup") ? "backup" : null;
    if (!suffix) return null;
    const world = records[`world:${suffix}`];
    const player = records[`player:${suffix}`];
    return {
      world: JSON.parse(JSON.stringify(world.data)),
      player: JSON.parse(JSON.stringify(player.data)),
      savedAt: world.updatedAt,
      recovered: suffix === "backup",
    };
  }

  async function hasSave() {
    return Boolean(await load());
  }

  return Object.freeze({ save, load, hasSave });
}
