// Required clip contract for reviewed Blender exports.
// URLs are intentionally absent until real GLB assets are supplied.
export const RIGGED_ASSET_CLIP_CONTRACT = Object.freeze({
  player: Object.freeze({
    required: Object.freeze(["Idle", "Walk"]),
    optional: Object.freeze(["Run", "HitReact", "Death", "Interact"]),
  }),
  entity: Object.freeze({
    required: Object.freeze(["Idle", "Walk", "Attack"]),
    optional: Object.freeze(["HitReact", "Death"]),
  }),
  prop: Object.freeze({
    required: Object.freeze([]),
    optional: Object.freeze([]),
  }),
});

export function validateRiggedAssetClips(clipNames, contract = {}) {
  if (!Array.isArray(clipNames)) {
    return { valid: false, missing: [], duplicates: [], error: "clipNames must be an array" };
  }
  const names = clipNames.filter((name) => typeof name === "string" && name.trim());
  const required = Array.isArray(contract.required) ? contract.required : [];
  const seen = new Set();
  const duplicates = [];
  for (const name of names) {
    if (seen.has(name) && !duplicates.includes(name)) duplicates.push(name);
    seen.add(name);
  }
  const missing = required.filter((name) => !seen.has(name));
  return { valid: missing.length === 0 && duplicates.length === 0, missing, duplicates, error: null };
}
