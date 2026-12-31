// Versioned local checkpoint persistence. World and player records commit atomically.
export const SAVE_SCHEMA_VERSION = 1;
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
  // IndexedDB can hold values that cannot be JSON-serialized (including
  // cyclic or BigInt data from a damaged/manual record). Reject that pair
  // without preventing recovery from the independent backup.
  try { return record.checksum === checksumFor(record.kind, record.schemaVersion, record.generationId, record.updatedAt, record.data); }
  catch { return false; }
}

function isValidPair(records, suffix) {
  const world = records[`world:${suffix}`];
  const player = records[`player:${suffix}`];
  return isValidRecord(world, "world", `world:${suffix}`)
    && isValidRecord(player, "player", `player:${suffix}`)
    && world.generationId === player.generationId
    && world.updatedAt === player.updatedAt;
}

function openDatabase(databaseName, onClosed) {
  if (!globalThis.indexedDB) return Promise.reject(new Error("Toto zariadenie nepodporuje IndexedDB."));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(databaseName, DATABASE_VERSION);
    let settled = false;
    function fail(error){
      if(settled)return;
      settled=true;reject(error);
    }
    request.onupgradeneeded = () => {
      const database = request.result;
      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME, { keyPath: "key" });
      }
    };
    request.onsuccess = () => {
      const db=request.result;
      // A blocked request cannot be cancelled. It may still succeed after a
      // newer connection has been opened; close that stale handle immediately.
      if(settled){db.close();return;}
      settled=true;
      db.onversionchange = () => { db.close();onClosed(); };
      db.onclose = onClosed;
      resolve(db);
    };
    request.onerror = () => fail(request.error ?? new Error("Databázu sa nepodarilo otvoriť."));
    request.onblocked = () => fail(new Error("Databázu blokuje iná otvorená karta hry."));
  });
}

function readAllRecords(transaction) {
  return new Promise((resolve, reject) => {
    const request = transaction.objectStore(STORE_NAME).getAll();
    let records = [];
    request.onsuccess = () => { records = request.result ?? []; };
    request.onerror = () => reject(request.error ?? new Error("Uloženie sa nepodarilo prečítať."));
    transaction.oncomplete = () => resolve(Object.fromEntries(records.map((record) => [record.key, record])));
    transaction.onerror = () => reject(transaction.error ?? new Error("Čítanie uloženia zlyhalo."));
    transaction.onabort = () => reject(transaction.error ?? new Error("Čítanie uloženia bolo prerušené."));
  });
}

export function createSaveRepository(databaseName) {
  let databasePromise = null;
  // In-memory only: a checksum-valid current record rejected by gameplay
  // validation must not overwrite the last known good backup on the next save.
  let rejectedCurrent = null;

  function database() {
    if (!databasePromise) {
      let pending;
      const invalidate=()=>{if(databasePromise===pending)databasePromise=null;};
      pending=openDatabase(databaseName,invalidate).catch(error=>{invalidate();throw error;});
      databasePromise=pending;
    }
    return databasePromise;
  }

  async function beginTransaction(mode){
    const pending=database();
    const db=await pending;
    try{return db.transaction(STORE_NAME,mode);}
    catch(error){
      // A connection can close before the onclose/onversionchange callback.
      // Retry only before any transaction began; never repeat a submitted write.
      if(error?.name!=="InvalidStateError")throw error;
      if(databasePromise===pending)databasePromise=null;
      try{db.close();}catch{}
      return (await database()).transaction(STORE_NAME,mode);
    }
  }

  async function save({ world, player }) {
    if (!world || !player) throw new TypeError("Checkpoint potrebuje stav sveta aj hráča.");
    // Capture one immutable logical generation before opening/awaiting storage.
    const updatedAt = Date.now();
    const generationId = `${updatedAt}-${Math.random().toString(36).slice(2, 10)}`;
    const worldRecord = makeRecord("world", "world:current", generationId, updatedAt, world);
    const playerRecord = makeRecord("player", "player:current", generationId, updatedAt, player);
    const transaction=await beginTransaction("readwrite");

    return new Promise((resolve, reject) => {
      const store = transaction.objectStore(STORE_NAME);
      const request = store.getAll();
      request.onsuccess = () => {
        const records = Object.fromEntries((request.result ?? []).map((record) => [record.key, record]));
        try{
          const currentWorld = records["world:current"];
          const knownInvalid = rejectedCurrent !== null && currentWorld?.generationId === rejectedCurrent.generationId
            && currentWorld?.updatedAt === rejectedCurrent.updatedAt;
          if (isValidPair(records, "current") && !knownInvalid) {
            store.put({ ...records["world:current"], key: "world:backup" });
            store.put({ ...records["player:current"], key: "player:backup" });
          }
          store.put(worldRecord);
          store.put(playerRecord);
        }catch(error){
          try{transaction.abort();}catch{}
          reject(error);
        }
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

  async function load({ validate = null } = {}) {
    const records = await readAllRecords(await beginTransaction("readonly"));
    for (const suffix of ["current", "backup"]) {
      if (!isValidPair(records, suffix)) continue;
      const world = records[`world:${suffix}`];
      const player = records[`player:${suffix}`];
      const candidate = {
        world: JSON.parse(JSON.stringify(world.data)),
        player: JSON.parse(JSON.stringify(player.data)),
        savedAt: world.updatedAt,
        recovered: suffix === "backup",
      };
      // A gameplay validator examines a detached copy. Rejecting a layout
      // or throwing cannot mutate the stored record or the returned checkpoint.
      if (validate !== null) {
        let accepted = false;
        try {
          accepted = typeof validate === "function" && validate(JSON.parse(JSON.stringify(candidate))) === true;
        } catch { /* Treat candidate-specific validation failures as rejection. */ }
        if (!accepted) {
          if (suffix === "current") rejectedCurrent = { generationId: world.generationId, updatedAt: world.updatedAt };
          continue;
        }
      }
      return candidate;
    }
    return null;
  }

  async function hasSave() {
    return Boolean(await load());
  }

  return Object.freeze({ save, load, hasSave });
}
