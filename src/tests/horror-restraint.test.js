import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const source=readFileSync(new URL("../main.js",import.meta.url),"utf8");

test("first sighting remembers a fact without a forced monster sound or warning banner",()=>{
  const firstSight=source.slice(source.indexOf("  if(!entitySeen){"),source.indexOf("  const nextGuidance=nextPredatorGuidance"));
  assert.match(firstSight,/entitySeen=entityGone=true/);
  assert.doesNotMatch(firstSight,/statusLabel\.textContent|audioEngine\.playEntityGrowl/);
});

test("environmental tracks don't pulse or use an unlit glowing material",()=>{
  const tracks=source.slice(source.indexOf("const footprintsGroup"),source.indexOf("// The forest predator exists"));
  assert.match(tracks,/new THREE\.MeshStandardMaterial/);
  assert.doesNotMatch(tracks,/MeshBasicMaterial|emissive|footprintGlowMaterial/);
  const update=source.slice(source.indexOf("function updateFootprints"),source.indexOf("function updateNearbyInteraction"));
  assert.match(update,/advanceMainQuest\("tracks_end"\)/);
  assert.doesNotMatch(update,/\.opacity|Math\.sin/);
});

test("hidden AI transitions and the retreat interval do not leak to the player",()=>{
  const transition=source.slice(source.indexOf("const entityAI = createEntityAI"),source.indexOf("function observePlayerPassage"));
  assert.match(transition,/entity_state_changed/);
  assert.doesNotMatch(transition,/statusLabel\.textContent/);
  const retreat=source.slice(source.indexOf("    if (attack.resolved && !entityCaught)"),source.indexOf("    const turnDelta=",source.indexOf("    if (attack.resolved && !entityCaught)")));
  assert.match(retreat,/encounterPacing\.release/);
  assert.doesNotMatch(retreat,/ENTITA USTÚPILA|ENTITA USTUPUJE/);
});

test("arcade attack indicator is accessibility-only and reduced motion respects reduced flashes",()=>{
  assert.match(source,/entityAttackCue\.visible = controlSettings\.highContrast && attackIsTelegraphed/);
  assert.match(source,/entityAttackCue\.visible = controlSettings\.highContrast && remoteEntity\.phase === "attacking"/);
  assert.match(source,/entityAttackCueMaterial\.opacity = controlSettings\.reducedFlashes/);
});
