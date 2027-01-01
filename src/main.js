import {tapeLine,tapeHit,reelEntry} from "./world/tape-line.js";
import {atServiceDoor,createDoorPressure} from "./entities/door-pressure.js";
import {mergeStaticProps} from "./world/static-prop-batch.js";
import {installLocalLightFastPath} from "./world/local-light-fast-path.js";
import {createFrameCap} from "./core/frame-cap.js";
import {createEdgeAA} from "./core/edge-aa.js";
import {createTerritoryCircuit} from "./entities/entity-territory.js";
import {createAttackAdvance} from "./entities/entity-attack-advance.js";
import {LEGACY_RUN_PROFILE,createRunProfile,validRunProfile,resolveRunProfile,sameRunProfile,difficultyTuning,seededCueDwell,seededPatrolDirection} from "./core/run-profile.js";
import {LUMEN_ACTIONS,LUMEN_FLAGS,circuitFrom,canOperateCircuit,circuitEffects,circuitGuidance,lumenRoomLayout} from "./world/lumen-circuit.js";
import {buildLumenCircuitArt} from "./world/lumen-circuit-art.js";
import { attachGraphicsSettings } from "./ui/graphics-settings.js";
import { CAMPAIGN_INTRO, campaignEnding, campaignSignalAftermath } from "./campaign/campaign-ending.js";
import {endingRadioResponse,createEndingAudioLatch} from "./campaign/ending-radio.js";
import {chooseRelayMounts,signalPhase,RETURN_CUE_IDS} from "./campaign/signal-return.js";
import {createReturnSignalArt,createCabinRadioMeter} from "./world/signal-return-art.js";
import { INVESTIGATION_IDS, INVESTIGATION_FILED, INVESTIGATION_ARCHIVE_ENTRIES,
  investigationRecord, investigationProgress, investigationSites, mayReadInvestigation,
  mayFileInvestigation, postEndingArchive } from "./campaign/campaign-investigation.js";
import { createInvestigationArt } from "./world/investigation-art.js";
import { FIELD_EVIDENCE_IDS, FIELD_ARCHIVE_ENTRIES, FIELD_PAIRED_IDS, FIELD_PAIRED_ARCHIVE_ENTRIES, fieldInvestigationSites, canInspectFieldStation, fieldStationAttempt, canCommitFieldEvidence, fieldDiagnosis, fieldEvidenceArchive, fieldPairReady, canCommitFieldPair, applyFieldStationSeed } from "./campaign/field-investigation.js";
import { createFieldStationArt } from "./world/field-station-art.js";
import {interactionCue,sharedCue} from "./audio/sound-cues.js";
import { createStoneAuthority, validStoneSnapshot, stonePositionAt, STONE_COOLDOWN_MS, STONE_IMPACT_LOUDNESS } from "./player/distraction.js";
import { stanceProfile, stepStanceHeight, lowCoverBlocksSight, sprintIntent } from "./player/stealth.js";
import { cabinBoardTexture } from "./world/cabin-art.js";
import {applyMatteHighlights} from "./world/matte-material.js";
import {architectureMaterial,sharedArchitectureMaterial} from "./world/architecture-materials.js";
import {acousticRooms,roomAt,weatherAt} from "./world/interior-atmosphere-layout.js";
import {createInteriorAtmosphere} from "./world/interior-atmosphere-art.js";
import {decorateStoryCabin,decorateBunkerArchitecture} from "./world/architecture-interiors.js";
import {INTRO_STATIONS,introStationCollider,createIntroStation,notebookPageTexture} from "./world/intro-station.js";
import {createIntroCamp} from "./world/intro-camp.js";
import {INTRO_CAMP,campColliders,campRecoveryCandidates} from "./world/intro-camp-layout.js";
import { mobileLighting } from "./world/mobile-lighting.js";
import {installSoftSpotlight,installHeightFog,zoneAtmosphere} from "./world/visual-lighting.js";
import {createActorContactShadows} from "./world/contact-shadows.js";
import {applyMaterialQuality} from "./world/material-quality.js";
import {createNightSky} from "./world/night-sky.js";
import {createCinematicLighting} from "./world/cinematic-lighting.js";
import {illuminationRegion} from "./world/scene-illumination.js";
import {ambientArtIntensity} from "./world/cinematic-finish-policy.js";
import {createCinematicVignette,createBeamMotes,createLocalScenicFx,installFilmGrain} from "./world/cinematic-finish.js";
import {subterraneanDetails,addMineWheelMount} from "./world/cavern.js";
import { emergencyRouteArt } from "./world/emergency-route-art.js";
import { drainCharge, emergencyRouteVisible } from "./world/emergency-route.js";
import {facilityMaterial,facilityBox,facilityPaper,facilityScreen,decorateFacility} from "./world/lumen-art.js";
import {facilityLighting,torchNearFactor} from "./world/lumen-art-data.js";
import {caveStoneMaterial,caveRockScanMaterial,stoneMassGeometry,dripstoneGeometry,addMineralDeposit,miningLogTexture} from "./world/cave-art.js";
import {onDeck, registerLadder, DECK_Y} from "./world/lookout.js";
import { createPassageLinks, registerPassages } from "./world/passages.js";
import { witnessedPassage,advancePassage } from "./entities/entity-passage.js";
import * as THREE from "three";
import { PointerLockControls } from "three/addons/controls/PointerLockControls.js";
import { ForestAudio } from "./audio/audio.js";
import { bindAudioSettings } from "./audio/audio-settings.js";
import { bindNarrationControls } from "./audio/narration-controls.js";
import { createControlSettings } from "./ui/control-settings.js";
import {visibleArchiveEntries,showDeferredArchiveReward} from "./ui/archive-presentation.js";
import {attachSoundCaptionHud} from "./ui/sound-captions.js";
import {createTouchAction,radialInput,controlPresentation,batteryOptics} from "./ui/touch-preferences.js";
import {createGamepadReader} from "./ui/gamepad-input.js";
import {createExplorationJournal,attachExplorationMap} from "./ui/exploration-map.js";
import {createTrainingCoach} from "./ui/training-coach.js";
import {createLocaleStore,attachStaticInterfaceLocale} from "./ui/locale.js";
import {translateStory} from "./ui/story-locale.js";
import { GAME_CONFIG } from "./core/game-config.js";
import { createQuestManager, QUEST_DEFINITIONS, getOpeningGuidance, nextPredatorGuidance } from "./campaign/quest-system.js";
import { MAX_BATTERY_PICKUPS, findBatteryDropSlot, normalizeOversizedBatteryCheckpoint, rebuildBatteryPickupIds } from "./player/battery-pool.js";
import { validSharedWorldSnapshot, createEmptySharedWorldSnapshot } from "./network/world-contract.js";
import { createInteractionSystem } from "./core/interaction-system.js";
import { createInventory, ITEM_DEFINITIONS } from "./player/inventory-system.js";
import { createSaveSystem } from "./persistence/save-system.js";
import { createCabinState,validCabinSnapshot,CABIN_PUZZLE_TARGETS,canCabinPuzzleAction,cabinPuzzleGuidance,cabinStateFromWorld } from "./campaign/cabin-state.js";
import { createCabinPuzzleArt } from "./world/cabin-puzzle-art.js";
import {INTERIOR_FLAGS as INTERIOR,createInteriorLayout,applyCellarSupplyLayout,interiorIntent,canInteriorCommand,interiorCollider,interiorCartSweep,isInteriorFlag,interiorFlagSnapshot,interiorNoise,canTakeInteriorSupply} from "./world/interior-actions.js";
import {createWorkshopProps,createCellarArt,createAtticArt} from "./world/interior-props.js";
import {CELLAR,inCellar,ATTIC,inAttic} from "./world/cellar-layout.js";
import { createCaveState, CAVE_GATE_CONTROLS, canOpenCaveGate } from "./campaign/cave-state.js";
import { createBunkerState } from "./campaign/bunker-state.js";
import { createEvidenceArchive } from "./campaign/evidence-system.js";
import { getCampaignGuidance, hasCampaignMilestone } from "./campaign/campaign-story.js";
import {
  canAcceptRadioChoiceVote, canSubmitRadioChoice, getRadioChoiceEntityPressure,
  getRadioChoiceOutcome, getRadioChoiceOutcomeId, getRadioChoiceVoteId, isRadioChoiceVoteId,
} from "./campaign/campaign-decisions.js";
import { createHealthSystem } from "./player/health-system.js";
import { createConsumableSystem } from "./player/consumable-system.js";
import { createStaminaSystem } from "./player/stamina-system.js";
import { createEntityAI,safeEntityCheckpointState } from "./entities/entity-ai.js";
import {physicalDoorOccupied} from "./world/door-occupancy.js";
import {predatorGroundPose} from "./entities/entity-gait.js";
import {createLabSaveSystem,LAB_SCENARIOS} from "./entities/entity-debug-lab.js";
import { createEncounterPacing, encounterLocationProfile, chooseRoamWaypoint, turnTowardYaw, provokedAtCloseRange, entityApproachSpeed } from "./entities/entity-encounter.js";
import { createEntityDirector } from "./entities/entity-director.js";
import { createPredatorBehavior, chooseTerritoryAnchor, chooseTerritoryPatrol, chooseMemoryApproach, predatorVisualPhase, attackClipTime, choosePredatorAttackClip, predatorStoryProfile, predatorSimulationActive } from "./entities/predator-behavior.js";
import { createPredatorVoice } from "./audio/predator-voice.js";
import { createPredatorDenArt } from "./world/predator-den-art.js";
import { moveEntityTowardTarget,blocksPlayerBodyStep } from "./entities/entity-movement.js";
import { updateEntityAnimation } from "./entities/entity-presentation.js";
import { createEntityAnimationBridge } from "./entities/entity-animation-bridge.js";
import { loadForestEntityModel } from "./entities/entity-model.js";
import {createAssetReadiness} from "./entities/predator-render-detail.js";
import {loadResearcherModel} from "./player/researcher-model.js";
import {createFirstPersonKit} from "./player/first-person-kit.js";
import {createBreathVapor} from "./player/breath-vapor.js";
import {coldBreathRoom} from "./player/breath-timing.js";
import { getAtmosphereProfile } from "./core/atmosphere.js";
import { clearSight } from "./core/sight.js";
import { buildValley } from "./world/valley-scene.js";
import { hidingSpots, hidingSpotAt, canEnterHiding, hidingPose } from "./world/hiding-spots.js";
import { inTimberBuilding, blocked, floorAt, UNDERGROUND_Z, sites, villageOffsets, trailDistance, onBridge, shoreDistance, bridges } from "./world/valley.js";
import { FISHER_PIER,onFishingPier,waterAmbienceGain,bridgePoint } from "./world/water-layout.js";
import { supplyLayout, supplyHeight, restoreSupplySlot, supplyCollider, supplyApproaches, SUPPLY_SCALE } from "./world/supply-placement.js";
import { createSupplyCrate } from "./world/supply-art.js";
import {addSurveyDeck,addBatteryPack,addMedicalPack,addRecorder,addRadioHousing,addKeycard,addKey,addCabinDocument,addNotebook,addGateWheel,addPaperEvidence,addPowerConsoleHousing,addTerminalHousing} from "./world/hero-props.js";
import { createGridNavigator } from "./entities/entity-navigation.js";
import { getEntitySearchTarget } from "./entities/entity-search.js";
import { getEntityStimulusResponse } from "./entities/entity-response.js";
import { createStorySuspense, selectStoryCue, storyCueDim } from "./campaign/story-suspense.js";
import { createForestMisdirection, forestSuspenseContext } from "./audio/forest-misdirection.js";
import { getEntityCoverWaypoint } from "./entities/entity-cover-behavior.js";
import { createEntityPerception } from "./entities/entity-perception.js";
import { createEntityAttack,attackHeightReachable } from "./entities/entity-attack.js";
import { createRemotePlayerBuffer } from "./network/remote-player-buffer.js";
import { createEntitySnapshotBuffer } from "./network/entity-snapshot-buffer.js";
import { createCoopWorldState } from "./network/coop-world-state.js";
import { selectEntityTarget } from "./network/coop-target-selection.js";
import { createCoopReviveAuthority } from "./network/coop-revive-authority.js";
import { createCoopPuzzleSystem, COOP_PUZZLE_CONFIG,COOP_RELAY_CONFIG } from "./network/coop-puzzle-system.js";
import { createCoopRelayArt,COOP_RELAY_STATIONS } from "./world/coop-relay-art.js";
import { createCoopSupport, RADIO_CODES, SUPPLY_RANGE, SUPPLY_ITEMS } from "./network/coop-support.js";
import {createMenuLaunchState,checkpointPreview} from "./ui/main-menu.js";
import {createMenuScene} from "./ui/menu-scene.js";
import {bindRendererRecovery} from "./core/runtime-recovery.js";
import {showRecoveryPanel,hideRecoveryPanel} from "./ui/recovery-panel.js";
import {createPerformanceProfiler,captureRenderCounters,renderBackendEvidence,buildLabel} from "./core/performance-profiler.js";
import {createGpuFrameTimer} from "./core/gpu-frame-timer.js";
import {prepareScannedArchitecture,scannedArchitectureStats} from "./world/scanned-architecture.js";
import {mountPerformanceDebug} from "./ui/performance-debug.js";

function disposeLatePredator(model){
  model.controller?.dispose?.();
  const geometries=new Set(),materials=new Set(),textures=new Set(),skeletons=new Set();
  for(const g of [model.fullGeometry,model.farGeometry])if(g)geometries.add(g);
  model.holder?.traverse(o=>{
    if(o.geometry)geometries.add(o.geometry);
    if(o.skeleton)skeletons.add(o.skeleton);
    if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material]){
      materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
    }
  });
  for(const s of skeletons)s.dispose();
  for(const g of geometries)g.dispose();
  for(const m of materials)m.dispose();
  for(const t of textures)t.dispose();
}
// Preload as soon as the module starts, without blocking the title scene.
const predatorAssetGate=createAssetReadiness({load:loadForestEntityModel,timeoutMs:60000,onLateAsset:disposeLatePredator});
let runtimeReady=false,menuCheckpointReady=false,menuCheckpointNotice="";
const gameRoot = document.querySelector("#game");
let localeStorage;try{localeStorage=window.localStorage;}catch{}
const localeStore=createLocaleStore(localeStorage);
const t=source=>localeStore.translate(source);
const statusLabel = document.querySelector("#scene-status");
const intro = document.querySelector("#intro");
intro?.querySelector(".intro__description")?.replaceChildren(CAMPAIGN_INTRO);
const enterButton = document.querySelector("#enter-button");
const pauseMenu = document.querySelector("#pause-menu");
const deathOverlay = document.querySelector("#death-overlay");
const restartButton = document.querySelector("#restart-button");
const resumeButton = document.querySelector("#resume-button");
const settingsButton = document.querySelector("#settings-button");
const settingsPanel = document.querySelector("#control-settings");
const menuLaunch=createMenuLaunchState();
const menuDialog=document.querySelector("#main-menu-dialog");
const menuDialogTitle=document.querySelector("#main-menu-dialog-title");
const menuSettingsHost=document.querySelector("#menu-settings-host");
const menuCredits=document.querySelector("#menu-credits");
const menuNewConfirm=document.querySelector("#menu-new-confirm");
const menuReturnConfirm=document.querySelector("#menu-return-confirm");
const menuAudioButton=document.querySelector("#menu-audio-button");
const returnMenuButton=document.querySelector("#return-menu-button");
const menuTransition=document.querySelector("#menu-transition");
const settingsHome=settingsPanel.parentNode,settingsNext=settingsPanel.nextSibling;
let menuDialogKind=null,menuDialogOpener=null,menuSoundRequested=false,menuCinematic=null;
let rendererRecovery=null;
const errorMessage = document.querySelector("#error-message");
const mobileControls = document.querySelector("#mobile-controls");
const mobileLook = document.querySelector("#mobile-look");
const joystick = document.querySelector("#joystick");
const joystickThumb = document.querySelector("#joystick-thumb");
const sprintButton = document.querySelector("#sprint-button");
const crouchButton = document.querySelector("#crouch-button");
const stoneButton=document.querySelector("#stone-button");
const jumpButton = document.querySelector("#jump-button");
const pauseButton = document.querySelector("#pause-button");
const orientationOverlay = document.querySelector("#orientation-overlay");
const audioToggle = document.querySelector("#audio-toggle");
const flashlightButton = document.querySelector("#flashlight-button");
const batteryHud = document.querySelector("#battery-hud");
const batteryTrack = document.querySelector("#battery-track");
const batteryFill = document.querySelector("#battery-fill");
const batteryValue = document.querySelector("#battery-value");
const batteryWarning = document.querySelector("#battery-warning");
const healthHud = document.querySelector("#health-hud");
const healthFill = document.querySelector("#health-fill");
const healthValue = document.querySelector("#health-value");
const staminaHud = document.querySelector("#stamina-hud");
const staminaFill = document.querySelector("#stamina-fill");
const staminaValue = document.querySelector("#stamina-value");
const damageFlash = document.querySelector("#damage-flash");
const healingOverlay = document.querySelector("#healing-overlay");
const healingFill = document.querySelector("#healing-fill");
const healingTrack = document.querySelector("#healing-track");
const healingStatus = document.querySelector("#healing-status");
const interactionPrompt = document.querySelector("#interaction-prompt");
const interactionButton = document.querySelector("#interaction-button");
const objectiveText = document.querySelector("#objective-text");
const objectiveLocation = document.querySelector("#objective-location");
const objectiveHint = document.querySelector("#objective-hint");
const journalOverlay = document.querySelector("#journal-overlay");
const journalCloseButton = document.querySelector("#journal-close-button");
const journalEyebrow = journalOverlay.querySelector(".journal-page__eyebrow");
const journalTitle = document.querySelector("#journal-title");
const journalParagraphs = journalOverlay.querySelectorAll(".journal-page > p:not(.journal-page__eyebrow)");
const journalSignature = journalOverlay.querySelector(".journal-page__signature");
const radioChoiceActions = document.querySelector("#radio-choice-actions");
const radioChoiceAnswerButton = document.querySelector("#radio-choice-answer");
const radioChoiceSilenceButton = document.querySelector("#radio-choice-silence");
const radioChoiceFeedback = document.querySelector("#radio-choice-feedback");
const inventoryOverlay = document.querySelector("#inventory-overlay");
const inventoryButton = document.querySelector("#inventory-button");
const evidenceArchiveButton = document.querySelector("#evidence-archive-button");
const evidenceArchiveOverlay = document.querySelector("#evidence-archive-overlay");
const evidenceArchiveCloseButton = document.querySelector("#evidence-archive-close");
const evidenceArchiveProgress = document.querySelector("#evidence-archive-progress");
const evidenceArchiveObjective = document.querySelector("#evidence-archive-objective");
const evidenceArchiveList = document.querySelector("#evidence-archive-list");
const inventoryCloseButton = document.querySelector("#inventory-close-button");
const inventorySlotsElement = document.querySelector("#inventory-slots");
const inventoryCapacityLabel = document.querySelector("#inventory-capacity");
const inventorySelectedDescription = document.querySelector("#inventory-selected-description");
const inventoryUseButton = document.querySelector("#inventory-use-button");
const inventoryDropButton = document.querySelector("#inventory-drop-button");
const inventoryFeedback = document.querySelector("#inventory-feedback");
const saveCheckpointButton = document.querySelector("#save-checkpoint-button");
const checkpointStatus = document.querySelector("#checkpoint-status");
const pauseCheckpointStatus = document.querySelector("#checkpoint-status-pause");
const continueButton = document.querySelector("#continue-button");
const coopOpenButton = document.querySelector("#coop-open-button");
const coopOverlay = document.querySelector("#coop-overlay");
const coopCloseButton = document.querySelector("#coop-close-button");
const coopStartButton=document.querySelector("#coop-start-button");
const coopLeaveGameButton=document.querySelector("#coop-leave-game-button");
const coopHostButton = document.querySelector("#coop-host-button");
const coopJoinPanel = document.querySelector("#coop-join-panel");
const coopCodeInput = document.querySelector("#coop-code-input");
const coopJoinButton = document.querySelector("#coop-join-button");
const coopCodePanel = document.querySelector("#coop-code-panel");
const coopCodeValue = document.querySelector("#coop-code-value");
const coopCopyButton = document.querySelector("#coop-copy-button");
const coopStatus = document.querySelector("#coop-status");
const coopCancelButton = document.querySelector("#coop-cancel-button");
const revivePrompt = document.querySelector("#revive-prompt");
const reviveHint = document.querySelector("#revive-hint");
const reviveButton = document.querySelector("#revive-button");
const reviveProgress = document.querySelector("#revive-progress");
const reviveProgressFill = document.querySelector("#revive-progress-fill");
let coopController = null;
let coopLobbyAbort = null;
let coopLobbyCancelling = false;
let coopIceMode = null;
let coopIceReason = null;
let coopActive = false;
let coopConnected = false;
let coopSessionSuspended = false;
let coopWorldState = null;
let coopSupport = null;
let persistedCoopWorldSnapshot = null;
let coopReviveAuthority = null;
let coopPuzzleSystem = null;
let coopRelaySystem=null,latestCoopRelaySnapshot=null,pendingCoopRelaySnapshot=null,lastRelayStateJson="";
let latestCoopPuzzleSnapshot = null;
let pendingCoopPuzzleSnapshot = null;
let puzzleCommandCounter = 0;
let lastPuzzleStateJson = "";
let latestCoopReviveSnapshot = null;
let lastReviveStateJson = "";
let remotePlayerHealth = 100;
let entityCombatEventCounter = 0;
const processedCombatEvents = new Set();
let entityTargetSlot = "player-1";
let pendingWorldSnapshot = null;
const pendingWorldTargets = new Set();
let localSnapshotTick = 0;
let snapshotSendClock = 0;
const localSnapshotVelocity = new THREE.Vector3();
const previousSnapshotPosition = new THREE.Vector3();
let hasPreviousSnapshotPosition = false;
const remoteSnapshotBuffer = createRemotePlayerBuffer();
const remoteEntityBuffer = createEntitySnapshotBuffer();
let entitySnapshotTick = 0;
let entitySnapshotClock = 0;
let remotePlayerRoot = null;
let remoteBody = null;
let remoteResearcher=null,remoteResearcherLoading=false,remoteInteractionRemaining=0;
const entityLabMode=new URLSearchParams(location.search).get("debug")==="entity";
const saveSystem = entityLabMode?createLabSaveSystem():createSaveSystem();
const cabinState = createCabinState();
const caveState = createCaveState();
const bunkerState = createBunkerState();
let journalKind = "field-notebook";
let pendingCampaignEnding=null;
// Local presentation state only. A complete world snapshot can replace the
// outcome event after a reconnect. Never replay a completed save on load.
let awaitingRadioOutcome=false;
const endingAudioLatch=createEndingAudioLatch();
let campaignGuidanceOverride = null;
const audioEngine = new ForestAudio();
let audioPreferenceStorage;
try{audioPreferenceStorage=window.localStorage;}catch{}
bindAudioSettings(audioEngine,document,audioPreferenceStorage);
const soundCaptionHud=attachSoundCaptionHud({document,storage:audioPreferenceStorage,getLanguage:()=>localeStore.language,
  isActive:()=>sceneStarted&&!entityCaught&&pauseMenu.hidden&&!journalOpen&&!inventoryOpen&&!evidenceArchiveOpen&&document.body.classList.contains("is-playing")});
audioEngine.captionRequested=soundCaptionHud.canCaption;audioEngine.onSoundCaption=soundCaptionHud.push;audioEngine.onSoundCaptionReset=soundCaptionHud.clear;
const narrationControls=bindNarrationControls(audioEngine,document,{getLanguage:()=>localeStore.language});
const journalNarrationHost=document.createElement("div");
journalNarrationHost.hidden=true;journalNarrationHost.id="journal-narration";
journalSignature.after(journalNarrationHost);

function renderObjectiveGuidance(snapshot){
  const guidance=campaignGuidanceOverride??getOpeningGuidance(snapshot.main.stageId);
  const fields=[
    [objectiveText,guidance?.objective??snapshot.main.objective],
    [objectiveLocation,guidance?.location??"Vyšetrovanie"],
    [objectiveHint,guidance?.hint??""],
  ];
  for(const [node,value] of fields){const label=t(value);if(node.textContent!==label)node.textContent=label;}
}
const questManager = createQuestManager({
  definitions: QUEST_DEFINITIONS,
  onChange: renderObjectiveGuidance,
});
const interactionSystem = createInteractionSystem({
  onInteracted:({id,position})=>{
    const cue=interactionCue(id,Boolean(coopConnected&&coopWorldState));
    if(cue==='passage')audioEngine.playCue(cue);
    else if(cue)playWorldCue(cue,position);
    if(!coopConnected&&["door","metal-gate","stone-gate"].includes(cue)&&position)
      entityPerception.emitNoise({x:position.x,z:position.z,loudness:cue==="door"?.62:1.04,kind:cue==="door"?"door":"gate"});
  },
  onTargetChange: (target) => {
    interactionPrompt.hidden = !target;
    if (!target) return;
    const prompt = target.getPrompt();
    interactionPrompt.querySelector("span").textContent = t(prompt.description);
    interactionButton.textContent = t(prompt.actionLabel);
    interactionButton.disabled = prompt.disabled;
    interactionButton.setAttribute("aria-label", t(prompt.ariaLabel));
  },
});
let journalOpen = false;
let evidenceArchiveOpen = false;
let inventoryUiReady = false;
let selectedInventorySlot = 0;
let inventoryOpen = false;
let isRestoringCheckpoint = false;
const inventory = createInventory({
  definitions: ITEM_DEFINITIONS,
  capacity: 8,
  onChange: () => {
    if (inventoryUiReady) renderInventory();
    if (!isRestoringCheckpoint) tryClaimEvidenceReward();
  },
});

const CORE_EVIDENCE_IDS = Object.freeze([
  "field-notebook",
  "cabin-record",
  "cabin-route-map",
  "cave-record",
  "bunker-record",
  "lab-report",
  "lumen-transmission",
  "field-recording-01",
]);
const OPTIONAL_EVIDENCE_IDS=Object.freeze([...INVESTIGATION_IDS,...FIELD_EVIDENCE_IDS,...FIELD_PAIRED_IDS]);
const EVIDENCE_IDS=Object.freeze([...CORE_EVIDENCE_IDS,...OPTIONAL_EVIDENCE_IDS]);
const evidenceArchive = createEvidenceArchive({
  evidenceDefinitions: Object.fromEntries(EVIDENCE_IDS.map((id) => [id, { id }])),
  objectiveDefinitions: {
    // Keep the original six-item target so existing completed checkpoints remain valid.
    "field-archivist": { target: 6, rewardId: "flashlight-battery" },
  },
});

function tryClaimEvidenceReward() {
  if(coopSupport?.locked())return false;
  const objective = evidenceArchive.getSnapshot().objectives["field-archivist"];
  if (!objective || objective.status !== "completed" || objective.rewardClaimed
    || !inventory.canAddItem("flashlight-battery", 1)) return false;
  const rewardId = evidenceArchive.claimReward("field-archivist");
  if (rewardId !== "flashlight-battery") return false;
  const result = inventory.addItem(rewardId, 1);
  if (result.added !== 1) {
    console.warn("Evidence archive reward could not be added after capacity check.");
    return false;
  }
  statusLabel.textContent = t("NÁHRADNÁ BATÉRIA V BATOHU");
  return true;
}

function recordArchiveEvidence(evidenceId) {
  if (!evidenceArchive.recordEvidence(evidenceId)) return false;
  if(FIELD_PAIRED_IDS.includes(evidenceId)){
    refreshFieldStationArt();if(!isRestoringCheckpoint)statusLabel.textContent=t("SPOLOČNÁ STOPA OVERENÁ");
  }else if (FIELD_EVIDENCE_IDS.includes(evidenceId)) {
    refreshFieldStationArt();
    if(!isRestoringCheckpoint)statusLabel.textContent=t("FYZICKÝ SIGNÁL OVERENÝ");
  } else if (INVESTIGATION_IDS.includes(evidenceId)) {
    const progress=investigationProgress(evidenceArchive.getSnapshot().discoveredEvidence);
    refreshInvestigationArt();
    if (!isRestoringCheckpoint) statusLabel.textContent = t(progress.complete
      ? "ZÁZNAMY PREPOJENÉ" : "NEZÁVISLÁ STOPA ULOŽENÁ");
  } else {
    evidenceArchive.addObjectiveProgress("field-archivist", 1);
    const objective = evidenceArchive.getSnapshot().objectives["field-archivist"];
    if (!isRestoringCheckpoint) {
      const claimed=objective.status==="completed"&&tryClaimEvidenceReward();
      if(!claimed)statusLabel.textContent=t(showDeferredArchiveReward(objective)
        ?"NÁHRADNÁ BATÉRIA / UVOĽNI MIESTO V BATOHU":"DÔKAZ ULOŽENÝ");
    }
  }
  if (evidenceArchiveOpen) renderEvidenceArchive();
  return true;
}

let audioMuted = false;
const isTouchDevice = window.matchMedia("(pointer: coarse)").matches || navigator.maxTouchPoints > 0;
let touchPlaying = false;
let joystickPointerId = null;
let lookPointerId = null,contextFinger=null,torchFinger=null;
let lookLastX = 0;
let lookLastY = 0;
let joystickX = 0;
let joystickY = 0;
// Separate virtual input from keyboard key state and each finger from the others.
const touchSprint=createTouchAction(),touchJump=createTouchAction();
let touchCrouchPointer=null,touchCrouchHeld=false,touchCrouchPrior=false;
const readGamepad=createGamepadReader();
const explorationJournal=createExplorationJournal();
const trainingCoach=createTrainingCoach();
let gamepadInput=readGamepad([]),gamepadJump=false,gamepadMode=false;
let pendingTouchJump=null;
const freeControlMode=()=>isTouchDevice||gamepadMode;

if (!gameRoot || !statusLabel || !intro || !enterButton || !pauseMenu || !resumeButton || !deathOverlay || !restartButton || !objectiveText || !objectiveLocation || !objectiveHint || !inventoryOverlay || !inventoryButton || !evidenceArchiveButton || !evidenceArchiveOverlay || !evidenceArchiveCloseButton || !evidenceArchiveProgress || !evidenceArchiveObjective || !evidenceArchiveList || !inventoryCloseButton || !inventorySlotsElement || !inventoryCapacityLabel || !inventorySelectedDescription || !inventoryUseButton || !inventoryDropButton || !inventoryFeedback || !saveCheckpointButton || !checkpointStatus || !pauseCheckpointStatus || !continueButton || !coopOpenButton || !coopOverlay || !coopCloseButton || !coopStartButton || !coopLeaveGameButton || !coopHostButton || !coopJoinPanel || !coopCodeInput || !coopJoinButton || !coopCodePanel || !coopCodeValue || !coopCopyButton || !coopStatus || !coopCancelButton || !revivePrompt || !reviveHint || !reviveButton || !reviveProgress || !reviveProgressFill || !batteryWarning || !batteryTrack || !healthHud || !healthFill || !healthValue || !staminaHud || !staminaFill || !staminaValue || !damageFlash || !healingOverlay || !healingFill || !healingTrack || !healingStatus) {
  throw new Error("THE WOODS: UNKNOWN — chýba povinný HTML element.");
}

let consumableSystem = null;

const healthSystem = createHealthSystem({
  onChange: (snapshot, event) => {
    updateHealthHud(snapshot);
    if (event?.kind === "damage") {
      damageFlash.classList.remove("is-visible");
      void damageFlash.offsetWidth;
      damageFlash.classList.add("is-visible");
      consumableSystem?.cancel("damage");
    }
  },
});

const staminaSystem = createStaminaSystem({
  maxStamina: GAME_CONFIG.MAX_STAMINA,
  sprintDrainPerSecond: GAME_CONFIG.SPRINT_STAMINA_DRAIN_PER_SECOND,
  regenerationPerSecond: GAME_CONFIG.STAMINA_REGEN_PER_SECOND,
  regenerationDelay: GAME_CONFIG.STAMINA_REGEN_DELAY,
  onChange: updateStaminaHud,
});

consumableSystem = createConsumableSystem({
  inventory,
  health: healthSystem,
  itemId: "first-aid-kit",
  durationSeconds: 3,
  healingAmount: 45,
  onChange: (snapshot, event) => {
    healingOverlay.hidden = !snapshot.active;
    healingFill.style.width = `${snapshot.progress * 100}%`;
    healingTrack.setAttribute("aria-valuenow", String(Math.round(snapshot.progress * 100)));
    if (event?.kind === "started") {audioEngine.queueCue("heal-start");healingStatus.textContent = t("OŠETRUJEŠ SA · ZOSTAŇ NA MIESTE");}
    if (event?.kind === "completed") {audioEngine.queueCue("heal-end");statusLabel.textContent = t(`OŠETRENIE DOKONČENÉ / +${Math.round(event.healing)} ZDRAVIA`);}
    if (event?.kind === "cancelled") {
      if(event.reason!=="paused")audioEngine.playCue("heal-cancel");
      const messages = {
        damage: "OŠETROVANIE PRERUŠENÉ / ZASIAHLA ŤA ENTITA",
        movement: "OŠETROVANIE PRERUŠENÉ / POHYB",
        paused: "OŠETROVANIE PRERUŠENÉ / PAUZA",
        "item-unavailable": "OŠETROVACÍ PREDMET NIE JE DOSTUPNÝ",
      };
      statusLabel.textContent = t(messages[event.reason] ?? "OŠETROVANIE PRERUŠENÉ");
    }
  },
});

const atmosphereProfile = getAtmosphereProfile(isTouchDevice ? "mobile" : "desktop");
let renderer;
const startupQuery=new URLSearchParams(location.search);
const requestedEdgeAA=startupQuery.get("profile")!=="sharp60"&&startupQuery.get("debug")==="perf"&&startupQuery.get("aa")==="edge";
const sharpPreview=startupQuery.get("profile")==="sharp60";
const requestedSharp=sharpPreview||startupQuery.get("debug")==="perf"&&startupQuery.get("aa")==="sharp";
const requested60=sharpPreview||requestedSharp&&startupQuery.get("fps")==="60";
const frameCap=createFrameCap(requested60?60:0);
const requestedSingleSample=requestedSharp||requestedEdgeAA||startupQuery.get("debug")==="perf"&&startupQuery.get("aa")==="off";

try {
  renderer = new THREE.WebGLRenderer({
    antialias: !requestedSingleSample,
    alpha: false,
    powerPreference: "high-performance",
  });
} catch (error) {
  console.error("WebGL renderer sa nepodarilo vytvoriť:", error);
  statusLabel.textContent = "3D GRAFIKA NIE JE DOSTUPNÁ";
  showRecoveryPanel("unsupported");
  throw error;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.42;
const edgeAA=requestedEdgeAA?createEdgeAA(renderer):null;
const graphicsSettings=attachGraphicsSettings(renderer,isTouchDevice,{sharp:requestedSharp,frameCap:requested60?60:0,previewHigh:sharpPreview});
const softSpotlight=installSoftSpotlight(THREE.ShaderChunk);
const localLightFastPath=isTouchDevice&&installLocalLightFastPath(THREE.ShaderChunk);
const heightFog=installHeightFog(THREE.ShaderChunk);
installFilmGrain(THREE.ShaderChunk);
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
gameRoot.prepend(renderer.domElement);
// Resolve the real hardware texture path before building shared architecture.
await prepareScannedArchitecture(renderer);

const scene = new THREE.Scene();
const cinematicVignette=createCinematicVignette(scene);
const beamMotes=createBeamMotes(scene);
scene.background = new THREE.Color(0x0a1016);
scene.fog = new THREE.FogExp2(0x1b262c, atmosphereProfile.fogDensity);
const nightSky=createNightSky(scene);
const forestFog=new THREE.Color(0x304355),riverFog=new THREE.Color(0x344c5c),caveFog=new THREE.Color(0x1d232c);
const roomFog=new THREE.Color(0x262b30),lumenFog=new THREE.Color(0x28333a);
const skyFill=new THREE.Color(0xadc2d8),groundFill=new THREE.Color(0x69695b),roomFill=new THREE.Color(0x9ba1a5),
  caveFill=new THREE.Color(0x828e9b),industrialFill=new THREE.Color(0x8fa0ad),moonTint=new THREE.Color(0xb9cde0);

const camera = new THREE.PerspectiveCamera(
  72,
  window.innerWidth / window.innerHeight,
  0.1,
  180,
);
scene.add(camera);
camera.rotation.order="YXZ";

camera.position.set(0, 1.68, 11);
camera.lookAt(0, 1.5, -18);

// Block 7 — camera-mounted flashlight; shadows stay disabled for mobile performance.
const flashlight = new THREE.SpotLight(0xffefda, 138, 31, Math.PI * 0.19, 0.98, 2);
flashlight.position.set(0.16, -0.12, -0.08);
flashlight.target.position.set(0, -0.08, -1);
flashlight.castShadow = false;
camera.add(flashlight);
camera.add(flashlight.target);
flashlight.visible = true;

const torchBaseColor=new THREE.Color(0xfff8ec),torchWeakColor=new THREE.Color(0xffdc9e),fillBaseColor=new THREE.Color(0xfaf0da);
const flashlightFill = new THREE.PointLight(0xffdca5, 1.35, 4.5, 2);
flashlightFill.position.set(0.12, -0.1, -0.18);
camera.add(flashlightFill);
// A light toggling on/off must not change shader topology and cause a
// compilation hitch on the next rapid turn. Keep a zero-power replacement
// slot while preserving the original visible/flashlight state semantics.
const torchOffSlot=new THREE.SpotLight(0xffffff,0,31,Math.PI*.19,.98,2);
const fillOffSlot=new THREE.PointLight(0xffffff,0,4.5,2);
fillOffSlot.userData.opticalSlot=true;
torchOffSlot.visible=fillOffSlot.visible=false;
camera.add(torchOffSlot,torchOffSlot.target,fillOffSlot);
const partnerRenderSpot=new THREE.SpotLight(0xffe6bc,0,9,.29,.72,2);
partnerRenderSpot.name='partner-optical-slot';scene.add(partnerRenderSpot,partnerRenderSpot.target);
function updateOpticalSlots(){
 torchOffSlot.visible=!flashlight.visible;fillOffSlot.visible=!flashlightFill.visible;
 const source=remoteResearcher?.spot;
 partnerRenderSpot.intensity=0;
 if(remotePlayerRoot?.visible&&source?.intensity>0){
   source.getWorldPosition(partnerRenderSpot.position);
   source.target.getWorldPosition(partnerRenderSpot.target.position);
   partnerRenderSpot.distance=source.distance;
   partnerRenderSpot.intensity=source.intensity;partnerRenderSpot.color.copy(source.color);
 }
}
const firstPersonKit=createFirstPersonKit();camera.add(firstPersonKit.group);
const breathVapor=createBreathVapor(scene,camera,renderer);
const kitReducedMotion=window.matchMedia("(prefers-reduced-motion: reduce)");


// Three.js addon: pointer lock is requested only after a deliberate user click.
const controls = new PointerLockControls(camera, renderer.domElement);
const controlSettingsController = createControlSettings({
  controls,gameRoot,onInputChange:()=>releaseAllTouchInputs(),
  elements: {
    sensitivityInput: document.querySelector("#look-sensitivity"),
    sensitivityValue: document.querySelector("#look-sensitivity-value"),
    deadzoneInput: document.querySelector("#joystick-deadzone"),
    deadzoneValue: document.querySelector("#joystick-deadzone-value"),
    invertLookInput: document.querySelector("#invert-look"),
  },
});
const controlSettings = controlSettingsController.settings;
controls.minPolarAngle = 0.28;
controls.maxPolarAngle = Math.PI - 0.28;
// Three.js 0.182 PointerLockControls has no invert-Y property. In the
// optional inverted mode, intercept just its mouse movement and apply the same
// yaw/speed/clamp; the normal path remains the original Three.js controller.
document.addEventListener("mousemove",event=>{
  if(!controls.isLocked||!controls.enabled||!controlSettings.invertLookY)return;
  event.stopImmediatePropagation();
  camera.rotation.reorder("YXZ");
  camera.rotation.y-=event.movementX*.002*controls.pointerSpeed;
  camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x+event.movementY*.002*controls.pointerSpeed,
    Math.PI/2-controls.maxPolarAngle,Math.PI/2-controls.minPolarAngle);
},true);


const clock = new THREE.Clock();
const { PLAYER_EYE_HEIGHT, PLAYER_RADIUS, WORLD_LIMIT, FLASHLIGHT_MAX_CHARGE, FLASHLIGHT_DRAIN_PER_SECOND, FLASHLIGHT_LOW_THRESHOLD, FLASHLIGHT_CRITICAL_THRESHOLD, FLASHLIGHT_BATTERY_RESTORE } = GAME_CONFIG;

// Lightweight fallback only while the original skinned researcher loads or if it fails.
const remotePlayerMaterial = new THREE.MeshStandardMaterial({ color: 0x87938a, roughness: 0.95 });
const remoteHeadMaterial = new THREE.MeshStandardMaterial({ color: 0x59645d, roughness: 1 });
remotePlayerRoot = new THREE.Group();
remoteBody = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 1.15, 7), remotePlayerMaterial);
remoteBody.position.y = 0.88;
const remoteHead = new THREE.Mesh(new THREE.SphereGeometry(0.23, 8, 6), remoteHeadMaterial);
remoteHead.position.y = 1.62;
remotePlayerRoot.add(remoteBody, remoteHead);
remotePlayerRoot.visible = false;
scene.add(remotePlayerRoot);
function ensureRemoteResearcher(){
  if(remoteResearcher||remoteResearcherLoading)return;
  remoteResearcherLoading=true;
  loadResearcherModel().then(model=>{
    remoteResearcher=model;remotePlayerRoot.add(model.holder);
    if(model.spot)model.spot.layers.disable(0);
    applyMaterialQuality(model.holder,renderer,graphicsSettings.get());
    cinematicLighting.markRoot(model.holder);
    remoteBody.visible=false;remoteHead.visible=false;
  }).catch(error=>console.warn("Model spoluhráča sa nenačítal; zobrazená záložná silueta.",error));
}
// Use existing world occlusion; no extra shadow map or game perception
// change. Conservative cutoff avoids a partner's light bleeding through walls.
function partnerFlashlightLimit(from,to){
  if(!remotePlayerRoot?.visible||Math.hypot(from.x-camera.position.x,from.z-camera.position.z)>22
    ||!hasLineOfSightXZ(camera.position.x,camera.position.z,from.x,from.z,true))return 0;
  const length=from.distanceTo(to);
  let lo=0,hi=1;
  if(hasLineOfSightXZ(from.x,from.z,to.x,to.z,true))return length;
  for(let i=0;i<5;i++){
    const mid=(lo+hi)*.5;
    if(hasLineOfSightXZ(from.x,from.z,from.x+(to.x-from.x)*mid,from.z+(to.z-from.z)*mid,true))lo=mid;else hi=mid;
  }
  return length*lo;
}
const colliders = [];
const village = sites.find(site => site.id === "valley-outpost");
const caveAtmosphereSites=sites.filter(site=>site.kind==="cave");
const tower = sites.find(site => site.id === "watchtower");
const houseOffset = new THREE.Vector3(village.x,0,village.z+37);
function placeColliders(start, dx, dz) {
  for (const shape of colliders.slice(start)) {
    if(shape.type==="circle"){shape.x+=dx;shape.z+=dz;}
    else {shape.minX+=dx;shape.maxX+=dx;shape.minZ+=dz;shape.maxZ+=dz;}
  }
}
const pressedKeys = new Set();
const worldUp = new THREE.Vector3(0, 1, 0);
const forwardDirection = new THREE.Vector3();
const rightDirection = new THREE.Vector3();
const movementDirection = new THREE.Vector3();
const entityForwardDirection = new THREE.Vector3(0, 0, 1);
let playerNoiseClock = 0;
let remoteNoiseClock=0;
const stoneAuthority=createStoneAuthority();
let guestStoneState=null, pendingStoneRequest=null, presentedStoneRevision=-1, localStoneCooldown=0, stoneRequestSerial=0;
const stoneMeshGeometry=new THREE.DodecahedronGeometry(.09,0);
const stoneMeshMaterial=new THREE.MeshStandardMaterial({color:0x9a9585,roughness:.96});
const stoneFlights=["player-1","player-2"].map(slot=>{
  const mesh=new THREE.Mesh(stoneMeshGeometry,stoneMeshMaterial);
  mesh.scale.set(1,.73,.86);mesh.visible=false;scene.add(mesh);
  return {slot,mesh,flight:null,elapsed:0,impacted:false};
});
function isStoneGuest(){return coopConnected&&coopController?.getSnapshot().role==="guest";}
function getStoneState(){return isStoneGuest()?(guestStoneState??stoneAuthority.snapshot()):stoneAuthority.snapshot();}
function refreshStoneButton(){
  const guest=isStoneGuest(),state=guest?guestStoneState:stoneAuthority.snapshot();
  const amount=state?.remaining[guest?1:0];
  const pending=pendingStoneRequest&&performance.now()-pendingStoneRequest.at<4500;
  if(pendingStoneRequest&&!pending)pendingStoneRequest=null;
  const label=t("KAMEŇ "+(amount??"…")), disabled=Boolean(activeHiding)||amount===0||Boolean(pending)||performance.now()<localStoneCooldown;
  const aria=t(amount===0?"Žiadne kamene":"Hodiť kameň, zostáva "+(amount??"neznáme"));
  if(stoneButton.textContent!==label)stoneButton.textContent=label;
  if(stoneButton.disabled!==disabled)stoneButton.disabled=disabled;
  if(stoneButton.hidden!==(amount===0))stoneButton.hidden=amount===0;
  if(stoneButton.getAttribute("aria-label")!==aria)stoneButton.setAttribute("aria-label",aria);
}
function playStoneFlight(flight){
  const item=stoneFlights.find(p=>p.slot===flight.slot);
  if(!item)return;
  item.flight=flight;item.elapsed=0;item.impacted=false;
  item.mesh.position.fromArray(flight.from);item.mesh.visible=true;
  playWorldCue("throw",{x:flight.from[0],z:flight.from[2]},12);
}
function clearStoneFlights(){
  for(const reel of surveyReels){reel.ring=0;reel.deck.rotation.z=0;}
  for(const item of stoneFlights){item.flight=null;item.mesh.visible=false;}
}
function broadcastStoneState(flight=null,requestId=null,reason=null){
  if(coopConnected&&coopController?.getSnapshot().role==="host")
    coopController.send("distraction_state",{state:stoneAuthority.snapshot(),flight,requestId,reason});
}
// Keep the acknowledgement for each spent guest stone for this round. A
// retransmission can repair a lost response but cannot create a new impact.
const confirmedThrows=new Map();
function acceptStoneThrow(slot,requestId){
  const guest=slot==="player-2";
  if(guest&&confirmedThrows.has(requestId)){
    const ack=confirmedThrows.get(requestId);
    broadcastStoneState(stoneAuthority.snapshot().revision===ack.revision&&performance.now()-ack.at<1250?ack.flight:null,requestId,null);
    return true;
  }
  const remote=guest?remoteSnapshotBuffer.latest():null;
  const localActive=sceneStarted&&(touchPlaying||controls.isLocked)&&!journalOpen&&!inventoryOpen&&!evidenceArchiveOpen&&!consumableSystem.isActive()
    &&!entityCaught&&isGrounded&&healthSystem.getSnapshot().current>0;
  if(coopSessionSuspended||!sceneStarted||(guest?(!coopConnected||!remote||!remote.grounded||remotePlayerHealth<=0):!localActive)){
    if(guest)broadcastStoneState(null,requestId,"unavailable");
    return false;
  }
  const pos=guest?{x:remote.position[0],z:remote.position[2],y:floorAt(remote.position[0],remote.position[2])+stanceProfile(remote.crouching).eyeHeight}:camera.position;
  const dir=guest?{x:-Math.sin(remote.rotation[0]),z:-Math.cos(remote.rotation[0])}:camera.getWorldDirection(new THREE.Vector3()).setY(0);
  const result=stoneAuthority.throwStone(slot,requestId,Date.now(),pos,dir,{floorAt,isBlocked});
  if(!result.ok){
    if(guest)broadcastStoneState(null,requestId,result.reason);
    else if(result.reason==="blocked")statusLabel.textContent=t("KAMEŇ / NEMÁŠ VOĽNÚ DRÁHU");
    refreshStoneButton();return false;
  }
  playStoneFlight(result.flight);
  if(!guest){
    localStoneCooldown=performance.now()+STONE_COOLDOWN_MS;
    if(result.state.remaining[0]===0)statusLabel.textContent=t("POSLEDNÝ KAMEŇ HODENÝ");
  }
  if(guest)confirmedThrows.set(requestId,{revision:result.state.revision,at:performance.now(),flight:result.flight});
  broadcastStoneState(result.flight,guest?requestId:null,null);
  refreshStoneButton();return true;
}
function handleLocalStoneThrow(){
  if(activeHiding||!sceneStarted||coopSessionSuspended||entityCaught||journalOpen||inventoryOpen||evidenceArchiveOpen||consumableSystem.isActive()
    ||(!touchPlaying&&!controls.isLocked)||!isGrounded||healthSystem.getSnapshot().current<=0)return false;
  refreshStoneButton();if(stoneButton.disabled)return false;
  const id="stone-"+Date.now().toString(36)+"-"+(++stoneRequestSerial).toString(36);
  if(isStoneGuest()){
    if(!coopController.send("distraction_request",{requestId:id}))return false;
    pendingStoneRequest={id,at:performance.now(),retry:0};refreshStoneButton();return true;
  }
  return acceptStoneThrow("player-1",id);
}
function applyGuestStoneState(payload){
  if(!validStoneSnapshot(payload.state)||guestStoneState&&payload.state.revision<guestStoneState.revision)return;
  guestStoneState={revision:payload.state.revision,remaining:[...payload.state.remaining]};
  if(pendingStoneRequest&&payload.requestId===pendingStoneRequest.id){
    pendingStoneRequest=null;
    if(!payload.reason){
      localStoneCooldown=performance.now()+STONE_COOLDOWN_MS;
      if(payload.state.remaining[1]===0)statusLabel.textContent=t("POSLEDNÝ KAMEŇ HODENÝ");
    }
    if(payload.reason==="blocked")statusLabel.textContent=t("KAMEŇ / NEMÁŠ VOĽNÚ DRÁHU");
  }
  if(payload.flight&&payload.state.revision>presentedStoneRevision)playStoneFlight(payload.flight);
  presentedStoneRevision=Math.max(presentedStoneRevision,payload.state.revision);
  refreshStoneButton();
}
function updateStoneFlights(delta){
  const request=pendingStoneRequest;
  if(request&&isStoneGuest()&&!coopSessionSuspended&&!document.hidden&&request.retry<3){
    const age=performance.now()-request.at;
    if(age>=[320,780,1500][request.retry]&&age<2100){
      request.retry++;coopController.send("distraction_request",{requestId:request.id});
    }
  }
  refreshStoneButton();
  if(!sceneStarted||coopSessionSuspended||document.hidden||(!coopConnected&&(!touchPlaying&&!controls.isLocked||journalOpen||inventoryOpen||evidenceArchiveOpen)))return;
  for(const r of surveyReels)if(r.ring>0){
    r.ring=Math.max(0,r.ring-delta);
    r.deck.rotation.z=.034*Math.sin(r.ring*26)*r.ring;
    if(!r.ring){
      playWorldCue("metal-gate",r,22);
      if(!isStoneGuest()&&stalkStarted&&!stalkFinished)entityPerception.emitNoise({x:r.x,z:r.z,loudness:1.37,kind:"impact"});
    }
  }
  for(const item of stoneFlights){
    if(!item.flight)continue;
    item.elapsed+=delta;const flight=item.flight;
    item.mesh.position.fromArray(stonePositionAt(flight,item.elapsed));
    item.mesh.rotation.x+=delta*7;item.mesh.rotation.z+=delta*4;
    if(!item.impacted&&item.elapsed>=flight.duration){
      item.impacted=true;
      const [x,,z]=flight.to;
      const look=camera.getWorldDirection(new THREE.Vector3());
      const resonator=tapeHit(surveyReels,x,z,clearFieldReach);
      if(resonator){resonator.ring=2.65;playWorldCue("metal-gate",resonator,20);}
      audioEngine.playStoneImpact(x-camera.position.x,z-camera.position.z,look.x,look.z);
      if(!isStoneGuest()&&stalkStarted&&!stalkFinished)
        entityPerception.emitNoise({x,z,loudness:STONE_IMPACT_LOUDNESS,kind:"impact"});
    }
    if(item.elapsed>=flight.duration+.65){item.mesh.visible=false;item.flight=null;}
  }
}
stoneButton.addEventListener("pointerdown",event=>{
  event.preventDefault();event.stopPropagation();handleLocalStoneThrow();
});
let crouching=false;
let activeHiding=null;
let stanceEyeHeight=PLAYER_EYE_HEIGHT;
function setCrouching(enabled, immediate=false){
  crouching=Boolean(enabled);
  const target=stanceProfile(crouching).eyeHeight;
  if(immediate){stanceEyeHeight=target;if(isGrounded)camera.position.y=floorAt(camera.position.x,camera.position.z)+target;}
  crouchButton.textContent=t(crouching?"VSTAŇ":"SKRČ SA");
  crouchButton.setAttribute("aria-label",t(crouching?"Postaviť sa":"Skrčiť sa"));
  crouchButton.setAttribute("aria-pressed",String(crouching));
}
function applyLocalCrouch(value){
  if(activeHiding)return false;
  if(!sceneStarted||coopSessionSuspended||entityCaught||journalOpen||inventoryOpen||evidenceArchiveOpen||consumableSystem.isActive()
    ||!isGrounded||(!touchPlaying&&!controls.isLocked))return false;
  if(crouching!==value){setCrouching(value);audioEngine.playCue("cloth");}
  return true;
}
function toggleCrouch(){applyLocalCrouch(!crouching);}
crouchButton.addEventListener("pointerdown",event=>{
  event.preventDefault();event.stopPropagation();
  if(!touchPlaying||touchCrouchPointer!==null||crouchButton.disabled)return;
  touchCrouchPointer=event.pointerId;captureTouchPointer(crouchButton,event.pointerId);
  if(controlSettings.crouchMode==="hold"){
    touchCrouchPrior=crouching;
    touchCrouchHeld=applyLocalCrouch(true);
  }else toggleCrouch();
});
function endTouchCrouch(event){
  if(event.pointerId!==touchCrouchPointer)return;
  touchCrouchPointer=null;
  if(touchCrouchHeld&&!activeHiding)applyLocalCrouch(touchCrouchPrior);
  touchCrouchHeld=false;
}
for(const type of ["pointerup","pointercancel","lostpointercapture"])crouchButton.addEventListener(type,endTouchCrouch);
let verticalVelocity = 0;
let isGrounded = true;
let sceneStarted = false;
let flashlightOn = true;
let flashlightCharge = FLASHLIGHT_MAX_CHARGE;
let batteryUiClock = 0;

const materials = {
  rock: new THREE.MeshStandardMaterial({ color: 0x30372f, roughness: 1 }),
};

// Shared original terrain/bridge shading is composed inside the valley.
const initialGL=renderer.getContext();
const valley = buildValley(scene,isTouchDevice,initialGL.getContextAttributes()?.antialias!==false&&initialGL.getParameter(initialGL.SAMPLES)>1);
const returnRelayMounts=chooseRelayMounts(valley.treeMounts);
const returnRelays=createReturnSignalArt(returnRelayMounts);scene.add(returnRelays.root);
const atmosphericRooms=acousticRooms(sites,villageOffsets);
const interiorAtmosphere=createInteriorAtmosphere(scene,atmosphericRooms,{mobile:isTouchDevice});
interiorAtmosphere.register(interactionSystem,{
  notice:kind=>{statusLabel.textContent=t(kind==="crt"?"TELEVÍZOR / NEZNÁMY SIGNÁL":"VYSIELAČKA / KRÁTKY ŠUM");},
  isInside:r=>roomAt(camera.position.x,camera.position.z,atmosphericRooms)?.id===r.id,
  read:p=>showJournalPage(p.id,{eyebrow:"OPUSTENÁ BUDOVA / VOLITEĽNÁ STOPA",title:p.title,paragraphs:p.paragraphs,signature:"— zanechané pred zmiznutím hliadky",status:"MIESTNA STOPA / PRIESKUM"}),
  play:(kind,r,p)=>{
    if(kind==="paper")return playWorldCue("paper",{x:r.x+p.x,z:r.z+p.z},7);
    const look=camera.getWorldDirection(new THREE.Vector3()),dx=r.x+p.x-camera.position.x,dz=r.z+p.z-camera.position.z;
    return audioEngine.playInspectDevice(kind,Math.max(-1,Math.min(1,(dz*look.x-dx*look.z)/Math.max(.01,Math.hypot(dx,dz)))));
  }
});

// Moonlight and a restrained ambient fill keep silhouettes readable.
const ambientLight = new THREE.HemisphereLight(0xa6c8ed, 0x4e5e56, ambientArtIntensity(atmosphereProfile.ambientIntensity * 1.6));
scene.add(ambientLight);

const moonLight = new THREE.DirectionalLight(0xb6ccd8, atmosphereProfile.moonIntensity);
moonLight.position.set(-24, 34, -18);
moonLight.castShadow = !isTouchDevice;
moonLight.shadow.mapSize.set(1024, 1024);
moonLight.shadow.camera.left = -38;
moonLight.shadow.camera.right = 38;
moonLight.shadow.camera.top = 38;
moonLight.shadow.camera.bottom = -38;
moonLight.shadow.camera.near = 1;
moonLight.shadow.camera.far = 100;
const lightOffset=moonLight.position.clone();
scene.add(moonLight,moonLight.target);
const cinematicLighting=createCinematicLighting({scene,renderer,flashlight,moonLight});

const moon = new THREE.Mesh(
  new THREE.SphereGeometry(3.2, 24, 16),
  new THREE.MeshBasicMaterial({ color: 0xcbd6d0 }),
);
moon.position.set(-27, 31, -62);
const moonOffset=moon.position.clone();
scene.add(moon);

const moonGlow = new THREE.PointLight(0x9aafbd, 18, 75, 2);
moonGlow.position.copy(moon.position);
scene.add(moonGlow);

// Continuous scene fog provides depth without camera-following square
// point sprites. Rain and authored interior atmospheric effects remain.
// A deterministic random generator keeps the forest layout stable on reload.
let seed = 91357;
function random() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

// A three-stone marker gives the optional side route a recognizable silhouette.
const markerGroup = new THREE.Group();
const markerStoneMaterial = new THREE.MeshStandardMaterial({ color: 0x41483e, roughness: 1 });
for (const [x, z, height, tilt] of [[-1.05, 0, 2.4, -0.08], [0.95, -0.15, 1.8, 0.1], [0, 1.05, 1.35, -0.12]]) {
  const stone = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, height, 6), markerStoneMaterial);
  stone.position.set(x, height / 2, z);
  stone.rotation.z = tilt;
  stone.castShadow = true;
  markerGroup.add(stone);
  colliders.push({ type: "circle", x: -10 + x, z: -34 + z, radius: 0.52 + PLAYER_RADIUS });
}
markerGroup.position.set(-10, 0, -34);
scene.add(markerGroup);
const markerLight = new THREE.PointLight(0x9aaf83, 1.2, 8, 2);
markerLight.position.set(-10, 1.4, -34);
scene.add(markerLight);

// A small abandoned cabin gives the player a distant point of interest.
const cabin = new THREE.Group();
function storyWood(kind,tint,repeat){
  const material=architectureMaterial(kind,tint,{normalScale:new THREE.Vector2(.32,.32)});
  for(const key of ["map","normalMap","roughnessMap","aoMap"]){
    material[key]=material[key].clone();
    material[key].repeat.set(...repeat);
    material[key].needsUpdate=true;
  }
  return material;
}
const wallMaterial = storyWood("boards",0x8c806e,[2.5,2.4]);
const doorMaterial = storyWood("boards",0x6a5947,[1.3,1.4]);
for(const key of ["map","normalMap","roughnessMap","aoMap"]){doorMaterial[key].center.set(.5,.5);doorMaterial[key].rotation=Math.PI/2;}
const cabinFloorMaterial = storyWood("floor",0x948573,[2,3]);
const cabinInteriorMaterial = storyWood("boards",0x9b8b73,[1.5,2.5]);
const cabinFloor = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.18, 4.8), cabinFloorMaterial);
cabinFloor.position.y = -0.09;
cabinFloor.receiveShadow = true;
cabin.add(cabinFloor);

// A walkable shell with a real entrance instead of a solid blocking box.
const cabinWallParts = [
  { size: [0.24, 3.2, 4.8], pos: [-2.58, 1.6, 0] },
  { size: [0.24, 3.2, 4.8], pos: [2.58, 1.6, 0] },
  { size: [5.2, 3.2, 0.24], pos: [0, 1.6, -2.38] },
  // Split around the already-authored window aperture. Physical collider remains solid.
  ...[-1,1].flatMap(side=>[
    {size:[.565,3.2,.24],pos:[side*.9275,1.6,2.38]},
    {size:[.505,3.2,.24],pos:[side*2.3425,1.6,2.38]},
    {size:[.88,1.59,.24],pos:[side*1.65,.795,2.38]},
    {size:[.88,.89,.24],pos:[side*1.65,2.755,2.38]},
  ]),
  { size: [1.35, 0.48, 0.24], pos: [0, 2.96, 2.38] },
];
for (const part of cabinWallParts) {
  const wall = new THREE.Mesh(new THREE.BoxGeometry(...part.size), wallMaterial);
  wall.position.set(...part.pos);
  wall.castShadow = true;
  wall.receiveShadow = true;
  cabin.add(wall);
}

// A partition creates a small front room and a cramped rear storeroom.
for (const part of [
  { size: [2.0, 2.75, 0.18], pos: [-1.55, 1.38, -0.05] },
  { size: [1.9, 2.75, 0.18], pos: [1.6, 1.38, -0.05] },
]) {
  const wall = new THREE.Mesh(new THREE.BoxGeometry(...part.size), cabinInteriorMaterial);
  wall.position.set(...part.pos);
  wall.castShadow = true;
  cabin.add(wall);
}

const cabinEntryDoor = new THREE.Group();
cabinEntryDoor.position.set(-0.58, 0, 2.28);
const cabinDoor = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.15, 0.12), doorMaterial);
cabinDoor.position.set(0.56, 1.08, 0);
cabinEntryDoor.add(cabinDoor);
const latchMaterial=new THREE.MeshStandardMaterial({color:0x58544b,metalness:.45,roughness:.72});
function dressCabinLatch(pivot,depth){
  for(const sign of [-1,1]){
    const handle=new THREE.Mesh(new THREE.BoxGeometry(.16,.045,.055),latchMaterial);
    handle.position.set(.97,1.02,sign*depth);pivot.add(handle);
  }
}
dressCabinLatch(cabinEntryDoor,.079);
cabin.add(cabinEntryDoor);

const cabinStoreDoorPivot = new THREE.Group();
cabinStoreDoorPivot.position.set(-0.58, 0, -0.05);
const cabinStoreDoor = new THREE.Mesh(new THREE.BoxGeometry(1.12, 2.08, 0.1), doorMaterial);
cabinStoreDoor.position.set(0.56, 1.04, 0);
cabinStoreDoorPivot.add(cabinStoreDoor);
dressCabinLatch(cabinStoreDoorPivot,.072);
cabin.add(cabinStoreDoorPivot);

// Desk, chair, shelf and radio give the front room a readable purpose.
const cabinDesk = new THREE.Group();
const deskTop = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.12, 0.72), cabinInteriorMaterial);
deskTop.position.y = 0.82;
cabinDesk.add(deskTop);
for (const x of [-0.68, 0.68]) for (const z of [-0.26, 0.26]) {
  const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.78, 0.1), cabinInteriorMaterial);
  leg.position.set(x, 0.39, z);
  cabinDesk.add(leg);
}
cabinDesk.position.set(2.04, 0, 1.18);
cabinDesk.rotation.y = -Math.PI/2;
cabin.add(cabinDesk);
const radio = new THREE.Group();
addRadioHousing(radio);
const radioSignalMaterial = new THREE.MeshBasicMaterial({ color: 0xb18a54 });
const radioDial = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), radioSignalMaterial);
radioDial.position.set(0.16, 0.2, 0.15);
radio.add(radioDial);
const radioSignalLampMaterial = new THREE.MeshBasicMaterial({ color: 0x39251a });
const radioSignalLamp = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), radioSignalLampMaterial);
radioSignalLamp.position.set(-0.15, 0.2, 0.151);
radio.add(radioSignalLamp);
radio.position.set(2.1, 0.9, 1.18);
radio.rotation.y = -Math.PI/2;
cabin.add(radio);
const cabinRadioMeter=createCabinRadioMeter(radio);
const storageShelf = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.85, 0.42), cabinInteriorMaterial);
storageShelf.position.set(-1.65, 0.95, -1.82);
cabin.add(storageShelf);
for (const y of [0.45, 1.05, 1.62]) {
  const shelf = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.48), cabinFloorMaterial);
  shelf.position.set(-1.65, y, -1.55);
  cabin.add(shelf);
}

// Modular wall-bound joinery, floorboards, recessed windows and layered chimney.
const storyCabinArt=decorateStoryCabin(cabin);
// Batch only known static siblings after trim construction. Door pivots, radio,
// evidence, and separate colliders keep their original identities.
const staticPropDrawsSaved={cabin:0,bunker:0};
if(isTouchDevice){
  staticPropDrawsSaved.cabin+=mergeStaticProps(cabin,cabin.children.filter(o=>o.material===wallMaterial),"story-cabin-wall-shell");
  staticPropDrawsSaved.cabin+=mergeStaticProps(cabin,cabin.children.filter(o=>o.material===cabinInteriorMaterial&&o.castShadow),"story-cabin-partition");
  staticPropDrawsSaved.cabin+=mergeStaticProps(cabinDesk,cabinDesk.children.filter(o=>o.material===cabinInteriorMaterial),"story-cabin-desk");
  staticPropDrawsSaved.cabin+=mergeStaticProps(cabin,cabin.children.filter(o=>o.material===cabinFloorMaterial&&!o.receiveShadow),"story-cabin-shelves");
  for(const pivot of [cabinEntryDoor,cabinStoreDoorPivot])staticPropDrawsSaved.cabin+=mergeStaticProps(pivot,pivot.children.filter(o=>o.material===latchMaterial),"story-cabin-handles");
}

cabin.position.set(village.x,0,village.z);
scene.add(cabin);

// Block 47 — a walkable side-cave, built from shared low-poly geometry.
const tunnelStart = colliders.length;
const cave = new THREE.Group();
const caveRockMaterial = caveRockScanMaterial({color:0xb2b8ab,roughness:.88});
const caveFloorMaterial = caveStoneMaterial({color:0x858d83,roughness:.90});
function caveFloorGeometry(w,d){
  const geo=new THREE.BoxGeometry(w,.22,d),uv=geo.attributes.uv;
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*w/2.5,uv.getY(i)*d/2.5);
  return geo;
}
const caveWallMaterial = caveStoneMaterial({color:0x91968c,roughness:.95});
const caveFloor = new THREE.Mesh(caveFloorGeometry(21.4,9.5), caveFloorMaterial);
caveFloor.position.set(-24.4, -0.11, -34.2);
cave.add(caveFloor);
const caveChamberFloor = new THREE.Mesh(caveFloorGeometry(9.2,8.6), caveFloorMaterial);
caveChamberFloor.position.set(-39.4, -0.11, -34.2);
cave.add(caveChamberFloor);
// Instancing keeps the cave silhouette detailed without a draw call per rock.
const caveRockGeometry = stoneMassGeometry();
const caveRockInstances = new THREE.InstancedMesh(caveRockGeometry, caveRockMaterial, 22);
const caveRockDummy = new THREE.Object3D();
const caveRockPlacements = [
  [-15.5, 3.65, -31.4, 1.0, 0.55, 0.72], [-18.1, 3.72, -37.0, 0.85, 0.5, 0.9],
  [-20.4, 3.7, -31.7, 0.9, 0.55, 0.8], [-23.0, 3.72, -37.0, 1.05, 0.55, 0.85],
  [-26.0, 3.7, -31.5, 0.9, 0.52, 0.8], [-29.2, 3.7, -37.0, 1.0, 0.55, 0.8],
  [-32.2, 3.68, -31.5, 0.9, 0.5, 0.75], [-33.4, 3.65, -37.0, 0.9, 0.55, 0.8],
  [-16.5, 1.4, -31.2, 0.7, 1.0, 0.6], [-19.5, 1.2, -37.1, 0.7, 0.9, 0.7],
  [-22.2, 1.3, -31.25, 0.8, 0.85, 0.6], [-25.5, 1.2, -37.1, 0.8, 0.9, 0.7],
  [-28.8, 1.35, -31.25, 0.75, 0.9, 0.65], [-32.5, 1.25, -37.1, 0.8, 0.9, 0.7],
  [-36.5, 3.65, -30.1, 0.9, 0.55, 0.75], [-39.4, 3.7, -38.0, 1.0, 0.55, 0.8],
  [-42.8, 3.65, -30.3, 0.9, 0.5, 0.75], [-42.8, 1.2, -38.0, 0.8, 0.9, 0.65],
  [-36.8, 1.1, -30.2, 0.75, 0.85, 0.6], [-40.4, 1.2, -38.0, 0.8, 0.9, 0.65],
  [-14.4, 2.8, -31.5, 0.8, 0.9, 0.7], [-14.4, 2.8, -36.9, 0.8, 0.9, 0.7],
];
caveRockPlacements.forEach(([x, y, z, sx, sy, sz], index) => {
  caveRockDummy.position.set(x, y < 2 ? sy * 0.52 : y + 0.36, z);
  caveRockDummy.scale.set(sx, sy, sz);
  caveRockDummy.rotation.set(index * 0.17, index * 0.31, index * 0.11);
  caveRockDummy.updateMatrix();
  caveRockInstances.setMatrixAt(index, caveRockDummy.matrix);
});
caveRockInstances.instanceMatrix.needsUpdate = true;
cave.add(caveRockInstances);

// A handful of stalagmites frame the narrow route.
const caveSpikeGeometry = dripstoneGeometry().scale(.73,.82,.73);
const caveSpikeInstances = new THREE.InstancedMesh(caveSpikeGeometry, caveWallMaterial, 6);
const caveSpikeDummy = new THREE.Object3D();
const caveSpikePositions = [
  [-19.4, 0.42, -31.9, 0], [-27.8, 0.42, -36.6, 0],
  [-31.2, 0.42, -32.0, 0], [-37.0, 0.42, -37.8, 0],
  [-40.5, 0.42, -30.7, 0], [-42.0, 0.42, -37.8, 0],
];
caveSpikePositions.forEach(([x, y, z, tilt], index) => {
  caveSpikeDummy.position.set(x, y, z);
  caveSpikeDummy.rotation.set(tilt, index * 0.37, 0);
  caveSpikeDummy.updateMatrix();
  caveSpikeInstances.setMatrixAt(index, caveSpikeDummy.matrix);
});
caveSpikeInstances.instanceMatrix.needsUpdate = true;
cave.add(caveSpikeInstances);

// Natural entrance rim: broken rock masses replace the hard rectangular silhouette.
// The central opening stays clear so the existing tunnel and its gameplay route remain intact.
const caveEntranceGeometry = stoneMassGeometry();
const caveEntranceMaterial = caveRockScanMaterial({color:0xafb6ab,roughness:.93});
const caveEntranceInstances = new THREE.InstancedMesh(caveEntranceGeometry, caveEntranceMaterial, 14);
const caveEntranceDummy = new THREE.Object3D();
const caveEntranceRim = [
  [-13.55, 0.62, -37.35, 1.15, 0.82, 0.92],
  [-13.82, 1.18, -38.05, 0.88, 1.25, 0.78],
  [-13.62, 0.58, -31.05, 1.12, 0.78, 0.9],
  [-13.9, 1.22, -30.35, 0.9, 1.22, 0.82],
  [-13.95, 3.55, -37.2, 1.15, 0.78, 0.88],
  [-13.72, 4.02, -36.15, 1.0, 0.72, 0.92],
  [-13.8, 4.12, -34.55, 1.15, 0.7, 0.96],
  [-13.7, 4.0, -32.95, 1.05, 0.76, 0.9],
  [-14.0, 3.55, -31.55, 1.1, 0.8, 0.88],
  [-14.45, 2.15, -38.25, 0.72, 1.35, 0.82],
  [-14.5, 2.05, -30.15, 0.78, 1.3, 0.85],
  [-14.15, 4.35, -35.5, 0.92, 0.62, 0.9],
  [-14.25, 4.28, -33.2, 0.9, 0.66, 0.82],
  [-14.35, 4.18, -32.0, 0.82, 0.7, 0.82],
];
caveEntranceRim.forEach(([x, y, z, sx, sy, sz], index) => {
  caveEntranceDummy.position.set(x, y, z);
  caveEntranceDummy.scale.set(sx, sy, sz);
  caveEntranceDummy.rotation.set(index * 0.29, index * 0.43, index * 0.19);
  caveEntranceDummy.updateMatrix();
  caveEntranceInstances.setMatrixAt(index, caveEntranceDummy.matrix);
});
caveEntranceInstances.instanceMatrix.needsUpdate = true;
caveEntranceInstances.castShadow = true;
caveEntranceInstances.receiveShadow = true;
cave.add(caveEntranceInstances);

scene.add(cave);

// The green mineral pocket is a hazard: running the flashlight inside drains it faster.
const caveSporePocket = new THREE.Group();
caveSporePocket.position.set(-24.2, 0, -34.2);
addMineralDeposit(caveSporePocket,"spore");
cave.add(caveSporePocket);
for(const side of [-1,1]){
  const vein=new THREE.Group();
  vein.position.set(-24.2,.04,-34.2+side*3.1);
  vein.scale.set(.73,.65,.36);vein.rotation.y=side*.16;
  addMineralDeposit(vein,"spore");cave.add(vein);
}

// The old stone gate separates the tunnel from a small crystal chamber.
const caveGatePivot = new THREE.Group();
caveGatePivot.position.set(-34.8, 0, -34.2);
const caveGateSlab = new THREE.Mesh(
  new THREE.BoxGeometry(0.34, 2.72, 6.05),
  caveStoneMaterial({color:0xaaa79a,roughness:.95}),
);
caveGateSlab.position.y = 1.36;
caveGateSlab.castShadow = true;
caveGatePivot.add(caveGateSlab);
const caveGateRing = new THREE.Mesh(
  new THREE.TorusGeometry(0.42, 0.075, 6, 12),
  new THREE.MeshStandardMaterial({ color: 0x77705a, metalness: 0.45, roughness: 0.75 }),
);
caveGateRing.position.set(0.2, 1.35, 0);
caveGateRing.rotation.y = Math.PI / 2;
caveGatePivot.add(caveGateRing);
// An emergency ring on the chamber side restores old closed-gate checkpoints.
// Attached to the slab itself, no new collision or hidden portal.
const caveRearRelease=caveGateRing.clone();caveRearRelease.position.x=-.20;
caveRearRelease.visible=false;caveGatePivot.add(caveRearRelease);
const gateIron=new THREE.MeshStandardMaterial({color:0x4a402f,metalness:.32,roughness:.79});
for(const y of [.27,2.43]){
  const strap=new THREE.Mesh(new THREE.BoxGeometry(.045,.15,5.82),gateIron);
  strap.position.set(.194,y,0);caveGatePivot.add(strap);
}
for(const z of [-2.77,2.77]){
  const strap=new THREE.Mesh(new THREE.BoxGeometry(.055,2.46,.14),gateIron);
  strap.position.set(.194,1.36,z);caveGatePivot.add(strap);
}
cave.add(caveGatePivot);
const caveGateCollider = {
  type: "box", minX: -35.05 - PLAYER_RADIUS, maxX: -34.55 + PLAYER_RADIUS,
  minZ: -37.25 - PLAYER_RADIUS, maxZ: -31.15 + PLAYER_RADIUS,
};
colliders.push(caveGateCollider);

function setCaveGateVisual(open) {
  entityNavigator.invalidate();
  caveGatePivot.position.y = open ? 2.95 : 0;
  caveWheel.rotation.z = open ? Math.PI / 2 : 0;
  if (open && colliders.includes(caveGateCollider)) colliders.splice(colliders.indexOf(caveGateCollider), 1);
  else if (!open && !colliders.includes(caveGateCollider)) colliders.push(caveGateCollider);
}
function setCaveGateOpen(open) {
  if(open!==true||!canOpenCaveGate(caveState.getSnapshot(),camera.position,UNDERGROUND_Z,hasLineOfSightXZ)||healthSystem.getSnapshot().current<=0)return false;
  if (coopConnected && coopWorldState) {
    return commitSharedWorldChange("door_state_changed", "cave-stone-gate", open);
  }
  const current = persistedCoopWorldSnapshot ?? createCampaignWorldDefaults();
  current.doors["cave-stone-gate"] = open;
  persistedCoopWorldSnapshot = current;
  caveState.setGateOpen(open);
  setCaveGateVisual(open);
  statusLabel.textContent = t(open ? "STAROBYLÁ BRÁNA OTVORENÁ" : "BRÁNA ZATVORENÁ");
  return true;
}

// The miner's note, a wall-mounted wheel and the crystal reward are all contextual interactions.
const caveRecord = new THREE.Group();
caveRecord.position.set(-17.2, 0.92, -32.45);
addPaperEvidence(caveRecord,"miner's folded log",.38,.29,applyMatteHighlights(new THREE.MeshStandardMaterial({map:miningLogTexture(),color:0x95836a,roughness:1})));
cave.add(caveRecord);
const mineTimber=applyMatteHighlights(new THREE.MeshStandardMaterial({map:cabinBoardTexture(),roughness:.96,color:0x85745a}));
const recordStand=new THREE.Mesh(new THREE.BoxGeometry(.64,.90,.36),mineTimber);
recordStand.position.set(-17.2,.45,-32.45);
cave.add(recordStand);
const caveRecordStandCollider={type:"box",minX:-17.52-PLAYER_RADIUS,maxX:-16.88+PLAYER_RADIUS,minZ:-32.63-PLAYER_RADIUS,maxZ:-32.27+PLAYER_RADIUS};
colliders.push(caveRecordStandCollider);

const caveWheel = new THREE.Group();
caveWheel.position.set(-32.2, 1.35, -31.85);
addGateWheel(caveWheel);
cave.add(caveWheel);
addMineWheelMount(cave,-32.2,1.35,-31.85);

const caveCrystal = new THREE.Group();
caveCrystal.position.set(-40.2, 0.58, -34.2);
addMineralDeposit(caveCrystal,"sample");
cave.add(caveCrystal);

// Static collision boundaries keep the player in the carved tunnel and chamber.
colliders.push(
  { type: "box", minX: -35.0, maxX: -14.0, minZ: -38.25, maxZ: -37.55 },
  { type: "box", minX: -35.0, maxX: -14.0, minZ: -30.85, maxZ: -30.15 },
  { type: "box", minX: -44.3, maxX: -34.5, minZ: -38.85, maxZ: -38.15 },
  { type: "box", minX: -44.3, maxX: -34.5, minZ: -30.25, maxZ: -29.55 },
  { type: "circle", x: -19.4, z: -31.9, radius: 0.62 + PLAYER_RADIUS },
  { type: "circle", x: -27.8, z: -36.6, radius: 0.62 + PLAYER_RADIUS },
  { type: "circle", x: -31.2, z: -32.0, radius: 0.58 + PLAYER_RADIUS },
);

// Block 48 — the cave opens into a compact underground bunker and research lab.
const bunker = new THREE.Group();
const bunkerConcrete = facilityMaterial("concrete",0xbfc6b8);
const bunkerFloorMaterial = facilityMaterial("floor",0x91998f);
const bunkerFloor = new THREE.Mesh(facilityBox(34.0, 0.22, 8.7), bunkerFloorMaterial);
bunkerFloor.position.set(-61.0, -0.11, -34.2);
bunker.add(bunkerFloor);
const bunkerRoof = new THREE.Mesh(facilityBox(34.0, 0.46, 8.7), bunkerConcrete);
bunkerRoof.position.set(-61.0, 3.82, -34.2);
bunker.add(bunkerRoof);
for (const z of [-29.85, -38.55]) {
  const wall = new THREE.Mesh(facilityBox(34.0, 3.8, 0.58), bunkerConcrete);
  wall.position.set(-61.0, 1.9, z);
  bunker.add(wall);
}
const bunkerEndWall = new THREE.Mesh(facilityBox(0.46, 3.8, 8.7), bunkerConcrete);
bunkerEndWall.position.set(-77.8, 1.9, -34.2);
bunker.add(bunkerEndWall);

// The access corridor, bunker office and laboratory share one continuous floor.
const bunkerDoorSideMaterial = bunkerConcrete;
for (const z of [-38.35, -30.05]) {
  const side = new THREE.Mesh(facilityBox(0.46, 3.8, 2.6), bunkerDoorSideMaterial);
  side.position.set(-64.0, 1.9, z);
  bunker.add(side);
}
const bunkerDoorHeader = new THREE.Mesh(facilityBox(0.46, 1.0, 5.7), bunkerConcrete);
bunkerDoorHeader.position.set(-64.0, 3.3, -34.2);
bunker.add(bunkerDoorHeader);

// Sparse industrial details; instancing keeps the prop count inexpensive on Android.
const bunkerCrateGeometry = new THREE.BoxGeometry(0.9, 0.72, 0.82);
const bunkerCrateMaterial = facilityMaterial("steel",0x929780);
const bunkerCrates = new THREE.InstancedMesh(bunkerCrateGeometry, bunkerCrateMaterial, 5);
const bunkerCrateDummy = new THREE.Object3D();
[[-52.6, 0.36, -37.8], [-54.0, 0.36, -37.5], [-61.5, 0.36, -30.2], [-72.8, 0.36, -38.0], [-75.0, 0.36, -38.0]]
  .forEach(([x, y, z], index) => {
    bunkerCrateDummy.position.set(x, y, z);
    bunkerCrateDummy.rotation.y = index * 0.47;
    bunkerCrateDummy.updateMatrix();
    bunkerCrates.setMatrixAt(index, bunkerCrateDummy.matrix);
  });
bunkerCrates.instanceMatrix.needsUpdate = true;
bunker.add(bunkerCrates);

// Office desk, paper evidence and access card.
const bunkerDesk = new THREE.Mesh(
  facilityBox(1.7, .12, 0.88),
  facilityMaterial("steel",0x8e8d73),
);
bunkerDesk.position.set(-56.3, 0.99, -32.2);
bunker.add(bunkerDesk);
const bunkerKeycard = new THREE.Group();
bunkerKeycard.position.set(-56.3, 1.1, -32.2);
addKeycard(bunkerKeycard);
bunker.add(bunkerKeycard);

const bunkerRecordCabinet = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.0, 0.72), bunkerCrateMaterial);
bunkerRecordCabinet.position.set(-56.3, 0.5, -37.2);
bunker.add(bunkerRecordCabinet);
const bunkerRecord = new THREE.Group();
bunkerRecord.position.set(-56.3, 1.04, -37.2);
addPaperEvidence(bunkerRecord,"evacuation folder",.41,.30,facilityPaper("EVAKUÁCIA SEKTORA","INTERNÉ OZNÁMENIE 06",["Karta zostala na stole vedúceho.","Hlavný východ je zavalený.","Na hlasy zo šachty nereagovať."]));
// The printed page itself supplies the markings.
bunker.add(bunkerRecord);

// Heavy sliding blast door between the bunker office and the laboratory.
const bunkerLabDoorPivot = new THREE.Group();
bunkerLabDoorPivot.position.set(-64.0, 0, -34.2);
const bunkerLabDoor = new THREE.Mesh(
  facilityBox(0.32, 2.82, 5.55),
  facilityMaterial("steel",0xa9aea6,{metalness:.45}),
);
bunkerLabDoor.position.y = 1.41;
bunkerLabDoor.castShadow = true;
bunkerLabDoorPivot.add(bunkerLabDoor);
const bunkerDoorWindow = new THREE.Mesh(
  new THREE.BoxGeometry(0.035, 0.32, 1.25),
  new THREE.MeshStandardMaterial({ color: 0x192a2b, metalness: 0.25, roughness: 0.25, emissive: 0x142d2d, emissiveIntensity: 0.45 }),
);
bunkerDoorWindow.position.set(0.18, 1.78, 0);
bunkerLabDoorPivot.add(bunkerDoorWindow);
bunker.add(bunkerLabDoorPivot);
const bunkerLabDoorCollider = {
  type: "box", minX: -64.22 - PLAYER_RADIUS, maxX: -63.78 + PLAYER_RADIUS,
  minZ: -37.05 - PLAYER_RADIUS, maxZ: -31.35 + PLAYER_RADIUS,
};
colliders.push(bunkerLabDoorCollider);

// Laboratory benches and empty containment cylinders hint at the research that took place here.
const labBenchMaterial = facilityMaterial("steel",0xaeb8b0);
for (const z of [-37.1, -31.3]) {
  const bench = new THREE.Mesh(facilityBox(2.4, .11, 0.78), labBenchMaterial);
  bench.position.set(-68.7, .86, z);
  bunker.add(bench);
}
const podGlassMaterial = new THREE.MeshStandardMaterial({
  color: 0x9ab8b4, transparent: true, opacity: 0.18, roughness: 0.16, metalness: 0.18,
});
const podFrameMaterial = facilityMaterial("steel",0xabb9b0,{metalness:.43});
for (const z of [-31.3, -37.1]) {
  const pod = new THREE.Group();
  pod.position.set(-73.0, 0, z);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 2.05, 18, 1, true, z<-34?.8:0, z<-34?Math.PI*1.42:Math.PI*2), podGlassMaterial);
  glass.position.y = 1.35;
  pod.add(glass);
  for (const y of [0.34, 2.36]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.59, 0.075, 6, 18), podFrameMaterial);
    ring.position.y = y;
    ring.rotation.x = Math.PI / 2;
    pod.add(ring);
  }
  for(const [y,h] of [[.17,.34],[2.43,.17]]){
    const base=new THREE.Mesh(new THREE.CylinderGeometry(.65,.65,h,18),podFrameMaterial);
    base.position.y=y;pod.add(base);
  }
  for(const a of [0,Math.PI*.67,Math.PI*1.33]){
    const brace=new THREE.Mesh(facilityBox(.075,2.1,.075),podFrameMaterial);
    brace.position.set(.56*Math.cos(a),1.35,.56*Math.sin(a));pod.add(brace);
  }
  const platform=new THREE.Mesh(new THREE.CylinderGeometry(.44,.44,.06,18),labBenchMaterial);
  platform.position.y=.38;pod.add(platform);
  if(isTouchDevice)staticPropDrawsSaved.bunker+=mergeStaticProps(pod,pod.children.filter(o=>o.material===podFrameMaterial),"lumen-pod-frame");
  bunker.add(pod);
}

// Evidence report and a manual emergency power console at the back of the lab.
const labReport = new THREE.Group();
labReport.position.set(-68.7, 1.02, -37.1);
addPaperEvidence(labReport,"LUMEN acoustic report",.40,.29,facilityPaper("PROJEKT LUMEN","SPRÁVA 001 / REAKCIA NA ZVUK",["Vzorka L-01 reaguje na zvuk.","Poloha sa mení v uzavretej komore.","Núdzový okruh zostáva odpojený."]));
// The printed report supplies the markings.
bunker.add(labReport);

const bunkerPowerConsole = new THREE.Group();
bunkerPowerConsole.position.set(-75.45, 1.15, -37.3);
bunkerPowerConsole.rotation.y=-Math.PI/2;
addPowerConsoleHousing(bunkerPowerConsole);
const bunkerPowerLampMaterial = new THREE.MeshBasicMaterial({ color: 0x9b302b });
const bunkerPowerLamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), bunkerPowerLampMaterial);
bunkerPowerLamp.position.set(0.28, 0.72, -0.42);
bunkerPowerConsole.add(bunkerPowerLamp);
const bunkerConsoleButton = new THREE.Mesh(
  new THREE.BoxGeometry(0.08, 0.08, 0.32),
  new THREE.MeshStandardMaterial({ color: 0x9c9b8c, metalness: 0.7, roughness: 0.4 }),
);
bunkerConsoleButton.position.set(0.29, 0.58, 0.28);
bunkerPowerConsole.add(bunkerConsoleButton);
bunker.add(bunkerPowerConsole);

// The final terminal is deliberately inert until the emergency circuit is restored.
const lumenTerminal = new THREE.Group();
lumenTerminal.position.set(-76.45, 1.32, -34.2);
addTerminalHousing(lumenTerminal);
// A display is self-lit, not a painted metallic plate that washes out under
// the torch. Off is genuinely blank; powered archive text retains contrast.
const lumenTerminalScreenMaterial = new THREE.MeshBasicMaterial({color:0x101716,toneMapped:false});
const lumenScreenMap = facilityScreen();
const lumenTerminalScreen = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.62, 1.12), lumenTerminalScreenMaterial);
lumenTerminalScreen.position.set(0.19, 0.42, 0);
lumenTerminal.add(lumenTerminalScreen);
const lumenTerminalIndicator = new THREE.Mesh(
  new THREE.SphereGeometry(0.065, 8, 6),
  new THREE.MeshBasicMaterial({ color: 0x9b302b }),
);
lumenTerminalIndicator.position.set(0.2, -0.18, 0.48);
lumenTerminal.add(lumenTerminalIndicator);
bunker.add(lumenTerminal);

const bunkerLightMaterial = new THREE.MeshBasicMaterial({ color: facilityLighting(false).panel });
const bunkerLightPanels = [];
for (const x of [-49, -54.5, -59.0, -68.0, -73.0]) {
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.05, 0.34), bunkerLightMaterial);
  panel.position.set(x, 3.43, -34.2);
  bunker.add(panel);
  bunkerLightPanels.push(panel);
}
subterraneanDetails(cave,bunker);
// Passive egress paint is part of the mine, not a quest beacon or an extra
// battery. It helps even at zero charge without changing any locked passage.
const emergencyRoute=emergencyRouteArt(UNDERGROUND_Z);cave.add(emergencyRoute);
const setFacilityLighting=decorateFacility(bunker,bunkerLabDoorPivot,bunkerPowerConsole,lumenTerminal);
setFacilityLighting(false);
decorateBunkerArchitecture(bunker);
const lumenCircuitArt=buildLumenCircuitArt(bunker);
const coopRelayArt=createCoopRelayArt(bunker);
lumenCircuitArt.update(circuitFrom(bunkerState.getSnapshot()),0,true);
if(isTouchDevice){
  staticPropDrawsSaved.bunker+=mergeStaticProps(bunker,bunker.children.filter(o=>o.material===bunkerConcrete),"lumen-concrete-shell");
  staticPropDrawsSaved.bunker+=mergeStaticProps(bunker,bunker.children.filter(o=>o.material===labBenchMaterial),"lumen-benches");
}
scene.add(bunker);
// Optical response only: no change to AI flashlight perception or battery drain.
const bunkerTorchRay=new THREE.Raycaster(),torchDirection=new THREE.Vector3(),torchOrigin=new THREE.Vector3();
bunkerTorchRay.far=2.65;
const bunkerTorchSurfaces=[];
bunker.traverse(mesh=>{
  if(mesh.isMesh&&!mesh.isInstancedMesh&&!mesh.material.transparent)bunkerTorchSurfaces.push(mesh);
});
function bunkerTorchFactor(){
  if(camera.position.z<400||camera.position.x>-43||camera.position.x<-78)return 1;
  camera.updateMatrixWorld();
  flashlight.getWorldPosition(torchOrigin);
  flashlight.target.getWorldPosition(torchDirection).sub(torchOrigin).normalize();
  bunkerTorchRay.set(torchOrigin,torchDirection);
  const hit=bunkerTorchRay.intersectObjects(bunkerTorchSurfaces.filter(obj=>{
    let root=obj;while(root&&root!==bunker&&root.visible)root=root.parent;
    return root===bunker;
  }),false)[0];
  return torchNearFactor(hit?.distance??Infinity);
}

function setBunkerLabDoorVisual(open) {
  entityNavigator.invalidate();
  bunkerLabDoorPivot.position.y = open ? 2.95 : 0;
  bunkerLabDoorPivot.updateWorldMatrix(true,true);
  if (open && colliders.includes(bunkerLabDoorCollider)) colliders.splice(colliders.indexOf(bunkerLabDoorCollider), 1);
  else if (!open && !colliders.includes(bunkerLabDoorCollider)) colliders.push(bunkerLabDoorCollider);
}
function setBunkerPowerVisual(restored) {
  bunkerPowerLampMaterial.color.setHex(restored ? 0x55d78a : 0x9b302b);
  lumenTerminalScreenMaterial.map=restored?lumenScreenMap:null;
  lumenTerminalScreenMaterial.needsUpdate=true;
  lumenTerminalScreenMaterial.color.setHex(restored ? 0xffffff : 0x101716);
  lumenTerminalIndicator.material.color.setHex(restored ? 0x55d78a : 0x9b302b);
  bunkerLightMaterial.color.setHex(facilityLighting(restored).panel);
  setFacilityLighting(restored,restored?circuitEffects(getLumenCircuit().route).lighting:1);
  bunkerLightPanels.forEach((panel) => { panel.material = bunkerLightMaterial; });
  audioEngine.setFacilityPower(restored,circuitEffects(getLumenCircuit().route));
}
function setBunkerLabDoorOpen(open) {
  if (open && !bunkerState.getSnapshot().keycardFound) return false;
  if (bunkerState.getSnapshot().labDoorOpen === open) return false;
  if(!open&&closingDoorOccupied("bunker-lab-door")){statusLabel.textContent=t("BRÁNA JE BLOKOVANÁ");return false;}
  if (coopConnected && coopWorldState) return commitSharedWorldChange("door_state_changed", "bunker-lab-door", open);
  bunkerState.setLabDoorOpen(open);
  setBunkerLabDoorVisual(open);
  statusLabel.textContent = t(open ? "PRÍSTUP POVOLENÝ / LABORATÓRIUM" : "LABORATÓRIUM UZAMKNUTÉ");
  if (open) unlockCampaignMilestone("story-lab-access");
  return true;
}
function getLumenCircuit(){
  const doors=coopWorldState?.getSnapshot().doors??persistedCoopWorldSnapshot?.doors??{};
  return circuitFrom(bunkerState.getSnapshot(),doors);
}
function canUseLumenAction(id,pos=camera.position,state=getLumenCircuit()){
  return canOperateCircuit(id,state,pos,UNDERGROUND_Z,hasLineOfSightXZ);
}
function updateLumenArt(delta=0,snap=false){lumenCircuitArt.update(getLumenCircuit(),delta,snap);}
function performLumenAction(id){
  const action=LUMEN_ACTIONS[id];
  if(!action||!canUseLumenAction(id)||pendingWorldTargets.size>0)return false;
  if(id==="bunker-power-console")return setBunkerPowerRestored();
  if(coopConnected&&coopWorldState)return commitSharedWorldChange("door_state_changed",action.flag,action.value);
  const current=persistedCoopWorldSnapshot??createCurrentCoopWorldSnapshot();
  current.doors[action.flag]=action.value;persistedCoopWorldSnapshot=current;
  updateLumenArt();refreshCampaignObjective();
  statusLabel.textContent=t(id==="lumen-module"?"NÁHRADNÝ MODUL ZÍSKANÝ":id==="lumen-module-socket"?"MODUL ZAPOJENÝ":id==="lumen-route-quiet"?"ZVOLENÝ TICHÝ ARCHÍV":"ZVOLENÉ PLNÉ OSVETLENIE");
  return true;
}
function emitLumenStartup(){
  const p=LUMEN_ACTIONS["bunker-power-console"],effects=circuitEffects(getLumenCircuit().route);
  if(stalkStarted&&!stalkFinished&&(!coopConnected||coopController?.getSnapshot().role==="host"))
    entityPerception.emitNoise({x:p.x,z:p.z+UNDERGROUND_Z,loudness:effects.noise,kind:"lumen-power"});
}
function setBunkerPowerRestored() {
  if(!canUseLumenAction("bunker-power-console"))return false;
  if (coopConnected && coopWorldState) return commitSharedWorldChange("door_state_changed", "bunker-power", true);
  bunkerState.setPowerRestored(true);
  setBunkerPowerVisual(true);emitLumenStartup();updateLumenArt();
  statusLabel.textContent = t("NÚDZOVÉ NAPÁJANIE OBNOVENÉ");
  unlockCampaignMilestone("story-power-restored");
  return true;
}

colliders.push(
  { type: "box", minX: -78.05, maxX: -77.55, minZ: -39.9, maxZ: -28.5 },
  { type: "box", minX: -78.0, maxX: -44.0, minZ: -38.85, maxZ: -38.25 },
  { type: "box", minX: -78.0, maxX: -44.0, minZ: -30.15, maxZ: -29.55 },
  { type: "box", minX: -64.24 - PLAYER_RADIUS, maxX: -63.76 + PLAYER_RADIUS, minZ: -39.4, maxZ: -37.05 },
  { type: "box", minX: -64.24 - PLAYER_RADIUS, maxX: -63.76 + PLAYER_RADIUS, minZ: -31.35, maxZ: -29.0 },
  { type: "box", minX: -57.25, maxX: -55.35, minZ: -32.75, maxZ: -31.65 },
  { type: "box", minX: -57.0, maxX: -55.6, minZ: -37.62, maxZ: -36.78 },
  { type: "box", minX: -69.95, maxX: -67.45, minZ: -37.55, maxZ: -36.65 },
);

// Collision from the same layout as the new partition geometry. Every
// physical furnishing has solid bounds; the centre remains a retreat route.
const lumenNewColliders=[];
function lumenSolid(x,z,w,d){
  const c={type:"box",minX:x-w/2-PLAYER_RADIUS,maxX:x+w/2+PLAYER_RADIUS,minZ:z-d/2-PLAYER_RADIUS,maxZ:z+d/2+PLAYER_RADIUS};
  colliders.push(c);lumenNewColliders.push(c);
}
for(const p of lumenRoomLayout)lumenSolid(p.x,p.z,p.w+.18,p.d+.10);
lumenSolid(-68.7,-31.3,2.4,.78);
for(const z of [-31.3,-37.1])lumenSolid(-73,z,1.3,1.3);
lumenSolid(-75.4,-37.15,2.1,.75);
lumenSolid(-76.45,-34.2,.46,1.55);
// The socket is part of the same south-bay console footprint.
lumenSolid(-71.6,-31.2,.88,.40);
lumenSolid(-71.6,-37.2,.88,.40);

// Keep tunnel geometry, interactables and physics on the same isolated level.
cave.position.z = bunker.position.z = UNDERGROUND_Z;
const tunnelCap = new THREE.Mesh(new THREE.BoxGeometry(.4,6,9.5),caveWallMaterial);
tunnelCap.position.set(-13.9,2,-34.2);
cave.add(tunnelCap);
placeColliders(tunnelStart,0,UNDERGROUND_Z);

// Physical hiding furniture: the two beds are part of the shared village
// geometry; the steel locker uses the same fixed collision volume for both
// clients and for the entity. Its front opens only during the interaction.
const hideSpots=hidingSpots(sites,villageOffsets,UNDERGROUND_Z);
const lockerSpot=hideSpots.find(s=>s.kind==="locker");
const lockerRoot=new THREE.Group(),lockerDoor=new THREE.Group();
lockerRoot.position.set(lockerSpot.x,0,lockerSpot.z);
const lockerPaint=facilityMaterial("steel",0x576954,{metalness:.22,roughness:.83});
const lockerEdge=new THREE.MeshStandardMaterial({color:0x303a33,roughness:.9});
function lockerPart(root,mat,x,y,z,w,h,d){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  mesh.position.set(x,y,z);root.add(mesh);return mesh;
}
for(const side of [-1,1])lockerPart(lockerRoot,lockerPaint,side*.54,1.08,0,.08,2.1,1.04);
lockerPart(lockerRoot,lockerPaint,0,1.08,.49,1.08,2.1,.07);
for(const y of [.05,2.11])lockerPart(lockerRoot,lockerPaint,0,y,0,1.12,.09,1.06);
lockerDoor.position.set(-.53,0,-.52);lockerRoot.add(lockerDoor);
lockerPart(lockerDoor,lockerPaint,.53,.59,0,1.05,1.1,.075);
lockerPart(lockerDoor,lockerPaint,.53,1.69,0,1.05,.87,.075);
for(const side of [.05,1.01])lockerPart(lockerDoor,lockerEdge,side,1.2,0,.08,.23,.09);
for(const y of [1.155,1.245])lockerPart(lockerDoor,lockerEdge,.53,y,-.014,.86,.018,.055);
lockerPart(lockerDoor,lockerEdge,.91,1.09,-.08,.055,.26,.09);
if(isTouchDevice){
  staticPropDrawsSaved.locker=mergeStaticProps(lockerRoot,lockerRoot.children.filter(o=>o.material===lockerPaint),"locker-shell");
  for(const mat of [lockerPaint,lockerEdge])staticPropDrawsSaved.locker+=mergeStaticProps(lockerDoor,lockerDoor.children.filter(o=>o.material===mat),"locker-door");
}
scene.add(lockerRoot);
colliders.push({type:"box",minX:lockerSpot.x-.56-PLAYER_RADIUS,maxX:lockerSpot.x+.56+PLAYER_RADIUS,
  minZ:lockerSpot.z-.53-PLAYER_RADIUS,maxZ:lockerSpot.z+.53+PLAYER_RADIUS});
const houseStart = colliders.length;
function addCabinCollider(minX, maxX, minZ, maxZ) {
  colliders.push({
    type: "box", minX: minX - PLAYER_RADIUS, maxX: maxX + PLAYER_RADIUS,
    minZ: minZ - PLAYER_RADIUS, maxZ: maxZ + PLAYER_RADIUS,
  });
}
addCabinCollider(-2.82, -2.48, -39.45, -34.55);
addCabinCollider(2.48, 2.82, -39.45, -34.55);
addCabinCollider(-2.6, 2.6, -39.58, -39.28);
addCabinCollider(-2.6, -0.68, -34.74, -34.5);
addCabinCollider(0.68, 2.6, -34.74, -34.5);
addCabinCollider(-2.6, -0.65, -37.22, -37.02);
addCabinCollider(0.65, 2.6, -37.22, -37.02);
addCabinCollider(1.68, 2.4, -36.645, -34.995);
addCabinCollider(-2.3, -1.0, -38.78, -38.32);
const cabinEntryDoorCollider = { type: "box", minX: -0.68 - PLAYER_RADIUS, maxX: 0.68 + PLAYER_RADIUS, minZ: -34.82 - PLAYER_RADIUS, maxZ: -34.55 + PLAYER_RADIUS };
const cabinStoreDoorCollider = { type: "box", minX: -0.68 - PLAYER_RADIUS, maxX: 0.68 + PLAYER_RADIUS, minZ: -37.22 - PLAYER_RADIUS, maxZ: -37.02 + PLAYER_RADIUS };
colliders.push(cabinEntryDoorCollider, cabinStoreDoorCollider);
placeColliders(houseStart,houseOffset.x,houseOffset.z);
// The abandoned ranger's storage chest is a real solid obstacle. Its top
// is low enough to see over standing, but it occludes a crouched player.
const supplyCoverX=village.x-3.2,supplyCoverZ=village.z+4.7;
const supplyCoverY=floorAt(supplyCoverX,supplyCoverZ);
const supplyCover={ minX:supplyCoverX-.69,maxX:supplyCoverX+.69,
  minZ:supplyCoverZ-.35,maxZ:supplyCoverZ+.35,top:supplyCoverY+1.28 };
const lowCoverBoxes=[supplyCover];
const supplyCoverCollider={type:"box",minX:supplyCover.minX-PLAYER_RADIUS,maxX:supplyCover.maxX+PLAYER_RADIUS,
  minZ:supplyCover.minZ-PLAYER_RADIUS,maxZ:supplyCover.maxZ+PLAYER_RADIUS,lowCover:true};
colliders.push(supplyCoverCollider);
const rangerChest=new THREE.Group();
rangerChest.position.set(supplyCoverX,supplyCoverY,supplyCoverZ);
const chestWood=new THREE.MeshStandardMaterial({color:0x817767,map:cabinBoardTexture(),roughness:.95});
const chestIron=new THREE.MeshStandardMaterial({color:0x42413a,metalness:.45,roughness:.82});
function chestPart(w,h,d,x,y,z,material){
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z);rangerChest.add(mesh);
}
chestPart(1.38,1.14,.70,0,.61,0,chestWood);
chestPart(1.38,.10,.70,0,1.23,0,chestWood);
for(const x of [-.54,.54])chestPart(.085,1.2,.72,x,.64,0,chestIron);
chestPart(.22,.15,.025,0,1.13,.365,chestIron);
if(isTouchDevice){
  staticPropDrawsSaved.chest=0;
  for(const mat of [chestWood,chestIron])staticPropDrawsSaved.chest+=mergeStaticProps(rangerChest,rangerChest.children.filter(o=>o.material===mat),"ranger-chest");
}
scene.add(rangerChest);


function setCabinDoorVisual(doorId, open) {
  entityNavigator.invalidate();
  const entry = doorId === "entry";
  const pivot = entry ? cabinEntryDoor : cabinStoreDoorPivot;
  const collider = entry ? cabinEntryDoorCollider : cabinStoreDoorCollider;
  pivot.rotation.y = open ? Math.PI / 2 : 0;
  if (open && colliders.includes(collider)) colliders.splice(colliders.indexOf(collider), 1);
  else if (!open && !colliders.includes(collider)) colliders.push(collider);
}
function cabinDoorTargetId(doorId) {
  return doorId === "entry" ? "cabin-entry-door" : "cabin-storeroom-door";
}
function closingDoorOccupied(targetId){
  const collider=targetId==="cabin-entry-door"?cabinEntryDoorCollider:targetId==="cabin-storeroom-door"?cabinStoreDoorCollider:
    targetId==="cave-stone-gate"?caveGateCollider:targetId==="bunker-lab-door"?bunkerLabDoorCollider:null;
  if(!collider)return false;
  const actors=[camera.position];
  if(stalkStarted&&stalkSpawned&&!stalkFinished&&entityGroup.visible)actors.push(entityGroup.position);
  if(coopConnected)for(const peer of [remoteSnapshotBuffer.latest(),remoteSnapshotBuffer.sample()]){
    if(peer)actors.push({x:peer.position[0],z:peer.position[2]});
  }
  return physicalDoorOccupied(collider,actors);
}
function setCabinDoorOpen(doorId, open) {
  if (doorId === "storeroom" && open && !cabinState.getSnapshot().storeroomKeyFound) return false;
  const key = doorId === "entry" ? "entryDoorOpen" : "storeroomDoorOpen";
  if (cabinState.getSnapshot()[key] === open) return false;
  if(!open&&closingDoorOccupied(cabinDoorTargetId(doorId))){statusLabel.textContent=t("DVERE SÚ BLOKOVANÉ / CESTA MUSÍ BYŤ VOĽNÁ");return false;}
  if (coopConnected && coopWorldState) {
    if (!commitSharedWorldChange("door_state_changed", cabinDoorTargetId(doorId), open)) return false;
    // Guest intent is not a confirmed visual or collision transition.
    statusLabel.textContent=t(coopController?.getSnapshot().role==="guest"?"ČAKÁM NA POTVRDENIE DVERÍ":open?"DREVENÉ DVERE OTVORENÉ":"DREVENÉ DVERE ZATVORENÉ");
    return true;
  } else {
    const current = persistedCoopWorldSnapshot ?? createCampaignWorldDefaults();
    current.doors[cabinDoorTargetId(doorId)] = open;
    persistedCoopWorldSnapshot = current;
  }
  cabinState.setDoor(doorId, open);
  setCabinDoorVisual(doorId, open);
  refreshCampaignObjective();
  statusLabel.textContent = t(open ? "DREVENÉ DVERE OTVORENÉ" : "DREVENÉ DVERE ZATVORENÉ");
  return true;
}

const cabinLight = new THREE.PointLight(0xd58d4e, 3.2, 8, 2);
cabinLight.position.set(0, 2.35, -36.2);
cabinLight.position.add(houseOffset);
scene.add(cabinLight);
function setCabinRadioResponseVisual(active) {
  radioSignalMaterial.color.setHex(active ? 0x8dd6a0 : 0xb18a54);
  radioSignalLampMaterial.color.setHex(active ? 0x63d88b : 0x39251a);
  cabinRadioMeter.update(active?"tuned":"idle",0,true);
}
function setCabinRadioChoiceVisual(outcome) {
  const palette = {
    answer: [0xffc36a, 0xffa43d],
    silence: [0x9caec2, 0x708eaa],
    discord: [0xd28b9d, 0xb84f70],
  };
  const colors = palette[outcome];
  if (!colors) return;
  radioSignalMaterial.color.setHex(colors[0]);
  radioSignalLampMaterial.color.setHex(colors[1]);
  cabinRadioMeter.update(outcome,0,true);
  setSignalMastOutcomeVisual(outcome);
}

// The red signal mast is visible through the gate before the deep-woods area is unlocked.
const signalMast = new THREE.Group();
const mastMaterial = new THREE.MeshStandardMaterial({ color: 0x252a27, metalness: 0.48, roughness: 0.82 });
const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.2, 8.5, 7), mastMaterial);
mastPole.position.y = 4.25;
mastPole.castShadow = true;
signalMast.add(mastPole);
const mastCrossbar = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.12), mastMaterial);
mastCrossbar.position.set(0, 6.7, 0);
signalMast.add(mastCrossbar);
const mastBeaconMaterial = new THREE.MeshBasicMaterial({ color: 0xc13b32 });
const mastBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mastBeaconMaterial);
mastBeacon.position.y = 8.55;
signalMast.add(mastBeacon);
signalMast.position.set(tower.x+6,0,tower.z-4);
scene.add(signalMast);
const mastBeaconLight = new THREE.PointLight(0xb83a32, 2.1, 20, 2);
mastBeaconLight.position.copy(signalMast.position).y = 8.55;
scene.add(mastBeaconLight);

// A small receiver is the campaign's return point. It changes only after the final
// facility transmission has been recovered, and its state is saved in shared milestones.
const mastReceiver = new THREE.Group();
mastReceiver.position.set(tower.x+6,0,tower.z-2);
const mastReceiverBody = new THREE.Mesh(
  new THREE.BoxGeometry(0.52, 1.05, 0.34),
  new THREE.MeshStandardMaterial({ color: 0x343b35, metalness: 0.72, roughness: 0.48 }),
);
mastReceiverBody.position.y = 0.55;
mastReceiver.add(mastReceiverBody);
const mastReceiverScreenMaterial = new THREE.MeshStandardMaterial({
  color: 0x241d19, emissive: 0x35120d, emissiveIntensity: 0.45, metalness: 0.25, roughness: 0.3,
});
const mastReceiverScreen = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.32, 0.24), mastReceiverScreenMaterial);
mastReceiverScreen.position.set(0.27, 0.68, 0);
mastReceiver.add(mastReceiverScreen);
const mastGlass=new THREE.Mesh(new THREE.PlaneGeometry(.236,.312),sharedArchitectureMaterial("window-glass"));
mastGlass.position.set(.281,.68,0);mastGlass.rotation.y=Math.PI/2;mastGlass.name="weathered-glass";
mastReceiver.add(mastGlass);
const mastReceiverAntenna = new THREE.Mesh(
  new THREE.CylinderGeometry(0.018, 0.028, 0.68, 6),
  mastMaterial,
);
mastReceiverAntenna.position.set(-0.13, 1.36, 0);
mastReceiverAntenna.rotation.z = -0.12;
mastReceiver.add(mastReceiverAntenna);
scene.add(mastReceiver);
function setSignalMastResponseVisual(active) {
  const color = active ? 0x83c99a : 0xc13b32;
  mastBeaconMaterial.color.setHex(color);
  mastBeaconLight.color.setHex(active ? 0x73c990 : 0xb83a32);
  mastBeaconLight.intensity = active ? 4.1 : 2.1;
  mastReceiverScreenMaterial.color.setHex(active ? 0x173b2b : 0x241d19);
  mastReceiverScreenMaterial.emissive.setHex(active ? 0x24784a : 0x35120d);
  mastReceiverScreenMaterial.emissiveIntensity = active ? 1.25 : 0.45;
}
function setSignalMastOutcomeVisual(outcome){
  const state=campaignSignalAftermath(outcome);if(!state)return;
  mastBeaconMaterial.color.setHex(state.beacon);
  mastBeaconLight.color.setHex(state.beacon);mastBeaconLight.intensity=state.intensity;
  mastReceiverScreenMaterial.color.setHex(state.screen);
  mastReceiverScreenMaterial.emissive.setHex(state.emissive);mastReceiverScreenMaterial.emissiveIntensity=state.emission;
}
function inCabinFrontRoom() {
  const x = camera.position.x - village.x;
  const z = camera.position.z - village.z;
  return Math.abs(x) < 2.48 && z > -.12 && z < 2.45;
}

const cabinRadioWorldPosition = new THREE.Vector3(2.1, 0.9, -35.82).add(houseOffset);
interactionSystem.register({
  id: "cabin-radio-return", priority: 3, radius: 2.5,
  getPosition: () => cabinRadioWorldPosition,
  isVisible: () => inCabinFrontRoom() && hasCampaignMilestone(getCampaignUnlockedAreas(), "story-mast-return")
    && !hasCampaignMilestone(getCampaignUnlockedAreas(), "story-cabin-response"),
  getPrompt: () => ({
    description: "STARÝ RÁDIOVÝ PRIJÍMAČ / NOVÁ FREKVENCIA",
    actionLabel: "NALADIŤ SIGNÁL",
    disabled: false,
    ariaLabel: "Naladiť novú frekvenciu na starom rádiu",
  }),
  action: () => {
    if (!hasCampaignMilestone(getCampaignUnlockedAreas(), "story-mast-return")) return false;
    if (!unlockCampaignMilestone("story-cabin-response")) return false;
    statusLabel.textContent = t("RÁDIOVÝ SIGNÁL ZACHYTENÝ / ZÁZNAM ULOŽENÝ");
    return true;
  },
});

interactionSystem.register({
  id: "cabin-radio-choice", priority: 3, radius: 2.5,
  getPosition: () => cabinRadioWorldPosition,
  isVisible: () => inCabinFrontRoom() && hasCampaignMilestone(getCampaignUnlockedAreas(), "story-cabin-response")
    && !hasCampaignMilestone(getCampaignUnlockedAreas(), "story-radio-decision"),
  getPrompt: () => {
    const localSlot = coopController?.getSnapshot().localPlayerSlot ?? "player-1";
    return {
      description: "RÁDIO / ZACHYTENÁ ODPOVEĎ",
      actionLabel: canSubmitRadioChoice(getCampaignUnlockedAreas(), localSlot)
        ? "ROZHODNÚŤ SA" : "ČAKÁ SA NA DRUHÉHO HRÁČA",
      disabled: !canSubmitRadioChoice(getCampaignUnlockedAreas(), localSlot),
      ariaLabel: "Rozhodnúť, ako odpovedať na zachytený signál",
    };
  },
  action: () => openRadioChoice(),
});

interactionSystem.register({
  id: "signal-mast-return", priority: 3, radius: 3.2,
  getPosition: () => mastReceiver.position,
  isVisible: () => hasCampaignMilestone(getCampaignUnlockedAreas(), "story-last-transmission")
    && !hasCampaignMilestone(getCampaignUnlockedAreas(), "story-mast-return"),
  getPrompt: () => ({
    description: "SIGNÁLNA VEŽA / PRIJÍMAČ ZNOVA VYSIELA",
    actionLabel: "SKONTROLOVAŤ PRIJÍMAČ",
    disabled: false,
    ariaLabel: "Skontrolovať prijímač signálnej veže",
  }),
  action: () => {
    if (!hasCampaignMilestone(getCampaignUnlockedAreas(), "story-last-transmission")) return false;
    if (!unlockCampaignMilestone("story-mast-return")) return false;
    statusLabel.textContent = t("SIGNÁLNA VEŽA OBNOVENÁ / NOVÁ ODOZVA");
    return true;
  },
});

// After the decision, the same receiver remains physically inspectable. No
// new unlock or vote is possible; the message is derived from the shared result.
interactionSystem.register({id:"signal-mast-aftermath",priority:3,radius:2.4,
  getPosition:()=>mastReceiver.position,
  isVisible:()=>hasCampaignMilestone(getCampaignUnlockedAreas(),"story-radio-decision"),
  getPrompt:()=>({description:"SIGNÁLNA VEŽA / UZAVRETÝ PRÍPAD",actionLabel:"OVERIŤ STAV KANÁLA",disabled:false,ariaLabel:"Overiť stav kanála"}),
  action:()=>{const state=campaignSignalAftermath(getRadioChoiceOutcome(getCampaignUnlockedAreas()));return state&&showJournalPage("ambient-inspect-signal-aftermath",{
    eyebrow:"STRÁŽNA VEŽA / KONEČNÝ STAV PRIJÍMAČA",title:state.title,paragraphs:[state.summary,"Výsledok poslednej voľby je uložený. K zisteným fyzickým stopám sa môžete vrátiť bez opakovania rozhodnutia."],
    signature:"— uzavretý prípad / lokálny záznam",status:state.title});}
});

// Sparse stars are rendered as points so they stay inexpensive.
const starPositions = [];
for (let index = 0; index < 260; index += 1) {
  starPositions.push(
    (random() - 0.5) * 150,
    18 + random() * 48,
    (random() - 0.5) * 150,
  );
}
const starGeometry = new THREE.BufferGeometry();
starGeometry.setAttribute(
  "position",
  new THREE.Float32BufferAttribute(starPositions, 3),
);
const stars = new THREE.Points(
  starGeometry,
  new THREE.PointsMaterial({
    color: 0xb9c6bd,
    size: 0.16,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.72,
  }),
);
scene.add(stars);

function isBlocked(x, z) {
  if (blocked(x,z) || valley.obstacles.contains(x,z)) {
    return true;
  }

  return colliders.some((collider) => {
    if (collider.type === "circle") {
      const dx = x - collider.x;
      const dz = z - collider.z;
      return dx * dx + dz * dz < collider.radius * collider.radius;
    }

    return (
      x > collider.minX &&
      x < collider.maxX &&
      z > collider.minZ &&
      z < collider.maxZ
    );
  });
}

function isHumanShelter(x,z){return inCellar(x,z)||inAttic(x,z);}
function hasLineOfSightXZ(fromX, fromZ, toX, toZ, ignoreLowCover=false,ignoreCollider=null) {
  if(inCellar(fromX,fromZ)!==inCellar(toX,toZ)||inAttic(fromX,fromZ)!==inAttic(toX,toZ))return false;
  if (onDeck(tower,fromX,fromZ)!==onDeck(tower,toX,toZ)) return false;
  if ((fromZ>400)!==(toZ>400)) return false;
  if (!clearSight(colliders, PLAYER_RADIUS, fromX, fromZ, toX, toZ, c=>c!==ignoreCollider&&(!ignoreLowCover||!c.lowCover))) return false;
  const steps = Math.ceil(Math.hypot(toX-fromX,toZ-fromZ) / 0.35);
  const a = floorAt(fromX,fromZ), b = floorAt(toX,toZ);
  for (let i=1; i<steps; i++) {
    const t=i/steps, x=fromX+(toX-fromX)*t, z=fromZ+(toZ-fromZ)*t;
    if (valley.obstacles.contains(x,z) || floorAt(x,z)>a+(b-a)*t+1.6) return false;
  }
  return true;
}

// Entity visual ray uses eye elevations; movement and attacks still use
// full-width physical collision. The crate protects only while it lies
// between the actual positions, not by a global invisibility flag.
// Browser-native positional cues use the actual camera orientation and
// existing wall/terrain data; no heavy per-source HRTF DSP on mobile.
function playWorldCue(kind,position,maxDistance=24){
  if(!position)return audioEngine.playCue(kind);
  const dx=position.x-camera.position.x,dz=position.z-camera.position.z,d=Math.hypot(dx,dz);
  if(d>maxDistance)return false;
  const look=camera.getWorldDirection(new THREE.Vector3());
  const occluded=d>3&&!hasLineOfSightXZ(camera.position.x,camera.position.z,position.x,position.z,true);
  return audioEngine.playSpatialCue(kind,dx,dz,look.x,look.z,occluded,maxDistance);
}
function soundSurface(x,z){
  if(inCellar(x,z))return {surface:"cave",inCave:true,inFacility:false,cabin:false,below:true,onPlatform:false};
  if(inAttic(x,z))return {surface:"wood",inCave:false,inFacility:false,cabin:true,below:true,onPlatform:false};
  const onPlatform=onDeck(tower,x,z),below=z>400,site=sites.find(p=>Math.abs(p.x-x)<(p.kind==='cave'?2:9)&&z>=p.z-11&&z<=p.z+(p.kind==='cave'?0:5));
  const inCave=site?.kind==='cave'||below&&x>=-44,inFacility=site?.kind==='facility'||below&&x< -44,cabin=inTimberBuilding(x,z);
  return {surface:inFacility?'metal':inCave?'cave':onPlatform||cabin||onBridge(x,z)||onFishingPier(x,z)?'wood':trailDistance(x,z)<2.1?'trail':'forest',inCave,inFacility,cabin,below,onPlatform};
}
function hasEntityVisualSight(fromX,fromZ,toX,toZ,targetCrouching=false){
  if(!hasLineOfSightXZ(fromX,fromZ,toX,toZ,true))return false;
  const source={x:fromX,z:fromZ,y:floorAt(fromX,fromZ)+1.72};
  const target={x:toX,z:toZ,y:floorAt(toX,toZ)+stanceProfile(targetCrouching).eyeHeight};
  return !lowCoverBoxes.some(box=>lowCoverBlocksSight(box,source,target));
}
function remoteHideOccupant(spot){
  const r=coopConnected?remoteSnapshotBuffer.sample():null;
  return Boolean(r&&hidingSpotAt(hideSpots,{x:r.position[0],z:r.position[2]},r.crouching)?.id===spot.id);
}
function mayEnterHide(spot){
  return canEnterHiding({spot,player:camera.position,blocked:isBlocked,clear:hasLineOfSightXZ,
    entity:entityGroup.position,entityVisible:entityGroup.visible&&stalkStarted&&!stalkFinished,entityState:entityAI.getSnapshot().state,
    visibleToEntity:hasEntityVisualSight(entityGroup.position.x,entityGroup.position.z,camera.position.x,camera.position.z,crouching),
    occupied:remoteHideOccupant(spot)});
}
function mayLeaveHide(spot){
  return !isBlocked(spot.entry.x,spot.entry.z)&&!(entityGroup.visible&&
    Math.hypot(entityGroup.position.x-spot.entry.x,entityGroup.position.z-spot.entry.z)<1.02);
}
function useHideSpot(spot){
  if(activeHiding){
    if(activeHiding.spot!==spot||activeHiding.phase!=="hidden"||!mayLeaveHide(spot))return false;
    activeHiding={spot,phase:"exiting",elapsed:0,from:camera.position.toArray(),to:[spot.entry.x,floorAt(spot.entry.x,spot.entry.z)+stanceProfile(true).eyeHeight,spot.entry.z]};
    audioEngine.playCue(spot.kind==="locker"?"door":"cloth",{gain:.38});return true;
  }
  if(!mayEnterHide(spot)||!isGrounded||entityCaught)return false;
  activeHiding={spot,phase:"entering",elapsed:0,from:camera.position.toArray(),to:[spot.x,floorAt(spot.x,spot.z)+spot.eye,spot.z]};
  releaseAllTouchInputs();pressedKeys.clear();
  setCrouching(true);setFlashlightEnabled(false);audioEngine.playCue(spot.kind==="locker"?"door":"cloth",{gain:.38});
  for(const button of [crouchButton,jumpButton,sprintButton,flashlightButton])button.disabled=true;
  entityPerception.emitNoise({x:spot.entry.x,z:spot.entry.z,loudness:.13,kind:"quiet-step"});
  return true;
}
for(const spot of hideSpots)interactionSystem.register({
  id:spot.id,priority:12,radius:1.45,getPosition:()=>activeHiding?.spot===spot?spot:spot.entry,
  isVisible:()=>!activeHiding||activeHiding.spot===spot,
  getPrompt:()=>{
    const active=activeHiding?.spot===spot;
    const available=active?activeHiding.phase==="hidden"&&mayLeaveHide(spot):mayEnterHide(spot);
    return {description:spot.label,actionLabel:active?(activeHiding.phase!=="hidden"?"CHRÁNIM SA…":available?"OPUSTIŤ ÚKRYT":"POČKAJ / VÝCHOD BLOKOVANÝ"):available?"SKRYŤ SA":"TERAZ SA NEDÁ SKRYŤ",
      disabled:!available,ariaLabel:active?"Opustiť fyzický úkryt":"Skryť sa v úkryte"};
  },
  action:()=>useHideSpot(spot)
});
function updateHiding(delta){
  if(!activeHiding)return false;
  const h=activeHiding;
  if(h.phase==="hidden")return true;
  if((!touchPlaying&&!controls.isLocked)||journalOpen||inventoryOpen||!pauseMenu.hidden)return true;
  h.elapsed+=delta;const progress=Math.min(1,h.elapsed/.78);
  camera.position.fromArray(hidingPose(h.from,h.to,progress,h.spot.kind,h.phase==="entering"));
  isGrounded=true;verticalVelocity=0;
  if(h.spot.kind==="locker")lockerDoor.rotation.y=Math.sin(progress*Math.PI)*1.3;
  if(progress===1){
    lockerDoor.rotation.y=0;
    if(h.phase==="entering"){
      h.phase="hidden";camera.lookAt(h.spot.x+h.spot.look.x,camera.position.y,h.spot.z+h.spot.look.z);
      statusLabel.textContent=t("V ÚKRYTE / POČÚVAJ");
    }else{
      activeHiding=null;stanceEyeHeight=stanceProfile(true).eyeHeight;
      for(const button of [crouchButton,jumpButton,sprintButton,flashlightButton])button.disabled=false;
      flashlightButton.disabled=flashlightCharge<=0;
      statusLabel.textContent=t("MIMO ÚKRYTU / ZOSTAŇ POTICHU");
    }
  }
  return true;
}
function localSprintIntent(){
  return sprintIntent(crouching,pressedKeys.has("ShiftLeft")||pressedKeys.has("ShiftRight"),touchSprint.active,gamepadInput.sprint);
}

function updateMovement(delta) {
  // A tap can finish between two capped callbacks. Consume it once, even
  // if the action is now blocked, so no jump leaks out of a modal or cover.
  const touchJumpPressed=pendingTouchJump!==null;
  pendingTouchJump=null;
  if(coopSessionSuspended)return;
  const localCoopStatus = coopConnected && latestCoopReviveSnapshot
    ? latestCoopReviveSnapshot.players.find((player) => player.slot === coopController?.getSnapshot().localPlayerSlot)?.status
    : "active";
  if (localCoopStatus && localCoopStatus !== "active") {
    releaseAllTouchInputs();
    pressedKeys.clear();
    return;
  }
  if (consumableSystem.isActive()) {
    const movementRequested = Math.abs(joystickX) > 0.12 || Math.abs(joystickY) > 0.12
      || Math.hypot(gamepadInput.move.x,gamepadInput.move.y)>.12 || touchSprint.active || touchJumpPressed || gamepadInput.sprint || gamepadJump
      || ["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "ShiftLeft", "ShiftRight", "Space"].some((key) => pressedKeys.has(key));
    if (movementRequested) consumableSystem.cancel("movement");
    else return;
  }
  if (orientationOverlay?.hidden===false || journalOpen || inventoryOpen || evidenceArchiveOpen || !pauseMenu.hidden || (!controls.isLocked && !touchPlaying)) return;
  if(updateHiding(delta))return;
  const startX = camera.position.x;
  const startZ = camera.position.z;
  const wasGrounded = isGrounded;
  const onPlatform = onDeck(tower,startX,startZ);
  const canStep = (x,z) => {
    if(onPlatform)return onDeck(tower,x,z);
    if(isBlocked(x,z))return false;
    if(entityGroup.visible&&!entityCaught
      &&((z>400)===(entityGroup.position.z>400))
      &&Math.abs(floorAt(x,z)-entityGroup.position.y)<1.5){
      const next=Math.hypot(x-entityGroup.position.x,z-entityGroup.position.z);
      const current=Math.hypot(camera.position.x-entityGroup.position.x,camera.position.z-entityGroup.position.z);
      if(next<.75&&next<=current)return false;
    }
    return true;
  };

  const sprintRequested = localSprintIntent();
  const stance=stanceProfile(crouching,flashlightOn);
  const forward = (Number(pressedKeys.has("KeyW")) - Number(pressedKeys.has("KeyS"))) - joystickY - gamepadInput.move.y;
  const sideways = (Number(pressedKeys.has("KeyD")) - Number(pressedKeys.has("KeyA"))) + joystickX + gamepadInput.move.x;

  movementDirection.set(0, 0, 0);

  if (forward !== 0 || sideways !== 0) {
    if (touchPlaying) {
      camera.getWorldDirection(forwardDirection);
    } else {
      controls.getDirection(forwardDirection);
    }
    forwardDirection.y = 0;
    forwardDirection.normalize();

    rightDirection.crossVectors(forwardDirection, worldUp).normalize();

    movementDirection
      .addScaledVector(forwardDirection, forward)
      .addScaledVector(rightDirection, sideways)
      .normalize();

    const isSprinting = sprintRequested && staminaSystem.canSprint();
    const speed = isSprinting ? 6.1 : stance.speed;
    const distance = speed * delta * Math.min(1,Math.hypot(forward,sideways));

    const nextX = camera.position.x + movementDirection.x * distance;
    if (canStep(nextX, camera.position.z)) {
      camera.position.x = nextX;
    }

    const nextZ = camera.position.z + movementDirection.z * distance;
    if (canStep(camera.position.x, nextZ)) {
      camera.position.z = nextZ;
    }
  }

  stanceEyeHeight=stepStanceHeight(stanceEyeHeight,stance.eyeHeight,delta);
  const eyeLevel = stanceEyeHeight + floorAt(camera.position.x, camera.position.z);
  if (isGrounded) camera.position.y = eyeLevel;
  if ((pressedKeys.has("Space") || touchJumpPressed || gamepadJump) && isGrounded && !crouching && !isHumanShelter(camera.position.x,camera.position.z)) {
    audioEngine.playJump();
    entityPerception.emitNoise({ x: camera.position.x, z: camera.position.z, loudness: 0.9, kind: "jump" });
    verticalVelocity = 5.1;
    isGrounded = false;
  }

  gamepadJump=false; // controller jump is an edge, not automatic repeated hops
  if (!isGrounded) {
    verticalVelocity -= 14 * delta;
    camera.position.y += verticalVelocity * delta;

    if (camera.position.y <= eyeLevel) {
      camera.position.y = eyeLevel;
      verticalVelocity = 0;
      isGrounded = true;
    }
  }

  const actualDistance = Math.hypot(camera.position.x - startX, camera.position.z - startZ);
  const moving = actualDistance > 0.0008;
  const sprinting = sprintRequested && staminaSystem.canSprint() && moving;
  if (moving && isGrounded) {
    playerNoiseClock += delta;
    const noiseInterval = sprinting ? 0.34 : stance.interval;
    if (playerNoiseClock >= noiseInterval) {
      playerNoiseClock %= noiseInterval;
      entityPerception.emitNoise({
        x: camera.position.x,
        z: camera.position.z,
        loudness: sprinting ? 1 : stance.noise,
        kind: sprinting ? "sprint" : crouching ? "quiet-step" : "footstep",
      });
    }
  } else {
    playerNoiseClock = 0;
  }
  // The change listener already paints a value change. Idle frames only
  // need to respond to the sprint button changing state.
  const stamina=staminaSystem.update(delta,{draining:sprinting,recovering:!sprintRequested,active:true});
  staminaHud.classList.toggle("is-visible",stamina.current<stamina.max-.01||sprintRequested);
  const {x:listenerX,z:listenerZ}=camera.position;
  const {surface,inCave,inFacility,cabin,below}=soundSurface(listenerX,listenerZ);
  const zone = inFacility ? "facility" : inCave ? "cave" : onPlatform ? "tower" : cabin ? "cabin"
    : listenerX > 145 && listenerZ < 158 ? "darkwood" : "forest";
  audioEngine.setEnvironment(inFacility ? "facility" : inCave ? "cave" : "forest");
  camera.getWorldDirection(forwardDirection);
  const waterMuted=below||inFacility||inCave||cabin||onPlatform;
  audioEngine.updateWaterAmbience(waterAmbienceGain(waterMuted?Infinity:shoreDistance(listenerX,listenerZ),waterMuted));
  audioEngine.updateSoundscape(zone, entityGroup.position.x - listenerX, entityGroup.position.z - listenerZ,
    forwardDirection.x, forwardDirection.z);
  audioEngine.updateFootsteps(moving,sprinting,isGrounded,delta,surface,crouching);
  audioEngine.updatePlayerStress(delta,staminaSystem.getSnapshot().ratio,healthSystem.getSnapshot().ratio,sprinting);
  if (!wasGrounded && isGrounded) {
    audioEngine.playLanding(surface);
    entityPerception.emitNoise({ x: camera.position.x, z: camera.position.z, loudness: 1.15, kind: "landing" });
  }
}

function setFlashlightEnabled(enabled) {
  flashlightOn = Boolean(enabled) && flashlightCharge > 0;
  flashlight.visible = flashlightOn;
  flashlightFill.visible = flashlightOn;
  updateOpticalSlots();
  flashlightButton.classList.toggle("is-pressed", flashlightOn);
  flashlightButton.textContent = t(flashlightCharge <= 0 ? "VYBITÁ" : flashlightOn ? "SVETLO" : "BATERKA");
  flashlightButton.disabled = Boolean(activeHiding) || flashlightCharge <= 0;
  flashlightButton.setAttribute("aria-label", t(flashlightCharge <= 0
    ? "Batéria baterky je vybitá"
    : flashlightOn ? "Vypnúť baterku" : "Zapnúť baterku"));
  flashlightButton.setAttribute("aria-pressed", String(flashlightOn));
}

function updateBatteryHud() {
  const roundedCharge = Math.ceil(flashlightCharge);
  const isLow = flashlightCharge <= FLASHLIGHT_LOW_THRESHOLD && flashlightCharge > FLASHLIGHT_CRITICAL_THRESHOLD;
  const isCritical = flashlightCharge <= FLASHLIGHT_CRITICAL_THRESHOLD;
  batteryFill.style.width = `${flashlightCharge / FLASHLIGHT_MAX_CHARGE * 100}%`;
  batteryValue.textContent = `${roundedCharge}%`;
  batteryHud.classList.toggle("is-low", isLow);
  batteryHud.classList.toggle("is-critical", isCritical);
  batteryHud.classList.toggle("is-visible", flashlightOn || isLow || isCritical);
  batteryWarning.hidden = !isLow && !isCritical;
  batteryWarning.textContent = t(isCritical ? (flashlightCharge <= 0 ? "BATÉRIA VYBITÁ" : "BATÉRIA KRITICKÁ") : "BATÉRIA SLABNE");
  batteryTrack.setAttribute("aria-valuenow", String(roundedCharge));
  batteryTrack.setAttribute("aria-valuetext", isCritical
    ? `${roundedCharge} percent, batéria kriticky nízka`
    : isLow ? `${roundedCharge} percent, batéria slabne` : `${roundedCharge} percent`);
  setFlashlightEnabled(flashlightOn);
}

function updateStaminaHud(snapshot = staminaSystem.getSnapshot()) {
  gameRoot.dataset.visualExhausted=String(snapshot.exhausted);
  const roundedStamina = Math.ceil(snapshot.current);
  staminaFill.style.width = `${snapshot.ratio * 100}%`;
  staminaValue.textContent = `${roundedStamina}%`;
  staminaHud.classList.toggle("is-exhausted", snapshot.exhausted);
  const sprintHeld = pressedKeys.has("ShiftLeft") || pressedKeys.has("ShiftRight");
  staminaHud.classList.toggle("is-visible", snapshot.current < snapshot.max - 0.01 || sprintHeld);
  staminaHud.setAttribute("aria-valuenow", String(roundedStamina));
  staminaHud.setAttribute("aria-valuetext", snapshot.exhausted ? "Výdrž vyčerpaná, uvoľni beh na obnovenie" : `${roundedStamina} percent`);
}

function updateHealthHud(snapshot = healthSystem.getSnapshot()) {
  gameRoot.dataset.visualCritical=String(snapshot.condition==="critical");
  const roundedHealth = Math.ceil(snapshot.current);
  healthFill.style.width = `${snapshot.ratio * 100}%`;
  healthValue.textContent = `${roundedHealth}%`;
  healthHud.classList.toggle("is-injured", snapshot.condition === "injured");
  healthHud.classList.toggle("is-critical", snapshot.condition === "critical");
  healthHud.classList.toggle("is-incapacitated", snapshot.incapacitated);
  healthHud.setAttribute("aria-valuenow", String(roundedHealth));
  healthHud.setAttribute("aria-valuetext", `${roundedHealth} percent, ${snapshot.condition}`);
}

function addFlashlightCharge(amount = FLASHLIGHT_BATTERY_RESTORE) {
  const safeAmount = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  const previous = flashlightCharge;
  flashlightCharge = Math.min(FLASHLIGHT_MAX_CHARGE, flashlightCharge + safeAmount);
  updateBatteryHud();
  return flashlightCharge - previous;
}

let notebookCollected = false;
let cabinRecordRead = false;
const cabinKey = new THREE.Group();
cabinKey.position.set(2.03, 0.965, -35.24);
cabinKey.scale.setScalar(.71);
addKey(cabinKey).position.y=-.025;
cabinKey.position.add(houseOffset);
scene.add(cabinKey);cabinKey.visible=false;
const cabinPuzzleArt=createCabinPuzzleArt(village);cabinPuzzleArt.root.visible=false;scene.add(cabinPuzzleArt.root);
const cabinPuzzlePositions=Object.fromEntries(Object.entries(CABIN_PUZZLE_TARGETS).map(([id,t])=>[id,new THREE.Vector3(village.x+t.x,t.y,village.z+t.z)]));
function updateCabinPuzzleVisual(delta=0,snap=false){
  const state=cabinState.getSnapshot();
  const near=Math.hypot(camera.position.x-village.x,camera.position.z-village.z)<34;
  cabinPuzzleArt.update(state,delta,{snap,visible:near});
  cabinKey.visible=near&&state.caseOpen&&!state.storeroomKeyFound&&cabinPuzzleArt.lidReady();
}
function cabinPuzzleLocalSound(id){
  const position=cabinPuzzlePositions[id];
  if(!position)return;
  if((!coopConnected||coopController?.getSnapshot().role==="host")&&stalkStarted&&!stalkFinished
    &&(id==="cabin-case-latch"||id==="cabin-case-lid"))entityPerception.emitNoise({x:position.x,z:position.z,loudness:.44,kind:"interaction"});
}
function applyCabinPuzzleAction(id){
  const actions={"cabin-tool":()=>cabinState.markToolFound(),"cabin-case-latch":()=>cabinState.unlatchCase(),
    "cabin-case-lid":()=>cabinState.openCase(),"cabin-key":()=>cabinState.markKeyFound(),"cabin-route-map":()=>cabinState.markRouteRead()};
  if(!actions[id]?.())return false;
  updateCabinPuzzleVisual();cabinPuzzleLocalSound(id);refreshCampaignObjective();return true;
}
function performCabinPuzzleAction(id){
  if(!canCabinPuzzleAction(cabinState.getSnapshot(),id,camera.position,village))return false;
  const mechanism=id==="cabin-case-latch"||id==="cabin-case-lid";
  if(coopConnected&&coopWorldState)return commitSharedWorldChange(mechanism?"door_state_changed":"pickup_collected",id,mechanism?true:undefined);
  if(!applyCabinPuzzleAction(id))return false;
  if(id==="cabin-route-map")recordArchiveEvidence(id);
  statusLabel.textContent=t({"cabin-tool":"SERVISNÝ NÁSTROJ ZÍSKANÝ","cabin-case-latch":"ZÁPADKA UVOLNENÁ",
    "cabin-case-lid":"VEKO OTVORENÉ","cabin-key":"KĽÚČ OD SKLADU ZÍSKANÝ","cabin-route-map":"MAPA PREČÍTANÁ / ZÁPADNÝ MOST"}[id]);
  return true;
}
const cabinRecord = new THREE.Group();
cabinRecord.position.set(1.94, 0.94, -36.38);
addCabinDocument(cabinRecord);
cabinRecord.position.add(houseOffset);
scene.add(cabinRecord);
// Both existing evidence anchors now belong to one physical abandoned camp.
const introCampArt=createIntroCamp(floorAt);
const scenicFx=createLocalScenicFx(scene,{
  hearth:[INTRO_CAMP.hearth.x,floorAt(INTRO_CAMP.hearth.x,INTRO_CAMP.hearth.z)+.095,INTRO_CAMP.hearth.z],
  // Actual exposed ends of two LUMEN caged tube fixtures.
  sockets:[[-54.5+.65,3.35,UNDERGROUND_Z-34.32],[-68-.65,3.35,UNDERGROUND_Z-34.08]]
});
scene.add(introCampArt.root);
const introCampColliders=campColliders(PLAYER_RADIUS);
colliders.push(...introCampColliders);
const [notebookStation,recordingStation]=INTRO_STATIONS;
const introStationArt=INTRO_STATIONS.map(s=>{
  const art=createIntroStation(s,floorAt(s.x,s.z));
  art.visible=false;scene.add(art);return art;
});
const introStationColliders=INTRO_STATIONS.map(s=>introStationCollider(s,PLAYER_RADIUS));
colliders.push(...introStationColliders);
const notebook = new THREE.Group();
notebook.position.set(notebookStation.x,floorAt(notebookStation.x,notebookStation.z)+notebookStation.top+.125,notebookStation.z+.02);
notebook.rotation.x=.30;
addNotebook(notebook,applyMatteHighlights(new THREE.MeshStandardMaterial({
  map:notebookPageTexture(),color:0x9b8d71,roughness:1
})));
scene.add(notebook);

// A battered microcassette recorder left beside the first trail marks.
const fieldRecording = new THREE.Group();
fieldRecording.position.set(recordingStation.x,floorAt(recordingStation.x,recordingStation.z)+recordingStation.top+.085,recordingStation.z);
fieldRecording.rotation.y = -0.42;
addRecorder(fieldRecording);
scene.add(fieldRecording);
const campTorchSurfaces=[];
for(const group of [introCampArt.root,...introStationArt,notebook,fieldRecording]){
  group.traverse(mesh=>{
    if(mesh.isMesh&&!mesh.isInstancedMesh&&!mesh.material.transparent)campTorchSurfaces.push(mesh);
  });
  group.updateWorldMatrix(true,true);
}

interactionSystem.register({
  id: "field-notebook",
  priority: 2,
  radius: 2.7,
  getPosition: () => notebook.position,
  isVisible: () => !notebookCollected && !pendingWorldTargets.has("field-notebook"),
  getPrompt: () => ({
    description: "POĽNÝ ZÁPISNÍK / TÁBOR 04",
    actionLabel: "OTVORIŤ ZÁPISNÍK",
    disabled: false,
    ariaLabel: "Otvoriť starý poľný zápisník",
  }),
  action: openJournal,
});

const cabinEntryDoorPosition = new THREE.Vector3(0, 1, -34.55).add(houseOffset);
const cabinStoreDoorPosition = new THREE.Vector3(0, 1, -37.12).add(houseOffset);
interactionSystem.register({
  id: "cabin-entry-door", priority: 4, radius: 2.7,
  getPosition: () => cabinEntryDoorPosition,
  getPrompt: () => ({
    description: "VCHOD DO OPUSTENEJ CHATY",
    actionLabel: cabinState.getSnapshot().entryDoorOpen ? closingDoorOccupied("cabin-entry-door")?"DVERE SÚ BLOKOVANÉ":"ZATVORIŤ DVERE" : "OTVORIŤ DVERE",
    disabled: pendingWorldTargets.has("cabin-entry-door")||cabinState.getSnapshot().entryDoorOpen&&closingDoorOccupied("cabin-entry-door"),
    ariaLabel: "Otvoriť alebo zatvoriť vstupné dvere chaty",
  }),
  action: () => setCabinDoorOpen("entry", !cabinState.getSnapshot().entryDoorOpen),
});
interactionSystem.register({
  id: "cabin-storeroom-door", priority: 4, radius: 2.5,
  getPosition: () => cabinStoreDoorPosition,
  getPrompt: () => ({
    description: "DVERE DO SKLADU",
    actionLabel: !cabinState.getSnapshot().storeroomKeyFound ? "ZAMKNUTÉ / NÁJDI KĽÚČ"
      : cabinState.getSnapshot().storeroomDoorOpen ? closingDoorOccupied("cabin-storeroom-door")?"DVERE SÚ BLOKOVANÉ":"ZATVORIŤ DVERE" : "OTVORIŤ DVERE",
    disabled: !cabinState.getSnapshot().storeroomKeyFound || pendingWorldTargets.has("cabin-storeroom-door")||cabinState.getSnapshot().storeroomDoorOpen&&closingDoorOccupied("cabin-storeroom-door"),
    ariaLabel: "Otvoriť alebo zatvoriť dvere do skladu",
  }),
  action: () => cabinState.getSnapshot().storeroomKeyFound
    && setCabinDoorOpen("storeroom", !cabinState.getSnapshot().storeroomDoorOpen),
});
interactionSystem.register({
  id: "field-recording-01",
  priority: 3,
  radius: 2.35,
  getPosition: () => fieldRecording.position,
  isVisible: () => !evidenceArchive.getSnapshot().discoveredEvidence.includes("field-recording-01")
    && !pendingWorldTargets.has("field-recording-01"),
  getPrompt: () => ({
    description: "KAZETOVÝ ZÁZNAMNÍK / STÔL SPOJENIA",
    actionLabel: "PREHRAŤ NAHRÁVKU",
    disabled: false,
    ariaLabel: "Prehrať nájdenú kazetovú nahrávku",
  }),
  action: openFieldRecording,
});
interactionSystem.register({
  id: "cabin-record", priority: 3, radius: 2.25,
  getPosition: () => cabinRecord.position,
  isVisible: () => inCabinFrontRoom() && !cabinRecordRead && !pendingWorldTargets.has("cabin-record"),
  getPrompt: () => ({
    description: "POZNÁMKA PRI RÁDIOVOM PRIJÍMAČI",
    actionLabel: "PREČÍTAŤ ZÁZNAM",
    disabled: false,
    ariaLabel: "Prečítať starú poznámku v chate",
  }),
  action: openCabinRecord,
});
// All five actions use the existing single contextual interaction button.
// The case's actual latch and lid are shown in 3D and move with their state.
for(const [id,description,label] of [
  ["cabin-tool","SERVISNÝ NÁSTROJ NA HÁKU","ZOBRAŤ NÁSTROJ"],
  ["cabin-case-latch","ZASEKNUTÁ KOVOVÁ ZÁPADKA","UVOĽNIŤ NÁSTROJOM"],
  ["cabin-case-lid","ODISTENÝ SERVISNÝ KUFRÍK","ODKLOPIŤ VEKO"],
  ["cabin-key","MOSADZNÝ KĽÚČ V KUFRÍKU","ZOBRAŤ KĽÚČ OD SKLADU"],
  ["cabin-route-map","MAPA TRASY NA POLICI","PREČÍTAŤ MAPU"],
]){
  interactionSystem.register({id,priority:5,radius:CABIN_PUZZLE_TARGETS[id].radius,
    getPosition:()=>cabinPuzzlePositions[id],
    isVisible:()=>canCabinPuzzleAction(cabinState.getSnapshot(),id,camera.position,village)
      &&!pendingWorldTargets.has(id)&&(id!=="cabin-key"||cabinPuzzleArt.lidReady()),
    getPrompt:()=>({description,actionLabel:label,disabled:false,ariaLabel:label}),
    action:()=>id==="cabin-route-map"?openCabinRouteMap():performCabinPuzzleAction(id),
  });
}

interactionSystem.register({
  id: "cave-record", priority: 3, radius: 2.25,
  getPosition: () => caveRecord.getWorldPosition(new THREE.Vector3()),
  isVisible: () => !caveState.getSnapshot().recordRead && !pendingWorldTargets.has("cave-record"),
  getPrompt: () => ({
    description: "STARÝ ŤAŽOBNÝ ZÁZNAM",
    actionLabel: "PREČÍTAŤ ZÁZNAM",
    disabled: false,
    ariaLabel: "Prečítať záznam starého baníka",
  }),
  action: () => {
    if (caveState.getSnapshot().recordRead) return false;
    return showJournalPage("cave-record", {
      eyebrow: "ŤAŽOBNÝ DENNÍK / ZÁZNAM 12",
      title: "ZELENÝ PRACH",
      paragraphs: [
        "Zelené žily v stene vypúšťajú jemný prach. Keď sa rozvíri, svetlo v baterke slabne dvakrát rýchlejšie. V tej chodbe sa nezdržuj.",
        "Kamennú bránu ovláda koleso pri severnej stene. Bez tohto záznamu by si ho možno ani neskúsil otočiť. Za bránou je komora, ktorú sme mali nechať zatvorenú.",
      ],
      signature: "— zápis baníka, dátum nečitateľný",
      status: "OBJAVENÝ ŤAŽOBNÝ ZÁZNAM",
    });
  },
});
interactionSystem.register({
  id: "cave-wheel", priority: 4, radius: 2.3,
  getPosition: () => caveWheel.getWorldPosition(new THREE.Vector3()),
  getPrompt: () => ({
    description: "STARÉ OVLÁDACIE KOLESO",
    actionLabel: caveState.getSnapshot().gateOpen ? "BRÁNA JE OTVORENÁ"
      : caveState.getSnapshot().recordRead ? "OTOČIŤ KOLESOM" : "ZAMKNUTÉ / PREČÍTAJ ZÁZNAM",
    disabled: !canOpenCaveGate(caveState.getSnapshot(),camera.position,UNDERGROUND_Z,hasLineOfSightXZ)
      || pendingWorldTargets.has("cave-stone-gate"),
    ariaLabel: "Otvoriť kamennú bránu ovládacím kolesom",
  }),
  action: () => setCaveGateOpen(true),
});
interactionSystem.register({id:"cave-wheel-rear",priority:4,radius:CAVE_GATE_CONTROLS.rear.radius,
  getPosition:()=>({x:CAVE_GATE_CONTROLS.rear.x,y:1.68,z:UNDERGROUND_Z+CAVE_GATE_CONTROLS.rear.z}),
  isVisible:()=>camera.position.x<=-35.55&&!caveState.getSnapshot().gateOpen&&camera.position.z>400,
  getPrompt:()=>({description:"NÚDZOVÉ OVLÁDACIE OKO / KOMORA",actionLabel:"UVOLNIŤ KAMENNÚ BRÁNU",
    disabled:!canOpenCaveGate(caveState.getSnapshot(),camera.position,UNDERGROUND_Z,hasLineOfSightXZ)||pendingWorldTargets.has("cave-stone-gate"),ariaLabel:"Uvoľniť kamennú bránu z vnútornej strany"}),
  action:()=>setCaveGateOpen(true)});
interactionSystem.register({
  id: "bunker-keycard", priority: 4, radius: 2.25,
  getPosition: () => bunkerKeycard.getWorldPosition(new THREE.Vector3()),
  isVisible: () => !bunkerState.getSnapshot().keycardFound && !pendingWorldTargets.has("bunker-keycard"),
  getPrompt: () => ({
    description: "PRÍSTUPOVÁ KARTA / VÝSKUMNÝ KOMPLEX",
    actionLabel: "ZOBRAŤ KARTU",
    disabled: false,
    ariaLabel: "Zobrať prístupovú kartu do laboratória",
  }),
  action: () => {
    if (coopConnected && coopWorldState) return commitSharedWorldChange("pickup_collected", "bunker-keycard");
    bunkerState.markKeycardFound();
    bunker.remove(bunkerKeycard);
    statusLabel.textContent = t("PRÍSTUPOVÁ KARTA ZÍSKANÁ");
    return true;
  },
});
interactionSystem.register({
  id: "bunker-record", priority: 3, radius: 2.2,
  getPosition: () => bunkerRecord.getWorldPosition(new THREE.Vector3()),
  isVisible: () => !bunkerState.getSnapshot().bunkerRecordRead && !pendingWorldTargets.has("bunker-record"),
  getPrompt: () => ({
    description: "ZÁZNAM VEDÚCEHO ZARIADENIA",
    actionLabel: "PREČÍTAŤ ZÁZNAM",
    disabled: false,
    ariaLabel: "Prečítať záznam vedúceho bunkra",
  }),
  action: () => showJournalPage("bunker-record", {
    eyebrow: "BUNKER / INTERNÉ OZNÁMENIE 06",
    title: "EVAKUÁCIA SEKTORA",
    paragraphs: [
      "Všetci pracovníci sa mali presunúť do laboratória. Hlavný východ je zavalený a vonkajší rádiový signál sa opakuje v slučke.",
      "Prístupová karta vedúceho zostala na stole. Ak sa ozve hlas z ventilačnej šachty, nereagujte. Záznamy o projekte LUMEN sa nesmú dostať mimo komplexu.",
    ],
    signature: "— bezpečnostná služba / posledná zmena",
    status: "OBJAVENÝ ZÁZNAM BUNKRA",
  }),
});
interactionSystem.register({
  id: "bunker-lab-door", priority: 4, radius: 2.6,
  getPosition: () => bunkerLabDoorPivot.getWorldPosition(new THREE.Vector3()),
  getPrompt: () => ({
    description: "LABORATÓRIUM / BEZPEČNOSTNÁ BRÁNA",
    actionLabel: bunkerState.getSnapshot().labDoorOpen ? closingDoorOccupied("bunker-lab-door")?"BRÁNA JE BLOKOVANÁ":"ZATVORIŤ BRÁNU"
      : bunkerState.getSnapshot().keycardFound ? "POUŽIŤ PRÍSTUPOVÚ KARTU" : "ZAMKNUTÉ / NÁJDI KARTU",
    disabled: (!bunkerState.getSnapshot().keycardFound && !bunkerState.getSnapshot().labDoorOpen)
      || pendingWorldTargets.has("bunker-lab-door") || bunkerState.getSnapshot().powerRestored||bunkerState.getSnapshot().labDoorOpen&&closingDoorOccupied("bunker-lab-door"),
    ariaLabel: "Otvoriť alebo zatvoriť bezpečnostnú bránu laboratória",
  }),
  action: () => setBunkerLabDoorOpen(!bunkerState.getSnapshot().labDoorOpen),
});
interactionSystem.register({
  id: "lab-report", priority: 3, radius: 2.25,
  getPosition: () => labReport.getWorldPosition(new THREE.Vector3()),
  isVisible: () => bunkerState.getSnapshot().labDoorOpen && !bunkerState.getSnapshot().reportRead
    && !pendingWorldTargets.has("lab-report"),
  getPrompt: () => ({
    description: "VÝSKUMNÁ SPRÁVA / PROJEKT LUMEN",
    actionLabel: "PREČÍTAŤ SPRÁVU",
    disabled: false,
    ariaLabel: "Prečítať výskumnú správu projektu Lumen",
  }),
  action: () => showJournalPage("lab-report", {
    eyebrow: "LABORATÓRIUM / SPRÁVA 001",
    title: "REAKCIA NA ZVUK",
    paragraphs: [
      "Vzorka L-01 nereaguje na svetlo ani pohyb. Aktivuje sa iba pri opakovanom zvukovom impulze. Po každom teste sa jej poloha mení, hoci pozorovacia komora zostáva uzamknutá.",
      "Núdzový modul M-07 zostal na servisnom stole. Archív má dva okruhy: tichý udrží len slabé svetlo; plné osvetlenie rozsvieti chodby, ale jeho hluk môže prilákať vzorku. Záznam posledného testu sprístupní ktorýkoľvek. Ak počuješ vlastný hlas, test sa už začal.",
    ],
    signature: "— výskumný tím / projekt LUMEN",
    status: "PROJEKT LUMEN / NOVÁ STOPA",
  }),
});
// Each switch is a physical, context-sensitive target. No extra permanent HUD.
for(const [id,p] of Object.entries(LUMEN_ACTIONS)){
  const labels={"lumen-module":["SERVISNÝ MODUL M-07","ZOBRAŤ MODUL"],"lumen-module-socket":["ZÁSUVKA ARCHÍVU","ZAPOJIŤ MODUL"],
    "lumen-route-quiet":["TICHÝ ARCHÍV / SLABŠIE SVETLO","ZVOLIŤ TICHÝ OKRUH"],
    "lumen-route-bright":["PLNÉ OSVETLENIE / HLUČNÝ OKRUH","ZVOLIŤ PLNÉ SVETLO"],
    "bunker-power-console":["NÚDZOVÝ ROZVÁDZAČ","OBNOVIŤ NAPÁJANIE"]};
  interactionSystem.register({id,priority:5,radius:p.radius,getPosition:()=>({x:p.x,y:p.y,z:p.z+UNDERGROUND_Z}),
    isVisible:()=>{const s=getLumenCircuit();return s.access&&!s.powered&&(id!=="lumen-module"||!s.moduleRecovered);},
    getPrompt:()=>{
      const s=getLumenCircuit(),available=canUseLumenAction(id)&&pendingWorldTargets.size===0;
      let reason=!s.report?"PREČÍTAJ VÝSKUMNÚ SPRÁVU":!s.moduleRecovered&&id!=="lumen-module"?"CHÝBA MODUL M-07":
        id==="lumen-module-socket"&&s.moduleMounted?"MODUL ZAPOJENÝ":id==="lumen-route-quiet"&&s.route==="quiet"||id==="lumen-route-bright"&&s.route==="bright"?"REŽIM ZVOLENÝ":
        id==="bunker-power-console"&&!s.moduleMounted?"ZAPOJ MODUL":id==="bunker-power-console"&&!s.route?"ZVOĽ OKRUH":"NEDOSTUPNÉ / PRÍĎ BLIŽŠIE";
      return {description:labels[id][0],actionLabel:available?labels[id][1]:reason,disabled:!available,ariaLabel:available?labels[id][1]:reason};
    },action:()=>performLumenAction(id)});
}

interactionSystem.register({
  id: "lumen-terminal", priority: 4, radius: 2.35,
  getPosition: () => lumenTerminal.getWorldPosition(new THREE.Vector3()),
  isVisible: () => bunkerState.getSnapshot().powerRestored
    && !hasCampaignMilestone(getCampaignUnlockedAreas(), "story-last-transmission"),
  getPrompt: () => ({
    description: "RIADIACI TERMINÁL / POSLEDNÝ ZÁZNAM",
    actionLabel: "PREHRAŤ ZÁZNAM",
    disabled: pendingWorldTargets.has("story-last-transmission"),
    ariaLabel: "Prehrať posledný záznam projektu Lumen",
  }),
  action: () => showJournalPage("lumen-transmission", {
    eyebrow: "PROJEKT LUMEN / AUTOMATICKÝ ZÁZNAM 009",
    title: "NEODPOVEDAJTE",
    paragraphs: [
      "Ak sa v lese ozve hlas člena vášho tímu, neodpovedajte. Vzorka dokáže napodobniť hlas aj spôsob reči. Zariadenie jej neposkytlo mená operátorov. Napriek tomu ich vyslovila správne.",
      "Posledná veta je zaznamenaná hlasom jedného z operátorov: „Neotváraj. Ja som ešte vonku.“ Časová pečiatka je o tri hodiny neskôr než výpadok napájania. V zázname sú uvedené dve aktívne osoby.",
    ],
    signature: "— automatický archív / LUMEN",
    status: "POSLEDNÝ ZÁZNAM / SIGNÁL IDENTIFIKUJE DVOCH OPERÁTOROV",
  }),
});

interactionSystem.register({
  id: "cave-crystal", priority: 3, radius: 2.35,
  getPosition: () => caveCrystal.getWorldPosition(new THREE.Vector3()),
  isVisible: () => !caveState.getSnapshot().crystalFound && !pendingWorldTargets.has("cave-crystal"),
  getPrompt: () => ({
    description: "NEZNÁMY MODRASTÝ MINERÁL",
    actionLabel: "ODLOMIŤ VZORKU",
    disabled: false,
    ariaLabel: "Zobrať vzorku neznámeho minerálu",
  }),
  action: () => {
    if (coopConnected && coopWorldState) return commitSharedWorldChange("pickup_collected", "cave-crystal");
    caveState.markCrystalFound();
    cave.remove(caveCrystal);
    statusLabel.textContent = t("MINERÁLNY VZORKA ZÍSKANÁ");
    return true;
  },
});

// Four optional independent sources, registered with the same contextual
// interaction system as the campaign. The current room and physical floor are
// part of validation, so a clue cannot be read through a wall or from the tower base.
const investigationPositions=investigationSites({village,tower,villageOffsets,undergroundZ:UNDERGROUND_Z,deckY:DECK_Y});
const investigationArt=createInvestigationArt(investigationPositions);
for(const object of investigationArt.values())scene.add(object);
function refreshInvestigationArt(){
  const discovered=evidenceArchive.getSnapshot().discoveredEvidence;
  for(const [id,object] of investigationArt)object.visible=!discovered.includes(id);
}
function canReadInvestigation(site,player=camera.position,pickups=evidenceArchive.getSnapshot().discoveredEvidence,areas=getCampaignUnlockedAreas()){
  return mayReadInvestigation(site,player,pickups,areas);
}
for(const site of investigationPositions){
  const entry=investigationRecord(site.id);
  interactionSystem.register({id:site.id,priority:3,radius:1.25,
    getPosition:()=>site.approach,
    isVisible:()=>canReadInvestigation(site)&&!pendingWorldTargets.has(site.id),
    getPrompt:()=>({description:entry.label,actionLabel:"PREČÍTAŤ STOPU",ariaLabel:"Prečítať stopu: "+entry.title,disabled:false}),
    action:()=>canReadInvestigation(site)&&showJournalPage(site.id,{...entry,status:"PÁTRANIE / NOVÁ NEZÁVISLÁ STOPA"}),
  });
}

// Three independent, optional field instruments are mounted on existing exterior
// walls. Each provides a physical clue, an invalid control that gives feedback,
// and an authoritative correct control. No global tutorial or mandatory detour.
const fieldStations=fieldInvestigationSites(sites,floorAt);
const fieldStationArt=createFieldStationArt(fieldStations),fieldFacing=new THREE.Vector3();
for(const object of fieldStationArt.objects.values())scene.add(object.root);
const fieldFound=()=>evidenceArchive.getSnapshot().discoveredEvidence;
const clearFieldReach=(x,z,tx,tz)=>hasLineOfSightXZ(x,z,tx,tz,true);
const surveyReels=tapeLine(village,UNDERGROUND_Z);
function onReturnRoute(){return hasCampaignMilestone(getCampaignUnlockedAreas(),"story-mast-return");}
for(const reel of surveyReels){
  const root=new THREE.Group();
  root.position.set(reel.x,floorAt(reel.x,reel.z)+.007,reel.z);
  root.rotation.y=reel.yaw;root.name=reel.id;root.visible=false;scene.add(root);
  Object.assign(reel,addSurveyDeck(root),{root,ring:0});
  const canInspect=()=>{
    const dx=reel.x-camera.position.x,dz=reel.z-camera.position.z,d=Math.hypot(dx,dz);
    if(d>1.65||Math.abs(camera.position.y-root.position.y)>2.12)return false;
    camera.getWorldDirection(fieldFacing);
    return (d<.35||fieldFacing.x*dx+fieldFacing.z*dz>.43*d)&&clearFieldReach(camera.position.x,camera.position.z,reel.x,reel.z);
  };
  interactionSystem.register({id:reel.id,radius:1.65,priority:-3,getPosition:()=>reel,isVisible:canInspect,
    getPrompt:()=>({description:"POĽNÁ PÁSKA  /  "+reel.site,actionLabel:onReturnRoute()?"ČÍTAŤ STRANU B":"ČÍTAŤ PREPIS",disabled:false,ariaLabel:"Prečítať prepis pásky"}),
    action:()=>canInspect()&&showJournalPage("ambient-inspect-"+reel.id,reelEntry(reel,onReturnRoute()))});
}
function updateReels(x,z){
  for(const reel of surveyReels){
    reel.root.visible=(x-reel.x)**2+(z-reel.z)**2<(reel.root.visible?17*17:15*15);
    if(reel.root.visible)reel.strip.visible=onReturnRoute();
  }
}
function refreshFieldStationArt(){fieldStationArt.update(fieldFound());}
function fieldPlayer(slot){
  if(!coopConnected||coopSessionSuspended)return null;
  if(slot===coopController?.getSnapshot().localPlayerSlot){
    camera.getWorldDirection(fieldFacing);
    return {position:camera.position,alive:healthSystem.getSnapshot().current>0&&!entityCaught,
      grounded:isGrounded,flashlightOn,yaw:Math.atan2(-fieldFacing.x,-fieldFacing.z),pitch:Math.asin(THREE.MathUtils.clamp(fieldFacing.y,-1,1))};
  }
  const r=remoteSnapshotBuffer.latest();
  return r?{position:{x:r.position[0],y:r.position[1],z:r.position[2]},alive:remotePlayerHealth>0,
    grounded:r.grounded,flashlightOn:r.flashlightOn,yaw:r.rotation[0],pitch:r.rotation[1]}:null;
}
function fieldPairPlayers(actorSlot=coopController?.getSnapshot().localPlayerSlot){
  return {actor:fieldPlayer(actorSlot),partner:fieldPlayer(actorSlot==="player-1"?"player-2":"player-1")};
}
function localFieldPairReady(row){
  const {actor,partner}=fieldPairPlayers();
  return Boolean(actor?.alive&&actor.grounded&&fieldPairReady(row,actor.position,partner,fieldFound(),clearFieldReach));
}
function showFieldPlate(row,feedback=null){
  const entry=row.station, solved=fieldFound().includes(entry.id);
  return showJournalPage("ambient-inspect-"+entry.id,{eyebrow:"TERÉNNY PRÍSTROJ / "+entry.location,
    title:entry.device,paragraphs:[entry.clue,feedback??(solved?entry.summary:"Vyber jednu z dvoch fyzických ovládacích pák pri prístroji. Skúška nie je potrebná na dokončenie prípadu."),
      coopConnected&&FIELD_PAIRED_IDS.includes(entry.id+"-paired")?"Dvojitá kontrola: po samostatnom overení jeden hráč stojí pred štítkom a svieti naň. Druhý overí správnu páku. Výsledok zostane obom.":null],
    signature:solved?"— fyzická kontrola zaregistrovaná":"— nezávislé terénne overenie",status:feedback??(solved?"ZÁZNAM OVERENÝ":"SERVISNÁ ZNAČKA OBJAVENÁ")});
}
function operateFieldStation(row,target){
  if(!isGrounded||healthSystem.getSnapshot().current<=0)return false;
  const attempt=fieldStationAttempt(row,target.id,camera.position,fieldFound(),clearFieldReach);
  if(attempt.status==="unavailable")return false;
  if(attempt.status==="incorrect"){
    audioEngine.playCue("switch",{gain:.65});
    return showFieldPlate(row,attempt.feedback);
  }
  if(coopConnected&&coopWorldState){
    if(!commitSharedWorldChange("pickup_collected",row.station.id))return false;
    if(pendingWorldTargets.has(row.station.id))statusLabel.textContent=t("FYZICKÝ ZÁZNAM / ČAKÁ SA NA POTVRDENIE");
    return true;
  }
  if(!recordArchiveEvidence(attempt.evidenceId))return false;
  audioEngine.playCue("switch",{gain:.65});
  return showFieldPlate(row,attempt.feedback);
}
for(const row of fieldStations){
  interactionSystem.register({id:row.inspect.id,priority:3,radius:row.inspect.radius,getPosition:()=>row.inspect.position,
    isVisible:()=>canInspectFieldStation(row,camera.position,clearFieldReach),
    getPrompt:()=>({description:row.station.device,actionLabel:fieldFound().includes(row.station.id)?"PREČÍTAŤ OVERENÝ ZÁZNAM":"SKONTROLOVAŤ ŠTÍTOK",disabled:false,ariaLabel:"Skontrolovať štítok prístroja"}),
    action:()=>canInspectFieldStation(row,camera.position,clearFieldReach)&&showFieldPlate(row)});
  for(const target of row.actions)interactionSystem.register({id:target.id,priority:4,radius:target.radius,
    getPosition:()=>target.position,isVisible:()=>!fieldFound().includes(row.station.id)&&!pendingWorldTargets.has(row.station.id)&&fieldStationAttempt(row,target.id,camera.position,fieldFound(),clearFieldReach).status!=="unavailable",
    getPrompt:()=>({description:row.station.device,actionLabel:row.station.options[target.index],disabled:false,ariaLabel:row.station.options[target.index]}),
    action:()=>operateFieldStation(row,target)});
  const pairId=row.station.id+"-paired";
  if(FIELD_PAIRED_IDS.includes(pairId))interactionSystem.register({id:pairId,priority:5,radius:row.actions[row.station.correct].radius,
    getPosition:()=>row.actions[row.station.correct].position,isVisible:()=>coopConnected&&fieldFound().includes(row.station.id)&&!fieldFound().includes(pairId)&&!pendingWorldTargets.has(pairId),
    getPrompt:()=>{const ready=localFieldPairReady(row);return {description:row.station.device+" / DVOJITÁ KONTROLA",
      actionLabel:ready?"POTVRDIŤ VO DVOJICI":"DRUHÝ HRÁČ: OSVETLI ŠTÍTOK",disabled:!ready,ariaLabel:"Spoločné overenie fyzického prístroja"};},
    action:()=>localFieldPairReady(row)&&commitSharedWorldChange("pickup_collected",pairId)});
}

// Block 44: the paired mechanism controls a persistent physical forest gate.
const coopGate = new THREE.Group();
const coopGateFrameMaterial = new THREE.MeshStandardMaterial({
  color: 0x302a20, metalness: 0.58, roughness: 0.68,
});
const coopGateBarMaterial = new THREE.MeshStandardMaterial({
  color: 0x171b17, metalness: 0.76, roughness: 0.48,
});
for (const x of [-2.02, 2.02]) {
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 0.28), coopGateFrameMaterial);
  post.position.set(x, 1.6, -60);
  post.castShadow = true;
  coopGate.add(post);
}
const gateLintel = new THREE.Mesh(new THREE.BoxGeometry(4.25, 0.28, 0.32), coopGateFrameMaterial);
gateLintel.position.set(0, 3.08, -60);
gateLintel.castShadow = true;
coopGate.add(gateLintel);
const coopGateLeaf = new THREE.Group();
coopGateLeaf.position.set(-1.88, 0, -60);
const gateLeafFrame = new THREE.Mesh(new THREE.BoxGeometry(3.76, 2.72, 0.16), coopGateFrameMaterial);
gateLeafFrame.position.set(1.88, 1.38, 0);
gateLeafFrame.castShadow = true;
coopGateLeaf.add(gateLeafFrame);
for (let index = 0; index < 7; index += 1) {
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 2.52, 0.2), coopGateBarMaterial);
  bar.position.set(0.42 + index * 0.48, 1.38, -0.02);
  coopGateLeaf.add(bar);
}
coopGate.add(coopGateLeaf);
coopGate.position.set(tower.x,0,tower.z+69);
scene.add(coopGate);
const coopGateCollider = {
  type: "box", minX: -1.88 - PLAYER_RADIUS, maxX: 1.88 + PLAYER_RADIUS,
  minZ: -60.34 - PLAYER_RADIUS, maxZ: -59.66 + PLAYER_RADIUS,
};
colliders.push(coopGateCollider);
placeColliders(colliders.length-1,coopGate.position.x,coopGate.position.z);
function setCoopGateOpen(open) {
  entityNavigator.invalidate();
  const nextOpen = Boolean(open);
  coopGate.visible = true;
  coopGateLeaf.rotation.y = nextOpen ? -Math.PI / 2 : 0;
  if (nextOpen && colliders.includes(coopGateCollider)) {
    colliders.splice(colliders.indexOf(coopGateCollider), 1);
  } else if (!nextOpen && !colliders.includes(coopGateCollider)) {
    colliders.push(coopGateCollider);
  }
}

// Block 44: two pressure plates placed on the clear forest trail.
// Each connected player can activate only their assigned plate.
const coopPuzzlePlates = new Map();
for (const [slot, x] of [["player-1", -1.35], ["player-2", 1.35]]) {
  const plate = new THREE.Group();
  plate.position.set(tower.x+x,0,tower.z+14);
  const baseMaterial = new THREE.MeshStandardMaterial({
    color: 0x273128, metalness: 0.72, roughness: 0.42,
    emissive: 0x142017, emissiveIntensity: 0.22,
  });
  const activeMaterial = new THREE.MeshStandardMaterial({
    color: 0x829b68, metalness: 0.58, roughness: 0.34,
    emissive: 0x587b3d, emissiveIntensity: 1.25,
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.84, 0.14, 12), baseMaterial);
  base.position.y = 0.07;
  const center = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.52, 0.035, 12), baseMaterial);
  center.position.y = 0.155;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 5, 16), baseMaterial);
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.18;
  plate.add(base, center, rim);
  scene.add(plate);
  coopPuzzlePlates.set(slot, { group: plate, baseMaterial, activeMaterial, base, center, rim });
}
function renderCoopPuzzleSnapshot(snapshot) {
  const previous=latestCoopPuzzleSnapshot;
  if(previous&&snapshot.revision>previous.revision&&!previous.solved)for(const slot of snapshot.activeSlots)if(!previous.activeSlots.includes(slot))playWorldCue('plate',coopPuzzlePlates.get(slot)?.group.position,12);
  latestCoopPuzzleSnapshot = snapshot;
  for (const [slot, plate] of coopPuzzlePlates) {
    const active = snapshot.activeSlots.includes(slot);
    const solved = snapshot.solved;
    const material = active || solved ? plate.activeMaterial : plate.baseMaterial;
    plate.base.material = material;
    plate.center.material = material;
    plate.rim.material = material;
    plate.group.scale.y = active || solved ? 1.035 : 1;
  }
  if (snapshot.solved) {
    statusLabel.textContent = t("MECHANIZM ODOMKNUTÝ / CESTA JE VOĽNÁ");
    setCoopGateOpen(true);
    if (coopConnected && coopController?.getSnapshot().role === "host" && coopWorldState
      && coopWorldState.getSnapshot().doors[COOP_PUZZLE_CONFIG.puzzleId] !== true) {
      const command = coopWorldState.createCommand("door_state_changed", COOP_PUZZLE_CONFIG.puzzleId, true);
      if (command) commitHostWorldCommand(command, coopController.getSnapshot().localPlayerSlot);
    }
  } else if (snapshot.activeSlots.length === 2) {
    statusLabel.textContent = t("MECHANIZM SA NABÍJA / ZOSTAŇ NA DOSKE");
  } else if (snapshot.activeSlots.length === 1) {
    statusLabel.textContent = t("JEDNA DOSKA AKTÍVNA / ČAKÁ NA DRUHÉHO HRÁČA");
  }
}
function coopPuzzleDistance(slot) {
  const position = slot === "player-1"
    ? camera.position.toArray() : remoteSnapshotBuffer.latest()?.position;
  const plate = coopPuzzlePlates.get(slot)?.group.position;
  if (!position || !plate) return Infinity;
  return Math.hypot(position[0] - plate.x, position[2] - plate.z);
}
function requestCoopPuzzleActivation(slot) {
  if (!coopConnected || !coopController || !latestCoopPuzzleSnapshot || latestCoopPuzzleSnapshot.solved) return false;
  if (latestCoopPuzzleSnapshot.activeSlots.includes(slot)) return false;
  const role = coopController.getSnapshot().role;
  puzzleCommandCounter += 1;
  const commandId = `${coopController.getSnapshot().localPlayerSlot}-puzzle-${puzzleCommandCounter}`;
  if (role === "host") {
    const result = coopPuzzleSystem?.activate(slot, {
      commandId,
      inRange: coopPuzzleDistance(slot) <= COOP_PUZZLE_CONFIG.maxInteractionDistance,
      nowMs: Date.now(),
    });
    if (!result?.ok) statusLabel.textContent = t("DOSKA JE MIMO DOSAHU / PRÍĎ BLIŽŠIE");
    return Boolean(result?.ok);
  }
  return coopController.send("puzzle_request", {
    action: "activate", puzzleId: COOP_PUZZLE_CONFIG.puzzleId, commandId,
  });
}
for (const slot of ["player-1", "player-2"]) {
  interactionSystem.register({
    id: `coop-pressure-plate-${slot}`,
    priority: 1,
    radius: COOP_PUZZLE_CONFIG.maxInteractionDistance,
    getPosition: () => coopPuzzlePlates.get(slot).group.position,
    isVisible: () => coopConnected && coopController?.getSnapshot().localPlayerSlot === slot
      && !latestCoopPuzzleSnapshot?.solved
      && !latestCoopPuzzleSnapshot?.activeSlots.includes(slot),
    getPrompt: () => ({
      description: "STARÝ TLAKOVÝ MECHANIZMUS",
      actionLabel: "AKTIVOVAŤ DOSKU",
      disabled: false,
      ariaLabel: "Aktivovať svoju tlakovú dosku",
    }),
    action: () => requestCoopPuzzleActivation(slot),
  });
}

// Optional post-power dual relay. Different players hold stations at
// opposite ends of the bunker corridor, restoring emergency guide lights.
function relayPowered(){return bunkerState.getSnapshot().powerRestored===true;}
function coopRelayDistance(slot){
  const pos=slot==="player-1"?camera.position.toArray():remoteSnapshotBuffer.latest()?.position;
  const point=COOP_RELAY_STATIONS[slot];
  if(!pos||!point||pos[2]<400)return Infinity;
  const z=UNDERGROUND_Z+point.z;
  if(!hasLineOfSightXZ(pos[0],pos[2],point.x,z,true))return Infinity;
  return Math.hypot(pos[0]-point.x,pos[2]-z);
}
function relayPlayerActive(slot){
  if(!relayPowered()||!sceneStarted||coopSessionSuspended)return false;
  return slot==="player-1"?healthSystem.getSnapshot().current>0&&isGrounded&&!activeHiding&&!consumableSystem?.isActive()
    :remotePlayerHealth>0&&remoteSnapshotBuffer.latest()?.grounded===true;
}
function renderCoopRelaySnapshot(snapshot){
  const previous=latestCoopRelaySnapshot;latestCoopRelaySnapshot=snapshot;
  if(!snapshot.solved&&snapshot.activeSlots.length===2)statusLabel.textContent=t("DVOJITÉ RELÉ LUMEN / PODRŽTE OBE PÁKY");
  if(snapshot.solved&&!previous?.solved){
    statusLabel.textContent=t("NÚDZOVÉ RELÉ LUMEN / KORIDOR OSVETLENÝ");
    audioEngine.queueCue("power");
  }
  if(snapshot.solved&&coopConnected&&coopController?.getSnapshot().role==="host"&&coopWorldState
      &&coopWorldState.getSnapshot().doors[COOP_RELAY_CONFIG.puzzleId]!==true){
    commitHostWorldCommand(coopWorldState.createCommand("door_state_changed",COOP_RELAY_CONFIG.puzzleId,true),"player-1");
  }
}
function requestRelayActivation(slot){
  if(!coopConnected||!relayPowered()||!latestCoopRelaySnapshot||latestCoopRelaySnapshot.solved||latestCoopRelaySnapshot.activeSlots.includes(slot))return false;
  const commandId=`${slot}-relay-${++puzzleCommandCounter}`;
  if(coopController.getSnapshot().role==="host")return Boolean(coopRelaySystem?.activate(slot,{
    commandId,inRange:relayPlayerActive(slot)&&coopRelayDistance(slot)<=COOP_RELAY_CONFIG.maxInteractionDistance,
  }).ok);
  return coopController.send("puzzle_request",{action:"activate",puzzleId:COOP_RELAY_CONFIG.puzzleId,commandId});
}
for(const [slot,p] of Object.entries(COOP_RELAY_STATIONS)){
  interactionSystem.register({
    id:`coop-lumen-relay-${slot}`,priority:2,radius:COOP_RELAY_CONFIG.maxInteractionDistance,
    getPosition:()=>({x:p.x,z:UNDERGROUND_Z+p.z}),
    isVisible:()=>coopConnected&&Boolean(coopRelaySystem)&&relayPowered()&&coopController?.getSnapshot().localPlayerSlot===slot
      &&!latestCoopRelaySnapshot?.solved&&!latestCoopRelaySnapshot?.activeSlots.includes(slot),
    getPrompt:()=>({description:`POMOCNÉ RELÉ LUMEN / ${p.label}`,actionLabel:"PODRŽAŤ PÁKU",disabled:false,ariaLabel:`Podržať relé ${p.label}`}),
    action:()=>requestRelayActivation(slot),
  });
}
function updateCoopRelay(){
  if(coopConnected&&coopRelaySystem&&coopController?.getSnapshot().role==="host"){
    for(const slot of coopRelaySystem.snapshot().activeSlots)
      if(!relayPlayerActive(slot)||coopRelayDistance(slot)>COOP_RELAY_CONFIG.maxInteractionDistance)coopRelaySystem.deactivate(slot);
    coopRelaySystem.update(Date.now());
  }
  const solved=latestCoopRelaySnapshot?.solved===true||persistedCoopWorldSnapshot?.doors[COOP_RELAY_CONFIG.puzzleId]===true;
  coopRelayArt.update({visible:coopConnected&&Boolean(coopRelaySystem)&&relayPowered()&&camera.position.z>400,solved,
    activeSlots:latestCoopRelaySnapshot?.activeSlots??[],x:camera.position.x,z:camera.position.z-UNDERGROUND_Z});
}

const footprintsGroup = new THREE.Group();
footprintsGroup.visible = false;
const footprintMaterial = new THREE.MeshStandardMaterial({
  color: 0x40372a,
  roughness: 1,
  transparent: true,
  opacity: 0.88,
});
// A lighter rim of disturbed soil, lit by the actual scene and torch.
const footprintRimMaterial = new THREE.MeshStandardMaterial({
  color: 0x665b43,
  roughness: 1,
  transparent: true,
  opacity: 0.82,
  depthWrite: false,
});
const footprintSoleGeometry = new THREE.CircleGeometry(0.19, 12);
const footprintToeGeometry = new THREE.CircleGeometry(0.105, 10);
const footprintPairs = [
  [3.7, -29.8, 0.18],
  [5.0, -32.5, 0.32],
  [6.8, -35.2, 0.42],
  [8.6, -38.0, 0.55],
  [10.0, -41.0, 0.7],
  [12.1, -44.0, 0.82],
  [14.0, -47.2, 0.95],
];
for (const [centerX, centerZ, angle] of footprintPairs) {
  for (const side of [-1, 1]) {
    const footprint = new THREE.Group();
    const x=centerX+Math.cos(angle)*side*.2,z=centerZ+Math.sin(angle)*side*.2;
    footprint.position.set(x,floorAt(x,z)+.012,z);
    footprint.rotation.y = -angle;
    const sole = new THREE.Mesh(footprintSoleGeometry, footprintMaterial);
    sole.scale.set(0.72, 1.35, 1);
    sole.rotation.x = -Math.PI / 2;
    footprint.add(sole);
    const toe = new THREE.Mesh(footprintToeGeometry, footprintRimMaterial);
    toe.position.set(0, 0.004, -0.13);
    toe.scale.set(0.8, 1.25, 1);
    toe.rotation.x = -Math.PI / 2;
    footprint.add(toe);
    footprintsGroup.add(footprint);
  }
}
scene.add(footprintsGroup);

let footprintsDiscovered = false;
let tracksFollowed = false;
const tracksEnd = new THREE.Vector2(14, -47.2);

// The forest predator exists at a real patrol position from the start of play.
const entityGroup = new THREE.Group();
// Horizontal yaw must remain a real yaw even when facing south. Default XYZ
// Euler decomposition of lookAt can encode a 180° turn in pitch and roll.
entityGroup.rotation.order="YXZ";
const entityMaterial = new THREE.MeshStandardMaterial({
  color: 0x080b09,
  roughness: 1,
  metalness: 0,
});
const entityHeadMaterial = new THREE.MeshStandardMaterial({
  color: 0x030504,
  roughness: 1,
});
const entityEyeMaterial = new THREE.MeshBasicMaterial({
  color: 0x9bafa0,
  transparent: true,
  opacity: 0.72,
});
const entityTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.38, 1.65, 7), entityMaterial);
entityTorso.position.y = 1.45;
entityGroup.add(entityTorso);

const entityHeadPivot = new THREE.Group();
entityHeadPivot.position.set(0, 2.25, 0);
const entityHead = new THREE.Mesh(new THREE.SphereGeometry(0.31, 10, 8), entityHeadMaterial);
entityHead.scale.set(0.82, 1.18, 0.86);
entityHead.position.y = 0.23;
entityHeadPivot.add(entityHead);
entityGroup.add(entityHeadPivot);

const entityAnimationRig = {
  head: entityHeadPivot,
  arms: [],
  legs: [],
};
for (const side of [-1, 1]) {
  const armPivot = new THREE.Group();
  armPivot.position.set(side * 0.43, 2.15, 0);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 1.45, 6), entityMaterial);
  arm.position.y = -0.67;
  arm.rotation.z = side * -0.13;
  armPivot.add(arm);
  entityGroup.add(armPivot);
  entityAnimationRig.arms.push({ pivot: armPivot, side });

  const legPivot = new THREE.Group();
  legPivot.position.set(side * 0.17, 0.9, 0.02);
  const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 1.35, 6), entityMaterial);
  leg.position.y = -0.38;
  legPivot.add(leg);
  entityGroup.add(legPivot);
  entityAnimationRig.legs.push({ pivot: legPivot, side });

  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 5), entityEyeMaterial);
  eye.position.set(side * 0.105, 0.25, 0.255);
  entityHeadPivot.add(eye);
}
entityGroup.userData.animationRig = entityAnimationRig;
const proceduralEntityParts = [...entityGroup.children];
let importedEntity = null;
// Production GLB rig can be attached later; procedural presentation remains the safe fallback.
const entityAnimationBridge = createEntityAnimationBridge({
  entity: entityGroup,
  fallback(entity, parameters) {
    const attack = entityAttackSequence.getSnapshot();
    const strength = attack.phase === "windup" ? attack.phaseTime / GAME_CONFIG.ENTITY_ATTACK_WINDUP
      : attack.phase === "strike" ? 1 : attack.phase === "recovery"
        ? 1 - attack.phaseTime / GAME_CONFIG.ENTITY_ATTACK_RECOVERY : undefined;
    updateEntityAnimation(entity, {...parameters, strength});
    entity.position.y += floorAt(entity.position.x,entity.position.z);
  },
});
entityGroup.visible = false;
entityGroup.userData.baseY = 0;
const entityAttackCueMaterial = new THREE.MeshBasicMaterial({
  color: 0xf0a45c,
  transparent: true,
  opacity: 0.72,
  depthWrite: false,
});
const entityAttackCue = new THREE.Mesh(
  new THREE.TorusGeometry(0.82, 0.045, 5, 28),
  entityAttackCueMaterial,
);
entityAttackCue.rotation.x = Math.PI / 2;
entityAttackCue.position.y = 0.075;
entityAttackCue.visible = false;
entityGroup.add(entityAttackCue);
const entityCandidates = [[10, -59], [7, -62], [14, -62], [4, -59]];
const entityPosition = entityCandidates.find(([x, z]) => !isBlocked(x, z) && hasLineOfSightXZ(tracksEnd.x, tracksEnd.y, x, z)) ?? entityCandidates.find(([x,z]) => !isBlocked(x,z)) ?? [10,-59];
entityGroup.position.set(entityPosition[0], 0, entityPosition[1]);
scene.add(entityGroup);
// The title continues rendering while loading. Gameplay can launch only after
// a verified rig or an explicit failure/deadline. Never swap in a late model
// during an encounter; a real failure keeps the intentional fallback.
predatorAssetGate.result.then(result=>{
  if(result.state==="ready"){
    importedEntity=result.asset;
    applyMaterialQuality(importedEntity.holder,renderer,graphicsSettings.get());
    cinematicLighting.markRoot(importedEntity.holder);
    importedEntity.holder.visible=false;
    entityGroup.add(importedEntity.holder);
    entityAnimationBridge.setController(importedEntity.controller);
  }else console.warn("Entity model unavailable; using procedural fallback.",result.error);
  syncPredatorLaunchReadiness();
  menuCinematic?.invalidate();
});

let entityVisualPhase = "watching",entityVisualAttackTime=null,entityVisualAttackClip="Attack",predatorAttackClip="Attack";
function updateEntityVisual(parameters) {
  entityVisualPhase = parameters.phase;
  entityVisualAttackTime=parameters.phase==="attacking"&&Number.isFinite(parameters.attackTime)?parameters.attackTime:null;
  entityVisualAttackClip=parameters.attackClip==="Pounce"?"Pounce":"Attack";
  const mode = entityAnimationBridge.update(parameters);
  const rigVisible = mode === "rig" && importedEntity !== null;
  for (const part of proceduralEntityParts) part.visible = !rigVisible;
  if (importedEntity) importedEntity.holder.visible = rigVisible;
  if (rigVisible) {
    entityGroup.position.y = floorAt(entityGroup.position.x, entityGroup.position.z);
    if(importedEntity.holder.userData.variant==="forest-predator-v4"){
      const p=entityGroup.position,groundedVisual=parameters.phase!=="attacking"&&p.z<400&&!inTimberBuilding(p.x,p.z);
      const pose=groundedVisual?predatorGroundPose({x:p.x,z:p.z,yaw:entityGroup.rotation.y,floorAt}):{pitch:0,roll:0};
      const blend=Math.min(1,Math.max(0,parameters.delta??0)*9);
      importedEntity.holder.rotation.x+=(pose.pitch-importedEntity.holder.rotation.x)*blend;
      importedEntity.holder.rotation.z+=(pose.roll-importedEntity.holder.rotation.z)*blend;
      if(parameters.phase==="attacking"){importedEntity.holder.rotation.x=0;importedEntity.holder.rotation.z=0;}
    }
  }
  return mode;
}

let entitySeen = false;
let entityGone = false;
let entitySwayTime = 0;
let stalkStarted = false;
let stalkFinished = false;
let stalkDelay = 0;
let stalkSpawned = false;
let entityAwareness = 0;
let entityMoveSide = 1;
let entitySideClock = 0;
let entityFeintUsed = false;
let entityCaught = false;
let entityAttackTimer = 0;
let entityReappearDelay = 0;
let entityHiddenForReposition = false;
const entityNavigator = createGridNavigator({
  isBlocked:isEntityBlocked,
  worldLimit: WORLD_LIMIT,
  cellSize: GAME_CONFIG.ENTITY_NAV_CELL_SIZE,
  maxExpandedNodes: GAME_CONFIG.ENTITY_NAV_MAX_EXPANDED_NODES,
});
// Optional physical workshop loop. Flags live in the existing authoritative
// world doors map, so saves from the original campaign require no migration.
const workshopOrigin={x:village.x+villageOffsets[1][0],z:village.z+villageOffsets[1][1]};
const workshopLayout=createInteriorLayout(workshopOrigin);
const workshopArt=createWorkshopProps(scene,workshopOrigin);
const pressure=createDoorPressure();
let serviceWarning=false,patrolPause=0;
const latchNote=document.createElement("div");
latchNote.id="latch-warning";latchNote.hidden=true;latchNote.setAttribute("role","status");
latchNote.textContent=t("DIELŇA  /  PRASKÁ ZADNÁ ZÁVORA");
document.getElementById("game").appendChild(latchNote);
function warnLatch(active){
  if(active&&!serviceWarning)playWorldCue("door",workshopLayout[INTERIOR.exit].point,13);
  serviceWarning=active;
  latchNote.hidden=!active||Math.hypot(camera.position.x-workshopOrigin.x,camera.position.z-workshopOrigin.z)>12;
}
// Environmental event, never accepted as a client action. Existing door
// commands keep the actor distance, prerequisites and occupancy checks.
function breachLatch(){
  const id=INTERIOR.exit;
  if(workshopState[id]||!serviceWarning||!atServiceDoor(workshopOrigin,entityGroup.position))return;
  if(coopConnected){
    if(coopController?.getSnapshot().role!=="host"||!coopWorldState)return;
    const event=coopWorldState.commit(coopWorldState.createCommand("door_state_changed",id,true),"player-1");
    if(!event.ok)return;
    applySharedWorldEvent(event.event);coopController.send("world_event",event.event);
  }else{
    const world=persistedCoopWorldSnapshot??createCurrentCoopWorldSnapshot();
    world.doors[id]=true;persistedCoopWorldSnapshot=world;applyWorkshopEvent(id,true,false);
  }
}
const cellarArt=createCellarArt(scene,workshopOrigin,CELLAR);
const rangerOrigin=sites.find(p=>p.id==="hut1200");
const atticEntry={x:rangerOrigin.x,z:rangerOrigin.z-2.20};
const atticArt=createAtticArt(scene,rangerOrigin,ATTIC);
for(const c of [...cellarArt.crates,...atticArt.solids]){
  colliders.push({type:"box",minX:c.x-c.width/2-PLAYER_RADIUS,maxX:c.x+c.width/2+PLAYER_RADIUS,
    minZ:c.z-c.depth/2-PLAYER_RADIUS,maxZ:c.z+c.depth/2+PLAYER_RADIUS});
}
const cellarItems={
  [INTERIOR.cellarBattery]:"flashlight-battery",
  [INTERIOR.cellarMedkit]:"first-aid-kit",
};
const cellarHatch={x:workshopOrigin.x,z:workshopOrigin.z-.91};

let workshopColliders=[],workshopState={},workshopCartSweeping=false;
function workshopFlags(){
  return interiorFlagSnapshot(coopWorldState?.getSnapshot().doors??persistedCoopWorldSnapshot?.doors);
}
function applyWorkshopFlags(flags,snap=false){
  const next=interiorFlagSnapshot(flags);
  // A corrupt legacy snapshot must never trap a player behind both exits.
  if(next[INTERIOR.barricade]&&!next[INTERIOR.exit])next[INTERIOR.barricade]=false;
  const changed=next[INTERIOR.barricade]!==workshopState[INTERIOR.barricade]||next[INTERIOR.exit]!==workshopState[INTERIOR.exit]||!workshopColliders.length||snap;
  workshopState=next;workshopArt.setFlags(next,snap);
  if(changed)refreshWorkshopCollision();
}
function refreshWorkshopCollision(){
  for(const c of workshopColliders){const index=colliders.indexOf(c);if(index>=0)colliders.splice(index,1);}
  workshopCartSweeping=workshopArt.cartMoving();
  workshopColliders=[interiorCollider(workshopOrigin,"exit",!workshopState[INTERIOR.exit],PLAYER_RADIUS),
    workshopCartSweeping?interiorCartSweep(workshopOrigin,PLAYER_RADIUS):interiorCollider(workshopOrigin,"barricade",workshopState[INTERIOR.barricade]===true,PLAYER_RADIUS)].filter(Boolean);
  colliders.push(...workshopColliders);entityNavigator.invalidate();
}
function workshopStep(delta){
  workshopArt.update(delta);
  if(workshopCartSweeping&&!workshopArt.cartMoving())refreshWorkshopCollision();
}
function workshopOccupants(){
  const remote=coopConnected?remoteSnapshotBuffer.latest():null,positions=[];
  if(remote&&remotePlayerHealth>0)positions.push({x:remote.position[0],z:remote.position[2]});
  positions.push(camera.position);
  if(entityGroup.visible&&stalkStarted&&!stalkFinished)positions.push(entityGroup.position);
  return positions;
}
function workshopNote(){
  return showJournalPage("interior-note",{
    eyebrow:"PODHORIE / SÚKROMNÝ ZÁZNAM",title:"POD DREVENOU DOSKOU",
    paragraphs:["Keď zhasnú svetlá, ozve sa to pri prednom vchode. Z doliny príde hlas, potom už len škriabanie po doskách. Neotváraj mu.",
     "Zadný servisný východ sa dá odistiť zvnútra aj zvonka. Malý poklop pred zadnou stenou vedie do servisnej pivnice; ukryl som tam poslednú batériu a lekárničku. Vozík posuň cez predný vchod až po otvorení zadnej cesty."],
    signature:"— záznam údržbára, neznámy dátum",status:"NEPOVINNÝ ZÁZNAM / DIELŇA"
  });
}
function applyWorkshopEvent(id,value,local){
  if(id===INTERIOR.exit&&value&&serviceWarning){
    workshopArt.crack();warnLatch(false);
  }
  applyWorkshopFlags(workshopFlags());
  playWorldCue(workshopLayout[id].cue,workshopLayout[id].point,16);
  if(local&&id===INTERIOR.note&&value)workshopNote();
  if(local&&id===INTERIOR.atticNote&&value)showJournalPage("interior-loft-note",{
    eyebrow:"STRÁŽNA CHATA / NOČNÁ HLIADKA",title:"POD STRECHOU",
    paragraphs:["Na povale som čakal, až prestane obchádzať chatu. Vietor utíchol, potom som počul, ako dlhé pazúry prechádzajú po vonkajších doskách.",
     "Z rebríka bolo vidieť svetlo pri mohutnom vývrate na okraji lesa. V rádiu sa chrapľavý hlas ozval dvakrát, ale druhý strážca tú noc nedorazil."],
    signature:"— strážca lesnej služby",status:"NEPOVINNÝ ZÁZNAM / POVALA"
  });
  if(local&&cellarItems[id]&&value){
    const added=inventory.addItem(cellarItems[id],1);
    statusLabel.textContent=t(added.added===1?"PIVNICA / NÚDZOVÁ ZÁSOBA ULOŽENÁ":"BATOH PLNÝ");
  }
  if(local&&id===INTERIOR.power)statusLabel.textContent=t(value?"DIELŇA / NÚDZOVÝ OKRUH OBNOVENÝ":"DIELŇA / OKRUH VYPNUTÝ");
  if(local&&id===INTERIOR.fuse)statusLabel.textContent=t("DIELŇA / NÁHRADNÁ POISTKA PRIPRAVENÁ");
  if(local&&id===INTERIOR.barricade)statusLabel.textContent=t(value?"PREDNÝ VCHOD ZAISTENÝ / ZADNÝ VÝCHOD VOĽNÝ":"PREDNÝ VCHOD OTVORENÝ");
  if(local&&!coopConnected||coopController?.getSnapshot().role==="host"){
    entityPerception.emitNoise({x:workshopLayout[id].point.x,z:workshopLayout[id].point.z,
      ...interiorNoise(id)});
  }
}
function canTakeCellarSupply(id){
  return canTakeInteriorSupply({pending:pendingWorldTargets.size,locked:Boolean(coopSupport?.locked()),roomInInventory:inventory.canAddItem(cellarItems[id],1)});
}
function useWorkshopAction(id){
  const flags=workshopFlags(),value=interiorIntent(workshopLayout,id,flags);
  if(id===INTERIOR.note&&flags[INTERIOR.note]&&flags[INTERIOR.floorboard])return workshopNote();
  const command={kind:"door_state_changed",targetId:id,value};
  if(cellarItems[id]&&!canTakeCellarSupply(id))return false;
  if(!canInteriorCommand(workshopLayout,flags,command,camera.position,healthSystem.getSnapshot().current>0,workshopOccupants()))return false;
  if(coopConnected&&coopWorldState)return commitSharedWorldChange(command.kind,id,value);
  const current=persistedCoopWorldSnapshot??createCurrentCoopWorldSnapshot();
  current.doors[id]=value;persistedCoopWorldSnapshot=current;
  applyWorkshopEvent(id,value,true);return true;
}
applyWorkshopFlags({},true);
for(const [id,target] of Object.entries(workshopLayout))interactionSystem.register({
  id,priority:id===INTERIOR.fuse||id===INTERIOR.note?9:4,radius:target.radius,
  getPosition:()=>target.point,
  isVisible:()=>{
    if(activeHiding)return false;
    const s=workshopFlags();
    if(cellarItems[id])return inCellar(camera.position.x,camera.position.z)&&!s[id];
    if(id===INTERIOR.atticNote)return inAttic(camera.position.x,camera.position.z)&&!s[id];
    if(id===INTERIOR.fuse)return s[INTERIOR.drawer]&&!s[INTERIOR.fuse];
    if(id===INTERIOR.drawer&&s[INTERIOR.drawer]&&!s[INTERIOR.fuse])return false;
    if(id===INTERIOR.note)return s[INTERIOR.floorboard]&&!s[INTERIOR.note];
    if(id===INTERIOR.floorboard&&s[INTERIOR.floorboard]&&!s[INTERIOR.note])return false;
    return id===INTERIOR.exit||(Math.abs(camera.position.x-workshopOrigin.x)<3.22&&Math.abs(camera.position.z-workshopOrigin.z)<2.9);
  },
  getPrompt:()=>{
    const s=workshopFlags(),value=interiorIntent(workshopLayout,id,s);
    const allowed=canInteriorCommand(workshopLayout,s,{kind:"door_state_changed",targetId:id,value},
      camera.position,healthSystem.getSnapshot().current>0,workshopOccupants())&&!pendingWorldTargets.has(id)&&(!cellarItems[id]||canTakeCellarSupply(id));
    const why=cellarItems[id]?"BATOH PLNÝ":id===INTERIOR.power&&!s[INTERIOR.fuse]?"CHÝBA POISTKA":id===INTERIOR.barricade&&!s[INTERIOR.exit]?"NAJPRV OTVOR ZADNÝ VÝCHOD":
      id===INTERIOR.exit&&s[INTERIOR.barricade]?"NAJPRV ODSUŇ VOZÍK":"UVOĽNI PRIESTOR";
    return {description:target.description,actionLabel:allowed?(value?target.on:target.off):why,disabled:!allowed,ariaLabel:target.description};
  },
  action:()=>useWorkshopAction(id)
});
// These transitions deliberately use the existing human movement hook but are
// not listed in entity passage links. The narrow hatch is intentional refuge.
interactionSystem.register({
 id:"workshop-cellar-in",priority:7,radius:.82,getPosition:()=>cellarHatch,
 isVisible:()=>!activeHiding&&workshopFlags()[INTERIOR.note]===true,
 getPrompt:()=>({description:"SKRYTÁ SERVISNÁ PIVNICA",actionLabel:"ZOSTÚPIŤ",disabled:isBlocked(CELLAR.arrival.x,CELLAR.arrival.z),ariaLabel:"Zostúpiť po rebríku do pivnice"}),
 action:()=>{if(isBlocked(CELLAR.arrival.x,CELLAR.arrival.z))return false;moveBetweenLevels(CELLAR.arrival.x,CELLAR.arrival.z,Math.PI);audioEngine.playEffect("ladder");return true;}
});
interactionSystem.register({
 id:"workshop-cellar-out",priority:7,radius:1.55,getPosition:()=>CELLAR.ladder,
 isVisible:()=>inCellar(camera.position.x,camera.position.z),
 getPrompt:()=>({description:"REBRÍK / DIELŇA",actionLabel:"VYLIEZŤ",disabled:isBlocked(cellarHatch.x,cellarHatch.z),ariaLabel:"Vrátiť sa do dielne"}),
 action:()=>{if(isBlocked(cellarHatch.x,cellarHatch.z))return false;moveBetweenLevels(cellarHatch.x,cellarHatch.z,0);audioEngine.playEffect("ladder");return true;}
});
interactionSystem.register({
 id:"ranger-attic-in",priority:7,radius:1.05,getPosition:()=>atticEntry,
 isVisible:()=>!activeHiding&&Math.abs(camera.position.x-rangerOrigin.x)<3.22&&Math.abs(camera.position.z-rangerOrigin.z)<2.9,
 getPrompt:()=>({description:"REBRÍK NA POVALU",actionLabel:"VYLIEZŤ",disabled:isBlocked(ATTIC.arrival.x,ATTIC.arrival.z),ariaLabel:"Vyliezť na povalu strážnej chaty"}),
 action:()=>{if(isBlocked(ATTIC.arrival.x,ATTIC.arrival.z))return false;moveBetweenLevels(ATTIC.arrival.x,ATTIC.arrival.z,Math.PI);audioEngine.playEffect("ladder");return true;}
});
interactionSystem.register({
 id:"ranger-attic-out",priority:7,radius:1.4,getPosition:()=>ATTIC.ladder,
 isVisible:()=>inAttic(camera.position.x,camera.position.z),
 getPrompt:()=>({description:"POKLOP / REBRÍK",actionLabel:"ZLIEZŤ",disabled:isBlocked(atticEntry.x,atticEntry.z),ariaLabel:"Zliezť do strážnej chaty"}),
 action:()=>{if(isBlocked(atticEntry.x,atticEntry.z))return false;moveBetweenLevels(atticEntry.x,atticEntry.z,0);audioEngine.playEffect("ladder");return true;}
});
let entityPath = [];
let entityPathIndex = 0;
let entityPathTargetX = Number.NaN;
let entityPathTargetZ = Number.NaN;
let entityPathRetry = 0;
let entityPathBlocked = false;
let entityPassageTrail=null;
const entityPerception = createEntityPerception({
  updateInterval: GAME_CONFIG.ENTITY_PERCEPTION_INTERVAL,
  sightRange: GAME_CONFIG.ENTITY_SIGHT_RANGE,
  sightHalfAngle: GAME_CONFIG.ENTITY_SIGHT_HALF_ANGLE,
  flashlightSightRange: GAME_CONFIG.ENTITY_FLASHLIGHT_SIGHT_RANGE,
  flashlightSightHalfAngle: GAME_CONFIG.ENTITY_FLASHLIGHT_SIGHT_HALF_ANGLE,
  hearingBaseRange: GAME_CONFIG.ENTITY_HEARING_BASE_RANGE,
  hearingLoudnessRange: GAME_CONFIG.ENTITY_HEARING_LOUDNESS_RANGE,
  hearingOcclusionMultiplier: GAME_CONFIG.ENTITY_HEARING_OCCLUSION,
  soundLifetime: GAME_CONFIG.ENTITY_SOUND_LIFETIME,
  soundMemory: GAME_CONFIG.ENTITY_SOUND_MEMORY,
  sightMemory: GAME_CONFIG.ENTITY_SIGHT_MEMORY,
  forgetAfter: GAME_CONFIG.ENTITY_MEMORY_FORGET,
});
const entityAttackSequence = createEntityAttack({
  windupSeconds: GAME_CONFIG.ENTITY_ATTACK_WINDUP,
  activeSeconds: GAME_CONFIG.ENTITY_ATTACK_ACTIVE,
  recoverySeconds: GAME_CONFIG.ENTITY_ATTACK_RECOVERY,
  hitRange: GAME_CONFIG.ENTITY_ATTACK_RANGE,
  hitHalfAngle: GAME_CONFIG.ENTITY_ATTACK_HALF_ANGLE,
  damage: GAME_CONFIG.ENTITY_ATTACK_DAMAGE,
});
const attackAdvance=createAttackAdvance();
let runProfile=LEGACY_RUN_PROFILE;
let runTuning=difficultyTuning(runProfile.difficulty);
const soloDifficulty=document.querySelector("#solo-difficulty"),hostDifficulty=document.querySelector("#host-difficulty");
let receivedHostProfile=false,receivedHostPlayerSnapshot=false;
const entityDirector = createEntityDirector();
const encounterPacing=createEncounterPacing();
const predatorBehavior=createPredatorBehavior();
const predatorVoice=createPredatorVoice();
const predatorHouses=[{x:village.x,z:village.z,half:2.7,depth:2.5},...villageOffsets.map(([x,z])=>({x:village.x+x,z:village.z+z,half:3.4,depth:3})),
  ...sites.filter(site=>site.kind==="hut"||site.kind==="settlement"&&site.id!==village.id).map(site=>({...site,half:3.4,depth:3}))];
function denSite(x,z,id){
  for(const [dx,dz] of [[6,-5],[-7,-6],[8,3],[-7,4],[0,-9],[0,9]]){
    const a={id,x:x+dx,z:z+dz};
    // Choose only an existing dry forest clearing, off the campaign trail.
    if(trailDistance(a.x,a.z)<3.8||predatorHouses.some(h=>Math.hypot(a.x-h.x,a.z-h.z)<8))continue;
    if([[0,0],[1.8,0],[-1.8,0],[0,1.4],[0,-1.4]].every(([u,v])=>!isBlocked(a.x+u,a.z+v))
      &&entityNavigator.hasClearPath(x,z,a.x,a.z))return a;
  }
  return null;
}
const predatorDens=[denSite(entityPosition[0],entityPosition[1],"reveal-den"),
  ...sites.filter(site=>site.id==="shadow-cave"||site.id==="mine-cavern").map(site=>denSite(site.x,site.z+5,site.id+"-den"))].filter(Boolean);
const predatorDenArt=createPredatorDenArt(predatorDens,floorAt);scene.add(predatorDenArt);
const territoryHomes=[...predatorDens,{id:"reveal-territory",x:entityPosition[0],z:entityPosition[1]},
  {id:"cave-territory",x:-22,z:UNDERGROUND_Z-34.2},{id:"mine-territory",x:-42,z:UNDERGROUND_Z-34.2},
  {id:"bunker-territory",x:-58,z:UNDERGROUND_Z-34.2}];
// Natural circuit covers the actual map rather than orbiting one den forever.
// Exact portal points use the same authored locks as both player approaches.
const territoryLinks=createPassageLinks({sites,cave:caveState,bunker:bunkerState});
const shadowIn=territoryLinks.find(l=>l.id==="shadow-cave"&&l.inbound);
const lumenOut=territoryLinks.find(l=>l.id==="lumen-facility"&&!l.inbound);
const transit=(id,x,z)=>({id,point:{x,z},dwell:0});
const territoryCircuit=createTerritoryCircuit([
  // Fixed terrain waypoints follow the ridge and existing west bridge. Short
  // legs keep coarse path search bounded on mobile; they are not player trails.
  transit("western-ridge",-30,-52),transit("outpost-edge",-65,-55),transit("bridge-east",-100,-36),
  transit("bridge-start",-116.5,-27.7),transit("bridge-end",-146.1,-6.1),
  transit("west-bank",-182,-2.25),transit("cave-trail-a",-215,13.3),transit("cave-trail-b",-250,22.1),transit("cave-trail-c",-285.1,26.1),
  {id:"shadow-mouth",point:shadowIn.from,portal:"shadow-cave",inbound:true},
  {id:"cave-bend",point:{x:-22,z:UNDERGROUND_Z-34.2},dwell:1.5},
  {id:"stone-gate",point:{x:-30,z:UNDERGROUND_Z-34.2},dwell:1.5},
  {id:"mine",point:{x:-42,z:UNDERGROUND_Z-34.2},available:()=>caveState.getSnapshot().gateOpen,dwell:1.5},
  {id:"bunker",point:{x:-58,z:UNDERGROUND_Z-34.2},dwell:1.5},
  {id:"facility",point:{x:-68,z:UNDERGROUND_Z-34.2},available:()=>bunkerState.getSnapshot().labDoorOpen,dwell:1.5},
  {id:"lumen-exit",point:lumenOut.from,portal:"lumen-facility",inbound:false},
  transit("lumen-ridge-a",165,-154),transit("lumen-ridge-b",200,-145),transit("lumen-ridge-c",236,-143),transit("lumen-ridge-d",271,-139),
  {id:"east-ridge",point:{x:tower.x-9,z:tower.z+8},dwell:2.5},
  transit("return-ridge-a",264.7,-119.1),transit("return-ridge-b",235.9,-96.4),transit("return-ridge-c",203.1,-82.9),
  transit("return-ridge-d",166.6,-81.9),transit("return-ridge-e",130.1,-81.6),transit("return-ridge-f",93.8,-79.6),transit("return-ridge-g",58.3,-71.6),transit("return-ridge-h",22,-69),
  {id:"reveal-den",point:{x:entityPosition[0],z:entityPosition[1]},dwell:3},
]);
// Coarse long-distance planner runs only at a circuit destination change or
// a blocked-path retry. The usual fine navigation still governs pursuit.
const territoryNavigator=createGridNavigator({isBlocked:isEntityBlocked,worldLimit:WORLD_LIMIT,cellSize:1.5,maxExpandedNodes:2800});
let predatorWindowCheck=null,predatorTerritory=null,predatorAllSafe=false,coverSearch=null,retreatAnchor=null;
function resetPredatorBehavior(preserveCueCooldowns=false){pressure.reset();warnLatch(false);patrolPause=0;predatorBehavior.reset({preserveCueCooldowns});predatorWindowCheck=null;predatorAttackClip="Attack";predatorTerritory=null;coverSearch=null;retreatAnchor=null;predatorAllSafe=false;}
const predatorAttackTiming={windup:GAME_CONFIG.ENTITY_ATTACK_WINDUP,active:GAME_CONFIG.ENTITY_ATTACK_ACTIVE,recovery:GAME_CONFIG.ENTITY_ATTACK_RECOVERY};

let roamWaypoint=null,roamRetry=0,roamRetreating=false;
let entityBlockedSeconds=0,retreatBlockedSeconds=0;
let remoteVisualSpeed=0,remoteAttackAudible=false,remoteLastVoiceCueSeq=null;
let predatorVoiceCue=null,predatorVoiceCueSeq=0,predatorVoiceCueTtl=0;
function playPredatorSpatialCue(cue,listenerDistance){
  if(listenerDistance>=18)return;
  if(cue==="mimic"){
    if(!predatorVoice.play(audioEngine,listenerDistance,audioEngine.entityPan,audioEngine.entityOccluded))
      audioEngine.playEntityGrowl(Math.max(.12,1-listenerDistance/18),listenerDistance);
  }else if(cue==="light-warning")audioEngine.playEntityGrowl(Math.max(.18,1-listenerDistance/23),listenerDistance);
  else audioEngine.playEntityGrowl(Math.max(.12,1-listenerDistance/20),listenerDistance);
}
const storySuspense = createStorySuspense();
const forestMisdirection = createForestMisdirection();
function applyRunProfile(profile){
  const next=resolveRunProfile(profile);
  if(!sameRunProfile(next,runProfile))forestMisdirection.reset(next.seed);
  runProfile=next;runTuning=difficultyTuning(runProfile.difficulty);
  cellarArt.placeSupplies(applyCellarSupplyLayout(workshopLayout,next.seed));
  applyFieldStationSeed(fieldStations,next.seed,floorAt);
  fieldStationArt.syncPhysicalLayout();refreshFieldStationArt();
  if(hostDifficulty)hostDifficulty.value=runProfile.difficulty;
}
const entityAI = createEntityAI({
  onTransition: ({ state }) => {
    if (coopConnected && coopController?.getSnapshot().role === "host" && coopWorldState) {
      const command = coopWorldState.createCommand("entity_state_changed", "forest-entity", state);
      if (command) commitHostWorldCommand(command, "player-1");
    }
    // AI state is diagnostic/network data, not a notification to the player.
  },
});

function predatorPortalOccupied(destination,remotePlayer){
  return [camera.position,...(remotePlayer?[{x:remotePlayer.position[0],z:remotePlayer.position[2]}]:[])].some(p=>Math.hypot(p.x-destination.x,p.z-destination.z)<2.2);
}
function crossPredatorPortal(portal,delta,elapsed,{circuit=false}={}){
  // Only an authored, reached, unlocked link can change map coordinates. A
  // destination occupied by either live actor is rejected before this helper.
  entityGroup.position.set(portal.to.x,floorAt(portal.to.x,portal.to.z),portal.to.z);
  entityPath=[];entityPathIndex=0;entityPathTargetX=NaN;entityPathTargetZ=NaN;
  entityPerception.reset();resetPredatorBehavior();entityAttackSequence.cancel();entityAttackCue.visible=false;
  roamWaypoint=null;roamRetry=0;encounterPacing.release(4);
  if(!circuit)territoryCircuit.sync(entityGroup.position);
  entityAI.update(0,{enabled:true,withdraw:true});updateEntityVisual({elapsed,phase:"watching",delta,speed:0});
}
function observePlayerPassage(from,to,slot){
  if(!stalkStarted||!entityGroup.visible||entityCaught||coopController?.getSnapshot().role==="guest")return;
  const trail=witnessedPassage({links:createPassageLinks({sites,cave:caveState,bunker:bunkerState}),from,to,
    entity:entityGroup.position,visible:hasEntityVisualSight(entityGroup.position.x,entityGroup.position.z,from.x,from.z,slot==="player-1"?crouching:false),
    memory:entityPerception.getSnapshot(),state:entityAI.getSnapshot().state,slot});
  if(trail)entityPassageTrail=trail;
}
// Tower and the isolated human-only cellar are deliberately not monster
// destinations. The cellar hatch never becomes a witnessed predator portal.
function safePredatorRefuge(x,z){return onDeck(tower,x,z)||isHumanShelter(x,z);}
// Deck and disconnected human shelters are not ground-level predator routes.
function isEntityBlocked(x,z){return isBlocked(x,z)||safePredatorRefuge(x,z);}
function listenAtPatrolStop(delta,flee){
  if(roamWaypoint&&Math.hypot(roamWaypoint.x-entityGroup.position.x,roamWaypoint.z-entityGroup.position.z)<.7){
    roamWaypoint=null;
    if(!flee){
      patrolPause=.57+.48*Math.abs(Math.sin(entityGroup.position.z*.67+entityGroup.position.x*.3));
      roamRetry=patrolPause;
    }
  }
  if(patrolPause>0){
    patrolPause=Math.max(0,patrolPause-delta);
    entityGroup.rotation.y+=Math.sin(patrolPause*6.28)*delta*.78;
  }
}
function patrolWithoutReachablePlayers(delta,elapsed){
  // While both players occupy a legitimate refuge the creature keeps its
  // normal ground-level existence. No hidden target or attack is generated.
  const pace=encounterPacing.update(delta,{active:true});
  entityAI.update(delta,{enabled:true,withdraw:pace.releasing,retreatComplete:!pace.releasing});
  roamRetry=Math.max(0,roamRetry-delta);
  listenAtPatrolStop(delta,false);
  if(!roamWaypoint&&roamRetry<=0){
    const home=chooseTerritoryAnchor({entity:entityGroup.position,homes:territoryHomes,isBlocked:isEntityBlocked,hasClearPath:entityNavigator.hasClearPath});
    roamWaypoint=home?chooseTerritoryPatrol({entity:entityGroup.position,home,heading:entityGroup.rotation.y,direction:seededPatrolDirection(runProfile.seed,home.id),isBlocked:isEntityBlocked,hasClearPath:entityNavigator.hasClearPath}):null;
    if(!roamWaypoint)roamWaypoint=chooseRoamWaypoint({x:entityGroup.position.x,z:entityGroup.position.z,heading:entityGroup.rotation.y,
      isBlocked:isEntityBlocked,hasClearPath:entityNavigator.hasClearPath});
    if(!roamWaypoint)roamRetry=.6;
  }
  let speed=0;
  if(roamWaypoint){
    const x=entityGroup.position.x,z=entityGroup.position.z;
    const movement=moveEntityTowardTarget({x,z,targetX:roamWaypoint.x,targetZ:roamWaypoint.z,delta,speed:1.15,isBlocked:isEntityBlocked,
      moveSide:entityMoveSide,sideClock:entitySideClock});
    entityGroup.position.x=movement.x;entityGroup.position.z=movement.z;
    entityMoveSide=movement.moveSide;entitySideClock=movement.sideClock;
    if(movement.moved){
      speed=Math.hypot(movement.x-x,movement.z-z)/Math.max(delta,.001);
      entityGroup.rotation.y=turnTowardYaw(entityGroup.rotation.y,Math.atan2(movement.x-x,movement.z-z),delta);
    }else{roamWaypoint=null;roamRetry=.22;}
  }
  entityGroup.visible=true;
  updateEntityVisual({elapsed,phase:patrolPause>0?"listening":predatorVisualPhase({state:entityAI.getSnapshot().state,speed}),delta,speed});
  const distance=Math.hypot(entityGroup.position.x-camera.position.x,entityGroup.position.z-camera.position.z);
  // A refuge is safe, not silent if the creature is audibly nearby.
  audioEngine.entityOccluded=true;
  audioEngine.updateEntityStalking(distance,true,delta,speed);
}
function updateEntity(delta, elapsed) {
  predatorVoiceCueTtl=Math.max(0,predatorVoiceCueTtl-delta);
  if(coopSessionSuspended||entityCaught){pressure.reset();warnLatch(false);}
  if (coopSessionSuspended) return;
  if (coopConnected && coopController?.getSnapshot().role === "guest") {
    const remoteEntity = remoteEntityBuffer.sample();
    if (!remoteEntity) {
      warnLatch(false);entityGroup.visible = false;remoteAttackAudible=false;remoteLastVoiceCueSeq=null;
      audioEngine.updateEntityStalking(22, false, delta);
      return;
    }
    const previousRemoteYaw=entityGroup.rotation.y;
    const remoteDx=remoteEntity.position[0]-entityGroup.position.x,remoteDz=remoteEntity.position[2]-entityGroup.position.z;
    const remoteDistanceMoved=Math.hypot(remoteDx,remoteDz);
    const measuredSpeed=delta>0&&remoteDistanceMoved<.5?remoteDistanceMoved/delta:0;
    remoteVisualSpeed+=(measuredSpeed-remoteVisualSpeed)*Math.min(1,delta*8);
    entityGroup.position.set(remoteEntity.position[0], remoteEntity.position[1], remoteEntity.position[2]);
    entityGroup.rotation.y = remoteEntity.rotation[0];
    entityGroup.visible = remoteEntity.visible;
    entityAttackCue.visible = controlSettings.highContrast && remoteEntity.phase === "attacking";
    audioEngine.entityOccluded=remoteEntity.visible&&!hasLineOfSightXZ(camera.position.x,camera.position.z,entityGroup.position.x,entityGroup.position.z,true);
    if(audioEngine.context)predatorVoice.prepare(audioEngine);
    if(remoteEntity.voiceCue&&Number.isSafeInteger(remoteEntity.voiceCueSeq)&&remoteEntity.voiceCueSeq!==remoteLastVoiceCueSeq){
      remoteLastVoiceCueSeq=remoteEntity.voiceCueSeq;
      if(remoteEntity.visible)playPredatorSpatialCue(remoteEntity.voiceCue,Math.hypot(entityGroup.position.x-camera.position.x,entityGroup.position.z-camera.position.z));
    }
    const audibleAttack=remoteEntity.visible&&remoteEntity.phase==="attacking"&&Math.hypot(entityGroup.position.x-camera.position.x,entityGroup.position.z-camera.position.z)<14;
    if(audibleAttack&&!remoteAttackAudible)audioEngine.playEntityAttackTell(Math.hypot(entityGroup.position.x-camera.position.x,entityGroup.position.z-camera.position.z));
    remoteAttackAudible=audibleAttack;
    entityEyeMaterial.color.setHex(remoteEntity.phase === "attacking" ? 0xffb36b : 0x9bafa0);
    entityEyeMaterial.opacity = remoteEntity.phase === "attacking" ? 1 : 0.72;
    const remoteBackpedal=remoteDistanceMoved>.001&&(Math.sin(remoteEntity.rotation[0])*remoteDx+Math.cos(remoteEntity.rotation[0])*remoteDz)<-remoteDistanceMoved*.6;
    const phase=remoteEntity.visualPhase??(remoteEntity.state==="attacking"?"attacking":predatorVisualPhase({state:remoteEntity.state,
      speed:remoteEntity.phase!=="stalking"?0:remoteVisualSpeed,careful:remoteEntity.state==="investigating",backpedal:remoteBackpedal,
      turnDelta:Math.atan2(Math.sin(remoteEntity.rotation[0]-previousRemoteYaw),Math.cos(remoteEntity.rotation[0]-previousRemoteYaw))}));
    warnLatch(remoteEntity.visible&&phase==="roaring"&&!workshopState[INTERIOR.exit]&&atServiceDoor(workshopOrigin,entityGroup.position));
    updateEntityVisual({elapsed,swayTime:elapsed,phase,delta,speed:remoteVisualSpeed,attackClip:remoteEntity.attackClip,attackTime:remoteEntity.attackTime});
    audioEngine.updateEntityStalking(Math.hypot(entityGroup.position.x-camera.position.x,entityGroup.position.z-camera.position.z),remoteEntity.visible,delta,remoteVisualSpeed);
    return;
  }
  if (entityCaught) {
    entityAI.update(delta, { enabled: true, playerDown: true });
    entityAttackTimer -= delta;
    if (entityAttackTimer <= 0 && deathOverlay.hidden) {
      deathOverlay.hidden = false;
      restartButton.focus();
      mobileControls.classList.remove("is-visible");
      document.body.classList.remove("is-playing", "is-touch-playing");
      audioEngine.setPaused(true);
      if (controls.isLocked) controls.unlock();
      statusLabel.textContent = t("KONIEC / ENTITA ŤA DOSTIHLA");
    }
    return;
  }
  const gameActive=predatorSimulationActive({sceneStarted,documentHidden:document.hidden,localPlaying:touchPlaying||controls.isLocked,
    menuOpen:journalOpen||inventoryOpen||evidenceArchiveOpen||orientationOverlay?.hidden===false,coopConnected,sessionSuspended:coopSessionSuspended});
  if (stalkFinished) {audioEngine.updateEntityStalking(22,false,delta);return;}
  if (!gameActive) {
    audioEngine.updateEntityStalking(22, false, delta);
    return;
  }
  if(audioEngine.context)predatorVoice.prepare(audioEngine);
  // Predator simulation begins with a live world, not a quest or camera
  // trigger. Legacy dormant saves wake at the existing physical position.
  // Nearby resumes receive the normal brief release window, not a teleport.
  if(!stalkStarted||!stalkSpawned){
    stalkStarted=stalkSpawned=true;
    entityGroup.visible=true;
    entityFeintUsed=true;entityHiddenForReposition=false;entityReappearDelay=0;
    entityPerception.reset();resetPredatorBehavior();entityAttackSequence.cancel();entityAttackCue.visible=false;
    roamWaypoint=null;roamRetry=0;
    if(Math.hypot(camera.position.x-entityGroup.position.x,camera.position.z-entityGroup.position.z)<22)
      encounterPacing.release(18);
    entityAI.update(0,{enabled:true});
  }
  // Spotting the predator is an internal remembered fact, never a gate on
  // its movement, hearing, sight, or attacks. It must not turn toward the
  // player, stop moving, or give away the player's location by being seen.
  if(!entitySeen){
    const dx=entityGroup.position.x-camera.position.x,dz=entityGroup.position.z-camera.position.z;
    const distance=Math.hypot(dx,dz);
    if(distance<29&&distance>.001&&hasLineOfSightXZ(camera.position.x,camera.position.z,entityGroup.position.x,entityGroup.position.z)){
      const view=camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
      if((view.x*dx+view.z*dz)/distance>.22){
        entitySeen=entityGone=true;
        // No artificial stinger or warning: actual creature behavior supplies the sound.
      }
    }
  }else if(!entityGone)entityGone=true; // Legacy first-reveal checkpoint.
  const nextGuidance=nextPredatorGuidance(questManager.getSnapshot().main.stageId,entitySeen);
  if(nextGuidance)advanceMainQuest(nextGuidance);
  const lineOfSight = (fromX, fromZ, toX, toZ) => hasLineOfSightXZ(fromX, fromZ, toX, toZ);
  const remotePlayer = coopConnected && coopController?.getSnapshot().role === "host"
    ? remoteSnapshotBuffer.sample()
    : null;
  entityForwardDirection.set(0, 0, 1).applyQuaternion(entityGroup.quaternion);
  const lockedTargetSlot = entityAttackSequence.getSnapshot().phase !== "idle" ? entityTargetSlot : null;
  if(remotePlayer?.moving && remotePlayer.grounded && remotePlayerHealth>0){
    remoteNoiseClock+=delta;
    const profile=stanceProfile(remotePlayer.crouching,remotePlayer.flashlightOn);
    const interval=remotePlayer.sprinting?.34:profile.interval;
    if(remoteNoiseClock>=interval){
      remoteNoiseClock%=interval;
      entityPerception.emitNoise({x:remotePlayer.position[0],z:remotePlayer.position[2],
        loudness:remotePlayer.sprinting?1:profile.noise,kind:remotePlayer.crouching?"quiet-step":remotePlayer.sprinting?"sprint":"footstep"});
    }
  }else remoteNoiseClock=0;
  const selectedTarget = selectEntityTarget({
    lockedTargetSlot,
    entityPosition: [entityGroup.position.x, entityGroup.position.z],
    isPreferredTarget: (slot, position) => {
      const dx = position[0] - entityGroup.position.x;
      const dz = position[1] - entityGroup.position.z;
      const distance = Math.hypot(dx, dz);
      const facingDot = distance > 0.001
        ? (entityForwardDirection.x * dx + entityForwardDirection.z * dz) / distance
        : 1;
      const guest=slot==="player-2"&&remotePlayer;
      const isCrouched=guest?remotePlayer.crouching:crouching;
      const lit=guest?remotePlayer.flashlightOn:flashlightOn;
      const flashlightExposed = lit && distance <= flashlight.distance
        && (() => {
          const direction = guest?new THREE.Vector3(-Math.sin(remotePlayer.rotation[0]),0,-Math.cos(remotePlayer.rotation[0]))
            :camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
          const towardEntity = new THREE.Vector3(-dx, 0, -dz).normalize();
          return direction.dot(towardEntity) > Math.cos(flashlight.angle);
        })();
      return (flashlightExposed || distance<=GAME_CONFIG.ENTITY_SIGHT_RANGE*stanceProfile(isCrouched,lit).sightMultiplier
          && facingDot >= Math.cos(GAME_CONFIG.ENTITY_SIGHT_HALF_ANGLE))
        && hasEntityVisualSight(entityGroup.position.x,entityGroup.position.z,position[0],position[1],isCrouched);
    },
    players: [
      {
        slot: "player-1",
        position: [camera.position.x, camera.position.z],
        active: healthSystem.getSnapshot().current > 0 && !safePredatorRefuge(camera.position.x,camera.position.z),
        threat: Math.min(1,
          (Math.hypot(localSnapshotVelocity.x, localSnapshotVelocity.z) > 3.2 ? 0.72 : 0)
          + (flashlightOn ? 0.28 : 0)),
      },
      ...(remotePlayer ? [{
        slot: "player-2",
        position: [remotePlayer.position[0], remotePlayer.position[2]],
        active: remotePlayerHealth > 0 && !safePredatorRefuge(remotePlayer.position[0],remotePlayer.position[2]),
        threat: Math.min(1,
          (remotePlayer.sprinting ? 0.72 : remotePlayer.moving ? 0.18 : 0)
          + (remotePlayer.flashlightOn ? 0.28 : 0)),
      }] : []),
    ],
    currentTargetSlot: entityTargetSlot,
    switchMargin: 1.25,
    threatWeight: 2.5,
    lineOfSight: (a,b,c,d)=>hasLineOfSightXZ(a,b,c,d,true),
  });
  if (!selectedTarget && lockedTargetSlot) {
    // The target went down, left the level or lost its live snapshot. Never
    // redirect an already-telegraphed strike to the other player.
    entityAttackSequence.cancel();entityAttackCue.visible=false;
    encounterPacing.release(18);
    entityAI.update(0,{enabled:true,attackResolved:true});
    entityAI.update(0,{enabled:true,retreatComplete:true});
    // Let the no-target patrol branch handle the remainder without a phantom hit.
  }
  if (!selectedTarget) {
    if(!predatorAllSafe){encounterPacing.release(8);entityPerception.reset();resetPredatorBehavior(true);predatorAllSafe=true;roamWaypoint=null;roamRetry=0;}
    entityAttackSequence.cancel();
    entityAttackCue.visible=false;
    if(entityAI.getSnapshot().state==="attacking") {
      entityAI.update(0,{enabled:true,attackResolved:true});
      entityAI.update(0,{enabled:true,retreatComplete:true});
    }
    patrolWithoutReachablePlayers(delta,elapsed);
    return;
  }
  predatorAllSafe=false;
  if (selectedTarget) entityTargetSlot = selectedTarget.slot;
  const targetSlot = selectedTarget?.slot ?? "player-1";
  const targetX = selectedTarget?.position[0] ?? camera.position.x;
  const targetZ = selectedTarget?.position[1] ?? camera.position.z;
  const targetPosition={x:targetX,z:targetZ};
  const portal=entityPassageTrail?.link;
  const portalResult=advancePassage(entityPassageTrail,{
    dt:delta,entity:entityGroup.position,target:targetPosition,slot:targetSlot,isBlocked,
    occupied:Boolean(portal&&predatorPortalOccupied(portal.to,remotePlayer)),
  });
  entityPassageTrail=portalResult.trail;
  if(portalResult.cross&&portal){
    crossPredatorPortal(portal,delta,elapsed);
    return;
  }
  const remoteAim=targetSlot==="player-2"&&remotePlayer;
  const targetViewDirection=remoteAim ? new THREE.Vector3(0,0,-1).applyEuler(
    new THREE.Euler(remotePlayer.rotation[1]??0,remotePlayer.rotation[0],0,"YXZ")) : camera.getWorldDirection(new THREE.Vector3());
  const chaseVector = new THREE.Vector3(
    targetX - entityGroup.position.x,
    0,
    targetZ - entityGroup.position.z,
  );
  const chaseDistance = chaseVector.length();
  const directorPresentation = entityDirector.update(delta, {
    active: stalkStarted && !stalkFinished,
    entityDistance: chaseDistance,
  });
  const listenerDistance = Math.hypot(entityGroup.position.x - camera.position.x, entityGroup.position.z - camera.position.z);


  // Block 35 — throttled sight, flashlight exposure, footsteps and last-known-position memory.
  const viewDirection = targetViewDirection;
  const towardEntity = new THREE.Vector3(
    entityGroup.position.x - targetX,
    floorAt(entityGroup.position.x,entityGroup.position.z)+.9-(remoteAim?remotePlayer.position[1]:camera.position.y),
    entityGroup.position.z - targetZ,
  ).normalize();
  const targetCrouching=targetSlot==="player-2"&&remotePlayer?remotePlayer.crouching:crouching;
  const targetFlashlight=targetSlot==="player-2"&&remotePlayer?remotePlayer.flashlightOn:flashlightOn;
  const flashlightIlluminatesEntity = targetFlashlight
    && chaseDistance <= flashlight.distance
    && viewDirection.dot(towardEntity) > Math.cos(flashlight.angle)
    && hasEntityVisualSight(entityGroup.position.x,entityGroup.position.z,targetX,targetZ,targetCrouching);
  entityForwardDirection.set(0, 0, 1).applyQuaternion(entityGroup.quaternion);
  const perception = entityPerception.update(delta, {
    entity: {
      x: entityGroup.position.x,
      z: entityGroup.position.z,
      facingX: entityForwardDirection.x,
      facingZ: entityForwardDirection.z,
    },
    player: { id:targetSlot,x: targetX, z: targetZ, crouching:targetCrouching,flashlightOn:targetFlashlight },
    lineOfSight,
    visualLineOfSight:(a,b,c,d)=>hasEntityVisualSight(a,b,c,d,targetCrouching),
    hearingSourceAllowed:(x,z)=>!isHumanShelter(x,z),
    flashlightOnTarget: flashlightIlluminatesEntity,sensitivity:runTuning.sense,
  });
  const hasCover = !lineOfSight(
    targetX, targetZ,
    entityGroup.position.x, entityGroup.position.z,
  );
  const priorState=entityAI.getSnapshot().state;
  const targetVelocity=targetSlot==="player-2"&&remotePlayer?remotePlayer.velocity:[localSnapshotVelocity.x,0,localSnapshotVelocity.z];
  const towardSpeed=chaseDistance>.001&&targetVelocity?-(targetVelocity[0]*chaseVector.x+targetVelocity[2]*chaseVector.z)/chaseDistance:0;
  // A quiet interval is an opportunity to leave, not temporary invulnerability
  // to someone deliberately closing on the monster. Require clear senses.
  const provoked=provokedAtCloseRange({distance:chaseDistance,visible:!hasCover&&
    hasEntityVisualSight(entityGroup.position.x,entityGroup.position.z,targetX,targetZ,targetCrouching),
    approachSpeed:towardSpeed,crouching:targetCrouching,cornered:retreatBlockedSeconds>.8});
  const observed=perception.canSeePlayer?targetPosition:perception.lastKnownPosition;
  const observedDistance=observed?Math.hypot(entityGroup.position.x-observed.x,entityGroup.position.z-observed.z):Infinity;
  const locationPacing=encounterLocationProfile(soundSurface(targetX,targetZ),runTuning);
  const pace=encounterPacing.update(delta,{
    profile:locationPacing,active:true,engaged:observedDistance<=18&&(priorState==="chasing"||priorState==="investigating"),
    attackBusy:priorState==="attacking",provoked,
  });
  const withdrawing=pace.releasing&&priorState!=="attacking";
  entityAI.update(delta,{
    enabled:true,heardNoise:perception.heardNoise,playerVisible:perception.canSeePlayer,
    hasInvestigationTarget:Boolean(perception.lastKnownPosition)
      &&Math.hypot(entityGroup.position.x-perception.lastKnownPosition.x,entityGroup.position.z-perception.lastKnownPosition.z)>1.2,
    withdraw:withdrawing,retreatComplete:!pace.releasing,provoked:provoked&&!pace.releasing,
  });
  // Unscripted gaze no longer hides or freezes the creature. A light beam
  // still slows an approach; the entity can continue moving and react.
  const previousEntityYaw=entityGroup.rotation.y;
  const stimulusResponse=getEntityStimulusResponse(perception);
  entityAwareness+=(stimulusResponse.awareness-entityAwareness)*Math.min(1,delta*stimulusResponse.responseRate);
  const predatorMilestones=getCampaignUnlockedAreas();
  const choicePressure=getRadioChoiceEntityPressure(getRadioChoiceOutcome(predatorMilestones));
  const aiState=entityAI.getSnapshot().state;
  const approachSpeed=entityApproachSpeed({state:aiState,awareness:entityAwareness,
    director:directorPresentation.speedMultiplier,flashlight:flashlightIlluminatesEntity,
    choicePressure,stimulusMultiplier:stimulusResponse.approachMultiplier});
  if(provoked&&!pace.releasing&&aiState!=="attacking"){
    entityGroup.rotation.set(0,turnTowardYaw(entityGroup.rotation.y,Math.atan2(chaseVector.x,chaseVector.z),delta),0,"YXZ");
  }
  const knownTarget = perception.canSeePlayer ? null : perception.lastKnownPosition;
  const searchTarget = knownTarget
    ? getEntitySearchTarget({
      entityX: entityGroup.position.x,
      entityZ: entityGroup.position.z,
      memoryX: knownTarget.x,
      memoryZ: knownTarget.z,
      memoryAge: perception.memoryAge ?? Number.POSITIVE_INFINITY,
      source: perception.lastKnownSource,
      originX:perception.memoryOrigin?.x,originZ:perception.memoryOrigin?.z,
      canApproach:(x,z)=>!isEntityBlocked(x,z),
    })
    : null;
  let navigationTargetX = perception.canSeePlayer
    ? targetX
    : searchTarget?.x ?? entityGroup.position.x;
  let navigationTargetZ = perception.canSeePlayer
    ? targetZ
    : searchTarget?.z ?? entityGroup.position.z;
  if (!perception.canSeePlayer && knownTarget && perception.lastKnownSource === "sight"
    && perception.memoryAge !== null && perception.memoryAge <= 3.2) {
    if(!coverSearch||Math.hypot(knownTarget.x-coverSearch.memory.x,knownTarget.z-coverSearch.memory.z)>.4){
      const point=getEntityCoverWaypoint({entityX:entityGroup.position.x,entityZ:entityGroup.position.z,
        memoryX:knownTarget.x,memoryZ:knownTarget.z,isBlocked:isEntityBlocked,lineOfSight,
        canApproach:(x,z)=>entityNavigator.hasClearPath(entityGroup.position.x,entityGroup.position.z,x,z)});
      coverSearch={memory:{...knownTarget},point};
    }
    const coverWaypoint = coverSearch.point;
    if (coverWaypoint) {
      navigationTargetX = coverWaypoint.x;
      navigationTargetZ = coverWaypoint.z;
    }
  }else coverSearch=null;
  // Check a shuttered building's perimeter when a sound/last sight leads to
  // a room that is closed off. One window check per memory, then resume the
  // ordinary sweep. It cannot change attack LOS through walls.
  const closedHouse=!cabinState.getSnapshot().entryDoorOpen
    ?[predatorHouses[0]]:[];
  if(!knownTarget||perception.canSeePlayer||
     predatorWindowCheck&&Math.hypot(knownTarget.x-predatorWindowCheck.memory.x,knownTarget.z-predatorWindowCheck.memory.z)>1.4)
    predatorWindowCheck=null;
  if(knownTarget&&!perception.canSeePlayer&&aiState==="investigating"&&!withdrawing&&hasCover&&!predatorWindowCheck){
    const approach=chooseMemoryApproach({memory:knownTarget,entity:entityGroup.position,buildings:closedHouse,isBlocked:isEntityBlocked,hasClearPath:entityNavigator.hasClearPath});
    if(approach)predatorWindowCheck={memory:{...knownTarget},point:approach,remaining:4.5};
  }
  if(predatorWindowCheck){
    predatorWindowCheck.remaining=Math.max(0,predatorWindowCheck.remaining-delta);
    if(cabinState.getSnapshot().entryDoorOpen)predatorWindowCheck.remaining=0;
    if(predatorWindowCheck.remaining>0&&!perception.canSeePlayer&&aiState==="investigating"){
      navigationTargetX=predatorWindowCheck.point.x;navigationTargetZ=predatorWindowCheck.point.z;
    }
  }
  const latch=pressure.update(delta,{
    origin:workshopOrigin,body:entityGroup.position,memory:knownTarget,
    source:perception.lastKnownSource,closed:!workshopState[INTERIOR.exit],
    enabled:!withdrawing&&!entityPassageTrail&&!perception.canSeePlayer&&aiState==="investigating",
    blocked:atServiceDoor(workshopOrigin,entityGroup.position)&&isEntityBlocked(entityGroup.position.x,entityGroup.position.z)
  });
  if(latch.aim){navigationTargetX=latch.aim.x;navigationTargetZ=latch.aim.z;}
  if(latch.warning){
    entityGroup.rotation.set(0,turnTowardYaw(entityGroup.rotation.y,0,delta),0,"YXZ");
    if(latch.knock)playWorldCue("door",workshopLayout[INTERIOR.exit].point,13);
    if(latch.breakLatch)breachLatch();
  }
  warnLatch(Boolean(latch.warning&&!latch.breakLatch));
  const memoryForBeat=predatorWindowCheck?.remaining>0?predatorWindowCheck.point:knownTarget;
  const predatorReaction=predatorBehavior.update(delta,{active:true,state:aiState,position:entityGroup.position,
    memory:memoryForBeat,visible:perception.canSeePlayer,flashlight:flashlightIlluminatesEntity,
    distance:chaseDistance,occluded:hasCover,withdraw:withdrawing,profile:predatorStoryProfile(predatorMilestones),
    startled:perception.heardNoiseKind==="impact"&&Boolean(knownTarget)&&Math.hypot(entityGroup.position.x-knownTarget.x,entityGroup.position.z-knownTarget.z)<3.5});
  const hasPerceptionTarget = perception.canSeePlayer || Boolean(searchTarget) || (predatorWindowCheck?.remaining??0)>0;
  const roaming=withdrawing||!hasPerceptionTarget;
  // Withdrawal follows actual sensed evidence (or the just-resolved attack),
  // never traces an unseen player's live location through obstacles.
  if(observed)retreatAnchor={...observed};
  if(!withdrawing&&!observed)retreatAnchor=null;
  const retreatDistance=retreatAnchor?Math.hypot(entityGroup.position.x-retreatAnchor.x,entityGroup.position.z-retreatAnchor.z):Infinity;
  if(!roaming||withdrawing||entityPassageTrail)patrolPause=0;
  const flee=withdrawing&&retreatDistance<22;
  const migration=territoryCircuit.update(delta,{entity:entityGroup.position,eligible:roaming&&!flee&&!entityPassageTrail&&aiState!=="attacking",
    links:territoryLinks,isBlocked:isEntityBlocked,occupied:p=>predatorPortalOccupied(p,remotePlayer)});
  if(migration.cross){crossPredatorPortal(migration.cross,delta,elapsed,{circuit:true});return;}
  const migrationTarget=migration.target;
  if(migrationTarget){navigationTargetX=migrationTarget.x;navigationTargetZ=migrationTarget.z;roamWaypoint=null;roamRetry=0;}
  else if(roaming){
    roamRetry=Math.max(0,roamRetry-delta);
    if(roamRetreating!==flee){roamWaypoint=null;roamRetry=0;roamRetreating=flee;}
    listenAtPatrolStop(delta,flee);
    if(flee&&roamWaypoint&&Math.hypot(roamWaypoint.x-retreatAnchor.x,roamWaypoint.z-retreatAnchor.z)<retreatDistance-.3)roamWaypoint=null;
    if(!roamWaypoint&&roamRetry<=0){
      const localHome=!flee?chooseTerritoryAnchor({entity:entityGroup.position,homes:territoryHomes,isBlocked:isEntityBlocked,hasClearPath:entityNavigator.hasClearPath}):null;
      if(!flee&&(!predatorTerritory||(predatorTerritory.z>400)!==(entityGroup.position.z>400)
         ||Math.hypot(predatorTerritory.x-entityGroup.position.x,predatorTerritory.z-entityGroup.position.z)>38)){
        predatorTerritory=localHome??{id:"current-territory",x:entityGroup.position.x,z:entityGroup.position.z};
      }else if(!flee&&localHome&&predatorTerritory?.id==="current-territory")predatorTerritory=localHome;
      const home=!flee?predatorTerritory:null;
      // Travel home by ordinary movement; once in the territory, patrol the
      // edges instead of walking forever in a straight line.
      const homeHeading=home&&Math.hypot(home.x-entityGroup.position.x,home.z-entityGroup.position.z)>8
        ?Math.atan2(home.x-entityGroup.position.x,home.z-entityGroup.position.z):entityGroup.rotation.y;
      roamWaypoint=home?chooseTerritoryPatrol({entity:entityGroup.position,home,heading:homeHeading,direction:seededPatrolDirection(runProfile.seed,home.id),isBlocked:isEntityBlocked,hasClearPath:entityNavigator.hasClearPath}):null;
      if(!roamWaypoint)roamWaypoint=chooseRoamWaypoint({
        x:entityGroup.position.x,z:entityGroup.position.z,heading:homeHeading,
        awayFrom:flee?retreatAnchor:null,
        isBlocked:isEntityBlocked,hasClearPath:entityNavigator.hasClearPath,
      });
      if(!roamWaypoint)roamRetry=.6;
    }
    if(roamWaypoint){navigationTargetX=roamWaypoint.x;navigationTargetZ=roamWaypoint.z;}
  }else{roamWaypoint=null;roamRetry=0;}
  let actualEntitySpeed = 0;
  const nearbyMemory = knownTarget && perception.memoryAge <= 1.4 && Math.hypot(
    knownTarget.x-entityGroup.position.x, knownTarget.z-entityGroup.position.z
  ) <= GAME_CONFIG.ENTITY_ATTACK_RANGE && lineOfSight(
    entityGroup.position.x, entityGroup.position.z, knownTarget.x, knownTarget.z
  );
  // A sidestep around the door may leave the body facing away from a nearby
  // sound. Turn toward the sensed position before trying to squeeze closer.
  if (aiState !== "attacking" && nearbyMemory&&!roaming) {
    entityGroup.rotation.set(0,turnTowardYaw(entityGroup.rotation.y,Math.atan2(knownTarget.x-entityGroup.position.x,knownTarget.z-entityGroup.position.z),delta),0,"YXZ");
  }
  const targetFootY=targetSlot==="player-2"&&remotePlayer?
    remotePlayer.grounded?floorAt(targetX,targetZ):remotePlayer.position[1]-stanceProfile(targetCrouching).eyeHeight
    :camera.position.y-stanceEyeHeight;
  const heightInRange=attackHeightReachable(floorAt(entityGroup.position.x,entityGroup.position.z),targetFootY);
  const inStrikeRange = perception.canSeePlayer && !hasCover && heightInRange
    && chaseDistance <= GAME_CONFIG.ENTITY_ATTACK_RANGE;
  const followingPassage=Boolean(entityPassageTrail);
  if(followingPassage){navigationTargetX=entityPassageTrail.link.from.x;navigationTargetZ=entityPassageTrail.link.from.z;}
  const navDistance=Math.hypot(navigationTargetX-entityGroup.position.x,navigationTargetZ-entityGroup.position.z);
  // Sniff/search beat is bounded. Attack range and actual contact always
  // win over presentation; returning or following a real portal never pauses.
  const shouldMove=latch.warning?false:followingPassage?navDistance>.22:migrationTarget?!migration.waiting&&navDistance>.22:roaming?Boolean(roamWaypoint):
    !predatorReaction.pause&&!inStrikeRange&&!nearbyMemory&&navDistance>.18&&hasPerceptionTarget;
  const backpedal=withdrawing&&flee&&!followingPassage&&perception.canSeePlayer&&!hasCover&&chaseDistance>3.6&&chaseDistance<8.5&&pace.protectedFor>.0001;
  const cautious=aiState==="investigating"&&!perception.canSeePlayer&&perception.lastKnownSource!=="impact"&&navDistance<5.5;
  if(!latch.warning&&predatorReaction.pause&&aiState!=="attacking"&&memoryForBeat){
    entityGroup.rotation.set(0,turnTowardYaw(entityGroup.rotation.y,Math.atan2(memoryForBeat.x-entityGroup.position.x,memoryForBeat.z-entityGroup.position.z),delta),0,"YXZ");
  }
  if (aiState !== "attacking" && shouldMove) {
    entityPathRetry = Math.max(0, entityPathRetry - delta);
    const targetMoved = !Number.isFinite(entityPathTargetX)
      || Math.hypot(navigationTargetX - entityPathTargetX, navigationTargetZ - entityPathTargetZ) > GAME_CONFIG.ENTITY_NAV_TARGET_REPATH_DISTANCE;
    const pathFinished = entityPath.length > 0 && entityPathIndex >= entityPath.length;
    if (targetMoved || pathFinished || (entityPathBlocked && entityPathRetry <= 0)) {
      entityPathTargetX = navigationTargetX;
      entityPathTargetZ = navigationTargetZ;
      const directPathClear = entityNavigator.hasClearPath(
        entityGroup.position.x, entityGroup.position.z,
        navigationTargetX, navigationTargetZ,
      );
      if (directPathClear) {
        entityPath = [];
        entityPathIndex = 0;
        entityPathBlocked = false;
      } else {
        const routePlanner=migrationTarget&&navDistance>35?territoryNavigator:entityNavigator;
        if(routePlanner===territoryNavigator)routePlanner.invalidate();
        entityPath = routePlanner.findPath(entityGroup.position.x,entityGroup.position.z,navigationTargetX,navigationTargetZ);
        entityPathIndex = 0;
        entityPathBlocked = entityPath.length === 0;
        entityPathRetry = migrationTarget?4:GAME_CONFIG.ENTITY_NAV_RETRY_DELAY;
      }
    }

    let movementTarget = { x: navigationTargetX, z: navigationTargetZ };
    if (entityPathIndex < entityPath.length) {
      movementTarget = entityPath[entityPathIndex];
      if (Math.hypot(
        movementTarget.x - entityGroup.position.x,
        movementTarget.z - entityGroup.position.z,
      ) < 0.20 || (Math.hypot(movementTarget.x-entityGroup.position.x,movementTarget.z-entityGroup.position.z)<0.85
        && entityPathIndex+1<entityPath.length && entityNavigator.hasClearPath(entityGroup.position.x,entityGroup.position.z,entityPath[entityPathIndex+1].x,entityPath[entityPathIndex+1].z))) {
        entityPathIndex += 1;
        movementTarget = entityPath[entityPathIndex] ?? { x: navigationTargetX, z: navigationTargetZ };
      }
    }

    const previousEntityX = entityGroup.position.x;
    const previousEntityZ = entityGroup.position.z;
    const livingBodies=[...(healthSystem.getSnapshot().current>0?[{x:camera.position.x,z:camera.position.z}]:[]),
      ...(remotePlayer&&remotePlayerHealth>0?[{x:remotePlayer.position[0],z:remotePlayer.position[2]}]:[])]
      .filter(p=>!safePredatorRefuge(p.x,p.z)&&(p.z>400)===(previousEntityZ>400));
    const headingError=Math.atan2(movementTarget.x-previousEntityX,movementTarget.z-previousEntityZ)-entityGroup.rotation.y;
    const align=backpedal?1:Math.max(.14,Math.min(1,.51+Math.cos(headingError)*.68));
    const movement = moveEntityTowardTarget({
      x: entityGroup.position.x,
      z: entityGroup.position.z,
      targetX: movementTarget.x,
      targetZ: movementTarget.z,
      delta,
      speed: align*(followingPassage?3.2:migrationTarget?(entityGroup.position.z>400?2.45:4.2):roaming?(flee?(backpedal?.85:retreatDistance<6?4.1:2.6):1.15):cautious?Math.min(navDistance<2.8?.65:1.35,approachSpeed):approachSpeed),
      isBlocked: (x,z) => isEntityBlocked(x,z)||blocksPlayerBodyStep({x:previousEntityX,z:previousEntityZ,nextX:x,nextZ:z,players:livingBodies}),
      moveSide: entityMoveSide,
      sideClock: entitySideClock,
    });
    entityGroup.position.x = movement.x;
    entityGroup.position.z = movement.z;
    entityMoveSide = movement.moveSide;
    entitySideClock = movement.sideClock;
    const movedX = movement.x - previousEntityX;
    const movedZ = movement.z - previousEntityZ;
    const run=Math.hypot(movedX,movedZ);
    const rise=Math.min(.35*run,Math.abs(floorAt(movement.x,movement.z)-floorAt(previousEntityX,previousEntityZ)));
    actualEntitySpeed = delta > 0 ? Math.hypot(run,rise)/delta : 0;
    if(actualEntitySpeed<.08){
      entityBlockedSeconds+=delta;
      if(roaming){roamWaypoint=null;roamRetry=.22;}
      if(entityBlockedSeconds>.65){
        // Re-evaluate the blocked route rather than running in place against
        // a door jamb or cached path. Real collision still governs movement.
        entityPath=[];entityPathIndex=0;entityPathTargetX=NaN;entityPathTargetZ=NaN;
        if(!entityPathBlocked)entityPathRetry=migrationTarget?2:0;
        entityPathBlocked=true;entityBlockedSeconds=0;
      }
    }else entityBlockedSeconds=0;
    if (movement.moved && Math.hypot(movedX, movedZ) > 0.0001) {
      // Retreat is authored as a backward gait: face the threat only during
      // this short protected interval, then turn and run normally.
      const heading=backpedal?Math.atan2(chaseVector.x,chaseVector.z):Math.atan2(movedX,movedZ);
      entityGroup.rotation.set(0,turnTowardYaw(entityGroup.rotation.y,heading,delta),0,"YXZ");
    }
  }

  retreatBlockedSeconds=withdrawing&&flee&&actualEntitySpeed<.08?retreatBlockedSeconds+delta:0;
  if(!shouldMove)entityBlockedSeconds=0;
  // The world geometry and camera frustum provide occlusion. Looking away
  // does not change existence, including for the other CO-OP player.
  entityGroup.visible=true;
  audioEngine.entityOccluded=listenerDistance<26&&!hasLineOfSightXZ(camera.position.x,camera.position.z,entityGroup.position.x,entityGroup.position.z,true);
  if(latch.start||predatorReaction.cue&&!latch.warning){
    predatorVoiceCue=latch.start?"growl":predatorReaction.cue;predatorVoiceCueSeq++;predatorVoiceCueTtl=.7;
    // The host chooses the rare cue, but each listener spatializes it relative
    // to the same actual creature position. A short TTL prevents old calls.
    playPredatorSpatialCue(predatorVoiceCue,listenerDistance);
  }
  audioEngine.updateEntityStalking(listenerDistance+(withdrawing?5:0),true,delta,actualEntitySpeed);
  const remainingDistance = Math.hypot(
    entityGroup.position.x - targetX,
    entityGroup.position.z - targetZ,
  );
  const currentAiState = entityAI.getSnapshot().state;
  if (currentAiState === "chasing" && !pace.releasing
    && remainingDistance <= GAME_CONFIG.ENTITY_ATTACK_RANGE
    && !hasCover && perception.canSeePlayer && heightInRange) {
    const yaw=remainingDistance>.001?Math.atan2(targetX-entityGroup.position.x,targetZ-entityGroup.position.z):entityGroup.rotation.y;
    entityGroup.rotation.set(0,turnTowardYaw(entityGroup.rotation.y,yaw,delta),0,"YXZ");
    const error=Math.abs(Math.atan2(Math.sin(yaw-entityGroup.rotation.y),Math.cos(yaw-entityGroup.rotation.y)));
    // A close player outside the forward arc is not struck instantly by a
    // visually backwards creature. Orient first, preserve real dodge time.
    if(error<.29)entityAI.update(0, { enabled: true, attackRange: true });
  }

  const attackStateNow = entityAI.getSnapshot().state === "attacking";
  if (attackStateNow) {
    entityGroup.visible = true;
    if (entityAttackSequence.getSnapshot().phase === "idle") {
      if (remainingDistance > .001) entityGroup.lookAt(targetX, entityGroup.position.y, targetZ);
      // A sprint into clear open ground can produce a short leap, never across
      // a jamb/furniture collider. It shares the same actual hit arc/health
      // authority; all stationary or indoor attacks retain the original bite.
      predatorAttackClip=importedEntity?.controller.clipNames.includes("Pounce")?
        choosePredatorAttackClip({entity:entityGroup.position,target:targetPosition,approachSpeed:actualEntitySpeed,
          indoor:inTimberBuilding(entityGroup.position.x,entityGroup.position.z)||inTimberBuilding(targetX,targetZ),
          isBlocked,floorAt}):"Attack";
      if (entityAttackSequence.start({
        entityX: entityGroup.position.x,
        entityZ: entityGroup.position.z,
        targetX: targetX,
        targetZ: targetZ,
        facingX: Math.sin(entityGroup.rotation.y),
        facingZ: Math.cos(entityGroup.rotation.y),
      })) {
        const locked=entityAttackSequence.getSnapshot();attackAdvance.start({clip:predatorAttackClip,facingX:locked.facingX,facingZ:locked.facingZ});
        audioEngine.playEntityAttackTell(listenerDistance);
        if(targetSlot==="player-1") statusLabel.textContent = t("ENTITA SA NAPRIAHLA / UHNI!");
      }
    }

    const beforeAttack=entityAttackSequence.getSnapshot();
    const attackBodies=[...(healthSystem.getSnapshot().current>0?[camera.position]:[]),...(remotePlayer&&remotePlayerHealth>0?[{x:remotePlayer.position[0],z:remotePlayer.position[2]}]:[])].filter(p=>(p.z>400)===(entityGroup.position.z>400));
    const advance=attackAdvance.advance({entity:entityGroup.position,phase:beforeAttack.phase,phaseTime:beforeAttack.phaseTime,delta,windup:predatorAttackTiming.windup,
      isBlocked:(x,z,oldX,oldZ)=>isEntityBlocked(x,z)||Math.abs(floorAt(x,z)-floorAt(oldX,oldZ))>.12||blocksPlayerBodyStep({x:oldX,z:oldZ,nextX:x,nextZ:z,players:attackBodies})});
    entityGroup.position.x=advance.x;entityGroup.position.z=advance.z;entityGroup.position.y=floorAt(advance.x,advance.z);
    const attack = entityAttackSequence.update(delta, {
      entityX: entityGroup.position.x,
      entityZ: entityGroup.position.z,
      playerX: targetX,
      playerZ: targetZ,
      entityFootY:floorAt(entityGroup.position.x,entityGroup.position.z),playerFootY:targetFootY,
      lineOfSight: hasLineOfSightXZ,
    });
    const attackTime=attack.strikeStarted?attackClipTime({phase:"strike",phaseTime:0},predatorAttackTiming,predatorAttackClip)
      :attackClipTime(attack,predatorAttackTiming,predatorAttackClip);
    updateEntityVisual({ elapsed, phase:"attacking", delta,attackTime,attackClip:predatorAttackClip });
    const attackIsTelegraphed = attack.phase === "windup" || attack.phase === "strike";
    entityAttackCue.visible = controlSettings.highContrast && attackIsTelegraphed;
    entityAttackCueMaterial.opacity = controlSettings.reducedFlashes ? .72 : attack.phase === "strike"
      ? 0.98
      : 0.48 + (Math.sin(elapsed * 17) + 1) * 0.16;
    entityAttackCueMaterial.color.setHex(attack.phase === "strike" ? 0xe75d49 : 0xf0a45c);
    entityEyeMaterial.color.setHex(attackIsTelegraphed ? 0xffb36b : 0x9bafa0);
    entityEyeMaterial.opacity = attackIsTelegraphed ? 1 : 0.72;

    if (attack.damage > 0) {
      let damage;
      if (targetSlot === "player-2" && coopConnected && coopController?.getSnapshot().role === "host") {
        const beforeHealth = remotePlayerHealth;
        const damageResult = coopReviveAuthority?.applyDamage("player-2", attack.damage);
        remotePlayerHealth = damageResult?.players?.find((player) => player.slot === "player-2")?.health ?? Math.max(0, remotePlayerHealth - attack.damage);
        const appliedDamage = beforeHealth - remotePlayerHealth;
        if (damageResult?.ok) broadcastCoopReviveState(coopReviveAuthority.snapshot());
        damage = {
          applied: appliedDamage > 0,
          damage: appliedDamage,
          incapacitated: remotePlayerHealth <= 0,
          condition: remotePlayerHealth <= 0 ? "incapacitated"
            : remotePlayerHealth <= 30 ? "critical"
              : remotePlayerHealth <= 65 ? "injured" : "healthy",
        };
        if (appliedDamage > 0) {
          const sent = coopController.send("player_damage", {
            eventId: `entity-hit-${entityCombatEventCounter++}`,
            targetSlot: "player-2",
            amount: appliedDamage,
            currentHealth: remotePlayerHealth,
          });
          if (!sent) console.warn("CO-OP damage event could not be sent.");
        }
      } else {
        if (coopConnected && coopController?.getSnapshot().role === "host" && coopReviveAuthority) {
          const result = coopReviveAuthority.applyDamage("player-1", attack.damage);
          if (result.ok) broadcastCoopReviveState(coopReviveAuthority.snapshot());
          const player = result.players?.find((entry) => entry.slot === "player-1");
          damage = { applied: result.ok, damage: attack.damage, incapacitated: player?.status !== "active", condition: player?.status === "downed" ? "incapacitated" : "injured" };
        } else {
          damage = healthSystem.applyDamage(attack.damage, { type: "physical", source: "entity" });
        }
      }
      if (damage.applied) {
        audioEngine.playEntityAttackImpact(listenerDistance);
        if(targetSlot==="player-1")audioEngine.playLanding();
      }
      if (damage.incapacitated && targetSlot === "player-1" && !coopConnected) {
        entityCaught = true;
        entityAttackCue.visible = false;
        entityEyeMaterial.color.setHex(0x9bafa0);
        entityEyeMaterial.opacity = 0.72;
        entityAttackTimer = 0.72;
        entityAI.update(0, { enabled: true, playerDown: true });
        releaseAllTouchInputs();
        touchPlaying = false;
        advanceMainQuest("caught");
        statusLabel.textContent = t("NEBEZPEČENSTVO / ZDRAVIE VYČERPANÉ");
      } else if (damage.incapacitated) {
        statusLabel.textContent = t("HRÁČ JE VYRADENÝ / SPOLUHRÁČ HO MÔŽE OŽIVIŤ");
      } else if (damage.applied && targetSlot === "player-1") {
        statusLabel.textContent = t(damage.condition === "critical"
          ? "KRITICKÉ ZRANENIE / UTEKAJ"
          : "ZASIAHNUTÝ / USTÚP OD ENTITY");
      }
    }

    if (attack.resolved && !entityCaught) {
      entityAI.update(0,{enabled:true,attackResolved:true});
      encounterPacing.release(locationPacing.releaseSeconds);
      entityGone=entitySeen=stalkStarted=stalkSpawned=true;
      entityGroup.visible=true;
      entityAttackCue.visible=false;
      entityEyeMaterial.color.setHex(0x9bafa0);entityEyeMaterial.opacity=.72;
      const lastSensed=perception.canSeePlayer?targetPosition:knownTarget;
      entityPerception.reset();resetPredatorBehavior(true);retreatAnchor=lastSensed?{...lastSensed}:null;entityDirector.reset();
      entityPath=[];entityPathIndex=0;entityPathTargetX=NaN;entityPathTargetZ=NaN;
      entityPathRetry=0;entityPathBlocked=false;
      roamWaypoint=null;roamRetry=0;entityAwareness=0;entityBlockedSeconds=retreatBlockedSeconds=0;
      entityReappearDelay=0;entityHiddenForReposition=false;
      // Preserve current injury/revival feedback, but don't announce a
      // guaranteed safe retreat. A missed strike ends the local windup cue.
      if(!attack.hit && statusLabel.textContent===t("ENTITA SA NAPRIAHLA / UHNI!"))
        statusLabel.textContent="";
      entityAttackSequence.cancel();
    }
  } else {
    const turnDelta=Math.atan2(Math.sin(entityGroup.rotation.y-previousEntityYaw),Math.cos(entityGroup.rotation.y-previousEntityYaw));
    const retreatFacing=backpedal&&Math.cos(entityGroup.rotation.y-Math.atan2(chaseVector.x,chaseVector.z))>.65;
    const phase=latch.warning?"roaring":patrolPause>0?"listening":predatorVisualPhase({state:entityAI.getSnapshot().state,speed:actualEntitySpeed,
      waiting:predatorReaction.pause,careful:cautious,backpedal:retreatFacing,
      warning:predatorReaction.warning&&!withdrawing,
      // Turn clips have a measured 1.183m swept width, wider than the 1.12m
      // cabin doors. Keep them out of interiors and tight exterior jambs.
      turnDelta:inTimberBuilding(entityGroup.position.x,entityGroup.position.z)||entityGroup.position.z>400||
        [[.7,0],[-.7,0],[0,.7],[0,-.7]].some(([x,z])=>isBlocked(entityGroup.position.x+x,entityGroup.position.z+z))?0:turnDelta});

    updateEntityVisual({elapsed,phase,delta,speed:actualEntitySpeed});
    entityAttackCue.visible = false;
    entityEyeMaterial.color.setHex(0x9bafa0);
    entityEyeMaterial.opacity = 0.72;
  }
}

// These cues belong to the listener, not the shared world or the AI's hearing.
const storyCueAnchors = {
  cabin:cabinEntryDoorPosition,
  cave:caveWheel.getWorldPosition(new THREE.Vector3()),
  lumen:bunkerPowerConsole.getWorldPosition(new THREE.Vector3()),
  mast:mastReceiver.position,
  relays:returnRelayMounts,
};
const caveStepSource = new THREE.Vector3(-18.5,0,UNDERGROUND_Z-34.2);
let previousStoryVisual=null;
let storyPreview=null;
function storyCueSource(id) {
  if(RETURN_CUE_IDS.includes(id))return returnRelayMounts.find(row=>row.id===id)??storyCueAnchors.mast;
  return id==="cabin-knock" ? storyCueAnchors.cabin : id==="cave-steps" ? caveStepSource
    : id==="lumen-sag" ? storyCueAnchors.lumen : storyCueAnchors.mast;
}
function updateStorySuspense(delta,elapsed=0) {
  const cabin=cabinState.getSnapshot(),bunker=bunkerState.getSnapshot();
  const milestones=getCampaignUnlockedAreas();
  const returnPhase=signalPhase(milestones);
  storyCueAnchors.cabin=cabin.entryDoorOpen?cabinStoreDoorPosition:cabinEntryDoorPosition;
  const candidate=selectStoryCue(camera.position,storyCueAnchors,{
    cabinRead:cabin.recordRead,cabinClosed:!cabin.entryDoorOpen||!cabin.storeroomDoorOpen,inCabin:inCabinFrontRoom(),
    caveRead:caveState.getSnapshot().recordRead,powerRestored:bunker.powerRestored,
    transmissionRead:hasCampaignMilestone(milestones,"story-last-transmission"),
    mastReturned:hasCampaignMilestone(milestones,"story-mast-return"),
    radioDecided:hasCampaignMilestone(milestones,"story-radio-decision"),returnPhase,
  });
  const active=sceneStarted&&(touchPlaying||controls.isLocked)&&!document.hidden&&!entityCaught
    &&!journalOpen&&!inventoryOpen&&!evidenceArchiveOpen&&!consumableSystem.isActive();
  const ai=coopConnected&&coopController?.getSnapshot().role==="guest"?remoteEntityBuffer.sample()?.state:entityAI.getSnapshot().state;
  const danger=(ai==="attacking"||ai==="chasing")&&Math.hypot(
    camera.position.x-entityGroup.position.x,camera.position.z-entityGroup.position.z
  )<16;
  const preview=storyPreview;
  let frame;
  if(preview){
    if(!active)frame={started:null,cue:null,elapsed:0};
    else if(preview.elapsed>=2.5){storyPreview=null;frame={started:null,cue:null,elapsed:0};}
    else {
      frame={started:preview.started?null:preview.id,cue:preview.id,elapsed:preview.elapsed};
      preview.started=true;
      preview.elapsed+=Math.min(.1,Math.max(0,delta));
    }
  }else frame=storySuspense.update(delta,{active,danger,candidate,cueDwell:seededCueDwell(runProfile.seed,candidate)});
  if(frame.started){
    const source=storyCueSource(frame.started);
    const forward=camera.getWorldDirection(new THREE.Vector3()).setY(0);
    const distance=Math.hypot(source.x-camera.position.x,source.z-camera.position.z);
    const occluded=distance>3&&!hasLineOfSightXZ(camera.position.x,camera.position.z,source.x,source.z,true);
    audioEngine.playStoryCue(RETURN_CUE_IDS.includes(frame.started)?"mast-static":frame.started,source.x-camera.position.x,source.z-camera.position.z,forward.x,forward.z,occluded);
  }
  const rawDim=storyCueDim(frame.cue,frame.elapsed);
  const dim=controlSettings.reducedFlashes?1-(1-rawDim)*.35:rawDim;
  cabinLight.intensity=(4.7+Math.sin(elapsed*1.7)*.25)*(frame.cue==="cabin-knock"?dim:1);
  if(frame.cue==="lumen-sag"||previousStoryVisual==="lumen-sag"){
    const powered=bunker.powerRestored||Boolean(preview&&frame.cue==="lumen-sag");
    const lampDim=frame.cue==="lumen-sag"?dim:1;
    bunkerLightMaterial.color.setHex(facilityLighting(powered).panel).multiplyScalar(lampDim);
    setFacilityLighting(powered,lampDim*(powered?circuitEffects(getLumenCircuit().route).lighting:1));
    // Keep the player's flashlight and the real power state untouched.
    if(frame.cue==="lumen-sag") ambientLight.intensity=ambientArtIntensity(atmosphereProfile.ambientIntensity*.55*(.65+.35*dim));
    else if(camera.position.z>400) ambientLight.intensity=ambientArtIntensity(atmosphereProfile.ambientIntensity*.55);
  }
  if(frame.cue==="mast-static"||previousStoryVisual==="mast-static"){
    const base=hasCampaignMilestone(milestones,"story-mast-return")?4.1
      :hasCampaignMilestone(milestones,"story-last-transmission")?3.4:2.1;
    const mastDim=frame.cue==="mast-static"?dim:1;
    const aftermath=hasCampaignMilestone(milestones,"story-radio-decision")?campaignSignalAftermath(getRadioChoiceOutcome(milestones)):null;
    if(aftermath)setSignalMastOutcomeVisual(getRadioChoiceOutcome(milestones));
    else{
      mastBeaconLight.intensity=(preview&&frame.cue==="mast-static"?4.1:base)*mastDim;
      mastBeaconMaterial.color.setHex(hasCampaignMilestone(milestones,"story-mast-return")||preview&&frame.cue==="mast-static"?0x83c99a:0xc13b32).multiplyScalar(mastDim);
    }
  }
  returnRelays.update(camera.position,returnPhase,frame.cue,frame.elapsed,controlSettings.reducedFlashes);
  cabinRadioMeter.update(returnPhase,elapsed,controlSettings.reducedFlashes,Math.hypot(camera.position.x-cabinRadioWorldPosition.x,camera.position.z-cabinRadioWorldPosition.z)<8);
  previousStoryVisual=frame.cue;
  return {...frame,dim};
}

// Environmental suspicion continues throughout exploration, independent of
// the discovery flag and identically for both CO-OP listeners. Use only the
// existing audible threat envelope (never a predator position or AI phase).
function updateForestSuspense(delta,storyFrame){
  const misdirection=forestMisdirection.update(delta,forestSuspenseContext({
    playing:gameplayFrameActive()&&!stalkFinished,
    zone:audioEngine.zone,environment:audioEngine.environment,
    audioReady:audioEngine.canPlay()&&audioEngine.mixLevels.ambience>0&&audioEngine.volume>0,
    storyBusy:storySuspense.isBusy()||Boolean(storyFrame?.cue),
    hiding:Boolean(activeHiding),consuming:consumableSystem.isActive(),
    threatAudible:audioEngine.entityThreat>.25||audioEngine.voiceDuckUntil>audioEngine.context?.currentTime,
    voicePlaying:Boolean(audioEngine.narrationState?.playing),
  }));
  if(misdirection.event)audioEngine.playDistantMisdirection(misdirection.event);
}

function updateFootprints() {
  if (coopSessionSuspended || !footprintsDiscovered || tracksFollowed) return;
  const distance = Math.hypot(camera.position.x - tracksEnd.x, camera.position.z - tracksEnd.y);
  if (distance < 3.1) {
    tracksFollowed = true;
    advanceMainQuest("tracks_end");
    statusLabel.textContent = t("STOPA STRATENÁ / LES JE TICHÝ");
  }
}

function updateNearbyInteraction(elapsed,delta=1/60,detail=graphicsSettings.get().vegetationDetail) {
  updateReels(camera.position.x,camera.position.z);
  workshopArt.nearby(camera.position.x,camera.position.z);
  cellarArt.update(camera.position.x,camera.position.z,workshopFlags());
  atticArt.update(camera.position.x,camera.position.z);
  workshopStep(delta);
  introCampArt.update(camera.position.x,camera.position.z,detail);
  // Keep the camp silhouette at a longer range than small evidence details.
  for(let i=0;i<INTRO_STATIONS.length;i++){
    const s=INTRO_STATIONS[i],near=Math.hypot(camera.position.x-s.x,camera.position.z-s.z)<34;
    introStationArt[i].visible=near;
    (i===0?notebook:fieldRecording).visible=near;
  }
  const active = sceneStarted && (touchPlaying || controls.isLocked) && !document.hidden && !journalOpen && !inventoryOpen && !evidenceArchiveOpen && !consumableSystem.isActive();
  interactionSystem.update(camera.position, active);
}

function renderStoryText(element,source){
  const translated=translateStory(localeStore.language,source);
  element.textContent=translated;
  element.setAttribute("lang",localeStore.language==="en"&&source!==translated?"en":"sk");
}
function showJournalPage(kind, { eyebrow, title, paragraphs, signature, status, narrationId=kind }) {
  if (journalOpen) return false;
  journalKind = kind;
  radioChoiceActions.hidden = kind !== "radio-choice";
  radioChoiceActions.querySelector(".radio-choice-hint").hidden=!coopConnected;
  radioChoiceFeedback.textContent = t("");
  radioChoiceAnswerButton.disabled = false;
  radioChoiceSilenceButton.disabled = false;
  if (journalParagraphs[2]) {
    journalParagraphs[2].hidden = !paragraphs[2];
    renderStoryText(journalParagraphs[2],paragraphs[2]??"");
  }
  journalCloseButton.textContent=t(kind==="ending"?"POKRAČOVAŤ V PRIESKUME":"ZAVRIEŤ");
  renderStoryText(journalEyebrow,eyebrow);
  renderStoryText(journalTitle,title);
  renderStoryText(journalParagraphs[0],paragraphs[0]);
  renderStoryText(journalParagraphs[1],paragraphs[1]);
  renderStoryText(journalSignature,signature);
  journalNarrationHost.replaceChildren();
  const voiceControls=narrationControls.create(narrationId);
  journalNarrationHost.hidden=!voiceControls;
  if(voiceControls)journalNarrationHost.append(voiceControls);
  journalOpen = true;
  interactionPrompt.hidden = true;
  releaseAllTouchInputs();
  pressedKeys.clear();
  journalOverlay.hidden = false;
  journalCloseButton.focus();
  statusLabel.textContent = t(status);
  if(kind==="field-recording-01"||kind==="lumen-transmission")void audioEngine.playNarration(kind);
  return true;
}
function maybeShowCampaignEnding() {
  const outcome=pendingCampaignEnding;
  const ending=campaignEnding(outcome,getCampaignUnlockedAreas(),fieldFound());
  if(!ending||journalOpen||inventoryOpen||evidenceArchiveOpen||entityCaught||!pauseMenu.hidden)return false;
  const response=endingRadioResponse(outcome);
  const paragraphs=[...ending.paragraphs];
  if(response)paragraphs[0]+=" "+response.transcript;
  const opened=showJournalPage("ending",{eyebrow:"ZÁVER PRÍPADU / ÚDOLIE SMRČINY",...ending,paragraphs,narrationId:response?.clip??"ending",status:"PRÍPAD HLIADKY / ZÁZNAM UZAVRETÝ"});
  if(opened){
    pendingCampaignEnding=null;awaitingRadioOutcome=false;
    const fresh=endingAudioLatch.take(outcome);
    if(fresh?.clip)void audioEngine.playNarration(fresh.clip);
    else if(fresh?.cue){
      const forward=camera.getWorldDirection(new THREE.Vector3()).setY(0);
      const dx=cabinRadioWorldPosition.x-camera.position.x,dz=cabinRadioWorldPosition.z-camera.position.z;
      const occluded=Math.hypot(dx,dz)>3&&!hasLineOfSightXZ(camera.position.x,camera.position.z,cabinRadioWorldPosition.x,cabinRadioWorldPosition.z,true);
      audioEngine.playStoryCue(fresh.cue,dx,dz,forward.x,forward.z,occluded);
    }
  }
  return opened;
}
function openJournal() {
  if (notebookCollected) return false;
  return showJournalPage("field-notebook", {
    eyebrow: "OSOBNÝ ZÁPISNÍK / ZÁZNAM 04", title: "NIEČO JE V LESE",
    paragraphs: [
      "V tábore sme mali zostať len jednu noc. Už tretiu noc počujem kroky okolo stanu aj chaty. V ubytovni na západnom okraji Podhoria som sa tej noci skryl pod posteľou. Kroky chvíľu krúžili okolo domu a potom stíchli.",
      "Záznamník zostal na stole spojenia, hlavné rádio som nechal v Podhorí. Od tábora sa drž žltých značiek na severozápad. Dnes som našiel stopy v blate. Viedli až k okraju stromov… a potom sa náhle skončili. Žiadne stopy späť. Ak toto niekto nájde: nechoď za hlasom, ktorý ťa volá z lesa.",
    ],
    signature: "— M. / posledný záznam", status: "ČÍTANIE ZÁPISNÍKA / ZÁZNAM 04",
  });
}
function openFieldRecording() {
  if (evidenceArchive.getSnapshot().discoveredEvidence.includes("field-recording-01")) return false;
  return showJournalPage("field-recording-01", {
    eyebrow: "KAZETOVÁ NAHRÁVKA / LESNÝ OKRUH 03",
    title: "NEZASTAVUJ PREHRÁVANIE",
    paragraphs: [
      " [ŠUM PÁSKY] ... Kontrola, počuje ma niekto? Som v tábore pri severnom chodníku. Vysielačka zachytáva kroky, ale v okolí nikto nie je.",
      " [HLAS SA STRÁCA] ... Ak sa ozve moje meno z druhej strany stromov, neodpovedajte. Práve som počul vlastný hlas z miesta, kde stojím.",
    ],
    signature: "— poškodená páska / časový údaj chýba",
    status: "NAHRÁVKA PREHRANÁ / NOVÝ DÔKAZ",
  });
}
function openRadioChoice() {
  if(!pauseMenu.hidden||coopSessionSuspended)return false;
  const areas = getCampaignUnlockedAreas();
  const localSlot = coopController?.getSnapshot().localPlayerSlot ?? "player-1";
  if (!hasCampaignMilestone(areas, "story-cabin-response")
    || !canSubmitRadioChoice(areas, localSlot)) return false;
  const file=investigationProgress(evidenceArchive.getSnapshot().discoveredEvidence);
  const field=fieldDiagnosis(fieldFound());
  const opened = showJournalPage("radio-choice", {
    eyebrow: coopConnected?"RÁDIO / SPOLOČNÉ ROZHODNUTIE":"RÁDIO / POSLEDNÝ PRENOS",
    title: "ODPOVEĎ ALEBO TICHO",
    paragraphs: [
      "Prijímač zachytil krátky signál. Je slabý, ale opakuje sa v pravidelných intervaloch.",
      "Odpoveď môže prezradiť ďalší hlas. Mlčanie znamená, že hliadku už cez tento kanál neoslovíte. "+
      (file.complete?"Štyri nezávislé záznamy už potvrdili poslednú fyzickú stopu Marty."
        :"Nie všetky záznamy sa podarilo spojiť. Môžete rozhodnúť teraz alebo pokračovať v pátraní."),
      field.count?field.detail:null,
    ],
    signature: "— otvorený kanál",
    status: "ČAKÁ SA NA ROZHODNUTIE",
  });
  if (opened) radioChoiceAnswerButton.focus();
  return opened;
}

function submitRadioChoice(choice) {
  if (!["answer", "silence"].includes(choice)) return false;
  const localSlot = coopController?.getSnapshot().localPlayerSlot ?? "player-1";
  const areas = getCampaignUnlockedAreas();
  if (!canSubmitRadioChoice(areas, localSlot)) return false;
  const voteId = getRadioChoiceVoteId(localSlot, choice);
  if (coopConnected && coopWorldState) {
    if (!commitSharedWorldChange("area_unlocked", voteId)) {
      radioChoiceFeedback.textContent = t("VOĽBU SA NEPODARILO ODOSLAŤ. SKÚS ZNOVA.");
      return false;
    }
    awaitingRadioOutcome=true;
    closeJournal();
    if(!maybeShowCampaignEnding()&&journalKind!=="ending")statusLabel.textContent = t("VOĽBA ZAZNAMENANÁ / ČAKÁ SA NA DRUHÉHO HRÁČA");
    return true;
  }
  const current = persistedCoopWorldSnapshot ?? createCampaignWorldDefaults();
  current.unlockedAreas.push(voteId, getRadioChoiceVoteId("player-2", choice));
  const outcome = getRadioChoiceOutcome(current.unlockedAreas);
  const outcomeId = getRadioChoiceOutcomeId(outcome);
  if (!outcomeId) return false;
  if(mayFileInvestigation(evidenceArchive.getSnapshot().discoveredEvidence,current.unlockedAreas))current.unlockedAreas.push(INVESTIGATION_FILED);
  current.unlockedAreas.push(outcomeId, "story-radio-decision");
  persistedCoopWorldSnapshot = current;
  setCabinRadioChoiceVisual(outcome);
  audioEngine.playCue(outcome==="silence"?"switch":"radio-tune");
  refreshCampaignObjective();
  closeJournal();
  pendingCampaignEnding=outcome;endingAudioLatch.offer(outcome);
  maybeShowCampaignEnding();
  return true;
}

function openCabinRecord() {
  if (cabinRecordRead) return false;
  return showJournalPage("cabin-record", {
    eyebrow: "ZÁZNAM Z CHATY / 17. OKTÓBER", title: "NOČNÁ SLUŽBA",
    paragraphs: [
      "Signálna veža sa včera v noci sama rozsvietila. Z vysielačky sa ozýval môj hlas, hoci som vtedy spal.",
      "Kľúč od skladu je v servisnom kufríku pri rádiu. Západka zase vyvádza; plochý nástroj visí na háku oproti. V sklade zostala mapa starej lesnej trasy. Dnes v noci už nikomu neotvorím.",
    ],
    signature: "— správca chaty", status: "ZÁZNAM SPRÁVCU / NOVÁ STOPA",
  });
}

function openCabinRouteMap(){
  if(!canCabinPuzzleAction(cabinState.getSnapshot(),"cabin-route-map",camera.position,village))return false;
  return showJournalPage("cabin-route-map",{eyebrow:"MAPA SPRÁVCU / ZÁPADNÁ TRASA",title:"CESTA K JASKYNI",
    paragraphs:["Zo zadnej police visí vyblednutý poľný plán. Červenou ceruzkou je vyznačený západný most a Jaskyňa tieňov.",
      "Z Podhoria sa vydaj na juhozápad. Prejdi západným mostom a sleduj starú značku ťažby. Pri vstupe do jaskyne je záznam, ktorý som tam nemohol nechať na očiach."],
    signature:"— správca chaty",status:"MAPA LESNEJ TRASY / STARÁ BAŇA"});
}
function closeJournal() {
  if (!journalOpen) return;
  journalOpen = false;
  audioEngine.stopNarration();
  journalOverlay.hidden = true;
  if (journalKind === "radio-choice" || journalKind === "ending" || journalKind?.startsWith("ambient-inspect-") || journalKind === "interior-note" || journalKind === "interior-loft-note") return;
  if(!["field-recording-01","lumen-transmission"].includes(journalKind))audioEngine.playCue("paper",{gain:.38});
  if(journalKind==="cabin-route-map"){performCabinPuzzleAction("cabin-route-map");return;}
  if(INVESTIGATION_IDS.includes(journalKind)){
    const site=investigationPositions.find(entry=>entry.id===journalKind);
    if(!canReadInvestigation(site))return;
    if(coopConnected&&coopWorldState){
      if(!commitSharedWorldChange("pickup_collected",journalKind))statusLabel.textContent=t("STOPU SA NEPODARILO ZDIEĽAŤ. SKÚS ZNOVA.");
    }else recordArchiveEvidence(journalKind);
    return;
  }

  if (journalKind === "field-recording-01") {
    if (coopConnected && coopWorldState) {
      if (!commitSharedWorldChange("pickup_collected", "field-recording-01")) {
        statusLabel.textContent = t("NAHRÁVKU SA NEPODARILO ZDIEĽAŤ. SKÚS ZNOVA.");
      }
    } else {
      scene.remove(fieldRecording);
      recordArchiveEvidence("field-recording-01");
    }
    return;
  }
  if (journalKind === "lumen-transmission") {
    if (coopConnected && coopWorldState) {
      if (!commitSharedWorldChange("pickup_collected", "lumen-transmission")) statusLabel.textContent = t("ZÁZNAM SA NEPODARILO ZDIEĽAŤ. SKÚS ZNOVA.");
    } else {
      unlockCampaignMilestone("story-last-transmission");
      statusLabel.textContent = t("ZÁZNAM PREHRANÝ / SIGNÁL POZNÁ DVOCH OPERÁTOROV");
      recordArchiveEvidence("lumen-transmission");
    }
    return;
  }
  if (journalKind === "bunker-record") {
    if (coopConnected && coopWorldState) {
      if (!commitSharedWorldChange("pickup_collected", "bunker-record")) statusLabel.textContent = t("ZÁZNAM SA NEPODARILO ZDIEĽAŤ. SKÚS ZNOVA.");
    } else {
      bunkerState.markBunkerRecordRead();
      bunker.remove(bunkerRecord);
      statusLabel.textContent = t("ZÁZNAM BUNKRA ULOŽENÝ");
      unlockCampaignMilestone("story-bunker-record");
      recordArchiveEvidence("bunker-record");
    }
    return;
  }
  if (journalKind === "lab-report") {
    if (coopConnected && coopWorldState) {
      if (!commitSharedWorldChange("pickup_collected", "lab-report")) statusLabel.textContent = t("SPRÁVU SA NEPODARILO ZDIEĽAŤ. SKÚS ZNOVA.");
    } else {
      bunkerState.markReportRead();
      bunker.remove(labReport);
      statusLabel.textContent = t("VÝSKUMNÁ SPRÁVA PREČÍTANÁ / NAPÁJANIE ODOMKNUTÉ");
      unlockCampaignMilestone("story-lab-report");
      recordArchiveEvidence("lab-report");
    }
    return;
  }
  if (journalKind === "cave-record") {
    if (coopConnected && coopWorldState) {
      if (!commitSharedWorldChange("pickup_collected", "cave-record")) statusLabel.textContent = t("ZÁZNAM SA NEPODARILO ZDIEĽAŤ. SKÚS ZNOVA.");
    } else {
      caveState.markRecordRead();
      cave.remove(caveRecord);
      statusLabel.textContent = t("ZÁZNAM ULOŽENÝ / BRÁNA ODOMKNUTÁ");
      unlockCampaignMilestone("story-cave-record");
      recordArchiveEvidence("cave-record");
    }
    return;
  }
  if (journalKind === "cabin-record") {
    if (coopConnected && coopWorldState) {
      if (!commitSharedWorldChange("pickup_collected", "cabin-record")) statusLabel.textContent = t("ZÁZNAM SA NEPODARILO ZDIEĽAŤ. SKÚS ZNOVA.");
    } else {
      cabinRecordRead = true;
      cabinState.markRecordRead();
      scene.remove(cabinRecord);
      statusLabel.textContent = t("ZÁZNAM ULOŽENÝ / STOPA VEDIE DO JASKYNE TIEŇOV");
      unlockCampaignMilestone("story-cabin-record");
      recordArchiveEvidence("cabin-record");
    }
    return;
  }
  if (coopConnected && coopWorldState) {
    if (!commitSharedWorldChange("pickup_collected", "field-notebook")) statusLabel.textContent = t("ZÁPISNÍK SA NEPODARILO ZDIEĽAŤ. SKÚS ZNOVA.");
  } else {
    notebookCollected = true;
    scene.remove(notebook);
    footprintsDiscovered = true;
    footprintsGroup.visible = true;
    questManager.setStage("main", "follow_tracks");
    statusLabel.textContent = t("NOVÁ STOPA / ODTLAČKY V BLATE");
    recordArchiveEvidence("field-notebook");
  }
}

// Touch activation is resolved on release below. Keep keyboard, mouse and
// assistive clicks, suppress synthesized clicks after touch drags.
let suppressTouchClickUntil=0;
interactionButton.addEventListener("click", e=>{
  if(e.detail&&performance.now()<suppressTouchClickUntil)return;
  interactionSystem.interact();
});
journalCloseButton.addEventListener("click", closeJournal);
radioChoiceAnswerButton.addEventListener("click", () => submitRadioChoice("answer"));
radioChoiceSilenceButton.addEventListener("click", () => submitRadioChoice("silence"));

const batteryPickups = [];
const fixedSupplies=supplyLayout(sites);
const supplyColliders=[];
const supplyCrates=[];
function prepareSupply(group,kind,x,z,placement){
  group.scale.setScalar(SUPPLY_SCALE[kind]);
  group.position.set(x,supplyHeight(kind,x,z,floorAt,placement),z);
  group.rotation.y=kind==='battery'?.18:-.08;
  group.userData.baseY=group.position.y;
  group.userData.placement=placement??null;
  if(placement?.support==='chest')group.userData.supportCollider=supplyCoverCollider;
  if(placement?.support==='crate'){
    const crate=createSupplyCrate(placement,floorAt(x,z));scene.add(crate);supplyCrates.push(crate);
    const c=supplyCollider(placement,PLAYER_RADIUS);colliders.push(c);supplyColliders.push(c);
    lowCoverBoxes.push({minX:x-placement.width/2,maxX:x+placement.width/2,minZ:z-placement.depth/2,maxZ:z+placement.depth/2,top:floorAt(x,z)+placement.top});
    group.userData.supportCollider=c;
  }
}
function supplyReachable(group,fromX,fromZ){
  const {x,z}=group.position;
  if(Math.hypot(x-fromX,z-fromZ)>2.65)return false;
  if(onDeck(tower,x,z)!==onDeck(tower,fromX,fromZ))return false;
  return clearSight(colliders,PLAYER_RADIUS,fromX,fromZ,x,z,c=>c!==group.userData.supportCollider);
}

function pickupAccessible(group) {
  const {x,z} = group.position;
  if (onDeck(tower,x,z) !== onDeck(tower,camera.position.x,camera.position.z)) return false;
  if (Math.abs(x-village.x)<2.48 && z<village.z-.12 && z>village.z-2.28) {
    if(!(Math.abs(camera.position.x-village.x)<2.48 && camera.position.z<village.z-.12
      && camera.position.z>village.z-2.28))return false;
  }
  return supplyReachable(group,camera.position.x,camera.position.z);
}

function createBatteryPickup(x, z, index, { countsForQuest = true, placement = null } = {}) {
  const pickup = new THREE.Group();
  prepareSupply(pickup,"battery",x,z,placement);
  addBatteryPack(pickup);
  scene.add(pickup);
  const pickupState = { group: pickup, x, z, collected: false, countsForQuest };
  batteryPickups.push(pickupState);
  interactionSystem.register({
    id: `battery-${index}`,
    priority: 1,
    radius: 2.65,
    getPosition: () => pickup.position,
    isVisible: () => !pickupState.collected && pickupAccessible(pickup) && !pendingWorldTargets.has(`battery-${index}`),
    getPrompt: () => {
      const canCarry = inventory.canAddItem("flashlight-battery", 1);
      return {
        description: "NÁHRADNÁ BATÉRIA",
        actionLabel: canCarry ? "ZOBRAŤ BATÉRIU" : "BATOH PLNÝ",
        disabled: !canCarry || pendingWorldTargets.size > 0 || Boolean(coopSupport?.locked()),
        ariaLabel: canCarry ? "Vložiť náhradnú batériu do batoha" : "Batoh je plný",
      };
    },
    action: () => {
      if (pickupState.collected) return false;
      if (coopConnected && coopWorldState) return requestSharedPickup(`battery-${index}`, "flashlight-battery");
      const result = inventory.addItem("flashlight-battery", 1);
      if (result.added !== 1) return false;
      pickupState.collected = true;
      scene.remove(pickup);
      if (pickupState.countsForQuest) questManager.addProgress("side", 1);
      statusLabel.textContent = t("BATÉRIA ULOŽENÁ V BATOHU");
      return true;
    },
  });
}

fixedSupplies.batteries.forEach((p,index)=>createBatteryPickup(p.x,p.z,index,{countsForQuest:p.countsForQuest,placement:p}));

const firstAidPickups = [];

function createFirstAidPickup(x, z, index, placement=null) {
  const pickup = new THREE.Group();
  prepareSupply(pickup,"medkit",x,z,placement);
  addMedicalPack(pickup);
  scene.add(pickup);
  const pickupState = { group: pickup, x, z, collected: false };
  firstAidPickups.push(pickupState);
  interactionSystem.register({
    id: `first-aid-${index}`,
    priority: 2,
    radius: 2.5,
    getPosition: () => pickup.position,
    isVisible: () => !pickupState.collected && pickupAccessible(pickup) && !pendingWorldTargets.has(`first-aid-${index}`),
    getPrompt: () => {
      const canCarry = inventory.canAddItem("first-aid-kit", 1);
      return {
        description: "LEKÁRNIČKA",
        actionLabel: canCarry ? "ZOBRAŤ LEKÁRNIČKU" : "BATOH PLNÝ",
        disabled: !canCarry || pendingWorldTargets.size > 0 || Boolean(coopSupport?.locked()),
        ariaLabel: canCarry ? "Vložiť lekárničku do batoha" : "Batoh je plný",
      };
    },
    action: () => {
      if (pickupState.collected) return false;
      if (coopConnected && coopWorldState) return requestSharedPickup(`first-aid-${index}`, "first-aid-kit");
      const result = inventory.addItem("first-aid-kit", 1);
      if (result.added !== 1) return false;
      pickupState.collected = true;
      scene.remove(pickup);
      statusLabel.textContent = t("LEKÁRNIČKA ULOŽENÁ V BATOHU");
      return true;
    },
  });
}

fixedSupplies.medkits.forEach((p,index)=>createFirstAidPickup(p.x,p.z,index,p));

const fixedBatteries=batteryPickups.length;
function createWorldSaveSnapshot() {
  return {
    worldId: "forest-prototype",
    layoutVersion: 2,
    profile:{...runProfile},
    quests: questManager.getSnapshot(),
    story: {
      notebookCollected,
      footprintsDiscovered,
      tracksFollowed,
      entitySeen,
      entityGone,
      stalkStarted,
      stalkFinished,
      stalkDelay,
      stalkSpawned,
      entitySwayTime,
      entityAwareness,
      entityMoveSide,
      entitySideClock,
      entityFeintUsed,
      entityReappearDelay,
      entityHiddenForReposition,
      entityAI: entityAI.getSnapshot(),
      encounterPacing: encounterPacing.snapshot(),
      territoryCircuit:territoryCircuit.snapshot(),
      stones:getStoneState(),
      stoneOwnerSlot:isStoneGuest()?"player-2":"player-1",
      entityPosition: entityGroup.position.toArray(),
      entityRotationY: entityGroup.rotation.y,
      entityVisible: entityGroup.visible,
      coopWorldSnapshot: coopWorldState?.getSnapshot() ?? persistedCoopWorldSnapshot,
      cabin: cabinState.getSnapshot(),
      cave: caveState.getSnapshot(),
      bunker: bunkerState.getSnapshot(),
      evidenceArchive: evidenceArchive.getSnapshot(),
    },
    pickups: batteryPickups.map((pickup) => ({
      x: pickup.group.position.x,
      z: pickup.group.position.z,
      collected: pickup.collected,
      countsForQuest: pickup.countsForQuest,
    })),
    medkits: firstAidPickups.map((pickup) => ({
      x: pickup.group.position.x,
      z: pickup.group.position.z,
      collected: pickup.collected,
    })),
  };
}

function createPlayerSaveSnapshot() {
  return {
    playerId: "local-player",
    characterId: "prototype-player",
    transform: {
      position: camera.position.toArray(),
      quaternion: camera.quaternion.toArray(),
    },
    flashlight: {
      charge: flashlightCharge,
      enabled: flashlightOn,
    },
    health: healthSystem.getSnapshot(),
    suspense: storySuspense.snapshot(),
    misdirection:forestMisdirection.getSnapshot(),
    exploration: explorationJournal.snapshot(),
    stamina: staminaSystem.getSnapshot(),
    inventory: inventory.getSnapshot(),
  };
}

function isFiniteVector(values, length) {
  return Array.isArray(values) && values.length === length && values.every(Number.isFinite);
}

function validateCheckpoint(snapshot) {
  if (!snapshot?.world || !snapshot?.player) return false;
  const world = snapshot.world;
  const player = snapshot.player;
  const story = world.story;
  if (world.worldId !== "forest-prototype" || !story || !world.quests) return false;
  if(world.profile!==undefined&&!validRunProfile(world.profile))return false;
  if(story.coopWorldSnapshot?.profile!==undefined&&!sameRunProfile(resolveRunProfile(world.profile),story.coopWorldSnapshot.profile))return false;
  if (!["notebookCollected", "footprintsDiscovered", "tracksFollowed", "entitySeen", "entityGone", "stalkStarted", "stalkFinished", "stalkSpawned", "entityFeintUsed", "entityHiddenForReposition", "entityVisible"].every((key) => typeof story[key] === "boolean")) return false;
  if (!["stalkDelay", "entitySwayTime", "entityAwareness", "entityMoveSide", "entitySideClock", "entityReappearDelay", "entityRotationY"].every((key) => Number.isFinite(story[key]))) return false;
  if (story.entityAI !== undefined && !entityAI.validateSnapshot(story.entityAI)) return false;
  if (!encounterPacing.validate(story.encounterPacing)||!territoryCircuit.validate(story.territoryCircuit)) return false;
  if(story.stones!==undefined&&!validStoneSnapshot(story.stones))return false;
  if(story.stoneOwnerSlot!==undefined&&!["player-1","player-2"].includes(story.stoneOwnerSlot))return false;
  if(story.cabin!==undefined&&!validCabinSnapshot(story.cabin))return false;
  if (story.cave !== undefined && (!story.cave || typeof story.cave.gateOpen !== "boolean"
    || typeof story.cave.recordRead !== "boolean" || typeof story.cave.crystalFound !== "boolean"
    || (story.cave.gateOpen && !story.cave.recordRead))) return false;
  if (story.bunker !== undefined && !bunkerState.validateSnapshot(story.bunker)) return false;
  if (story.evidenceArchive !== undefined && !evidenceArchive.validateSnapshot(story.evidenceArchive)) return false;
  if (story.coopWorldSnapshot !== undefined && story.coopWorldSnapshot !== null
    && !validSharedWorldSnapshot(story.coopWorldSnapshot)) return false;
  if (!isFiniteVector(story.entityPosition, 3) || !Array.isArray(world.pickups) || world.pickups.length < 3 || world.pickups.length > MAX_BATTERY_PICKUPS) return false;
  if (!world.pickups.every((pickup) => pickup && Number.isFinite(pickup.x) && Number.isFinite(pickup.z)
    && typeof pickup.collected === "boolean" && typeof pickup.countsForQuest === "boolean")) return false;
  if (world.medkits !== undefined && (!Array.isArray(world.medkits) || world.medkits.length > 30
    || !world.medkits.every((pickup) => pickup && Number.isFinite(pickup.x) && Number.isFinite(pickup.z)
      && typeof pickup.collected === "boolean"))) return false;
  if (player.playerId !== "local-player" || player.characterId !== "prototype-player"
    || !isFiniteVector(player.transform?.position, 3) || !isFiniteVector(player.transform?.quaternion, 4)
    || !Number.isFinite(player.flashlight?.charge) || player.flashlight.charge < 0 || player.flashlight.charge > FLASHLIGHT_MAX_CHARGE
    || typeof player.flashlight.enabled !== "boolean" || !player.inventory) return false;
  if (player.health && (player.health.max !== 100 || !Number.isFinite(player.health.current)
    || player.health.current <= 0 || player.health.current > player.health.max)) return false;
  if (!storySuspense.validate(player.suspense)||!forestMisdirection.validate(player.misdirection)) return false;
  if (player.stamina && (player.stamina.max !== GAME_CONFIG.MAX_STAMINA || !Number.isFinite(player.stamina.current)
    || player.stamina.current < 0 || player.stamina.current > player.stamina.max)) return false;
  return true;
}

function applyCheckpoint(snapshot) {
  snapshot=normalizeOversizedBatteryCheckpoint(snapshot,fixedBatteries);
  if (!validateCheckpoint(snapshot)) return false;
  pendingCampaignEnding=null;awaitingRadioOutcome=false;endingAudioLatch.reset();entityPassageTrail=null;activeHiding=null;lockerDoor.rotation.y=0;
  for(const button of [crouchButton,jumpButton,sprintButton,flashlightButton])button.disabled=false;
  isRestoringCheckpoint = true;
  const previousInventory = inventory.getSnapshot();
  const previousQuests = questManager.getSnapshot();
  if (!inventory.restore(snapshot.player.inventory)) {
    isRestoringCheckpoint = false;
    return false;
  }
  if (!questManager.restore(snapshot.world.quests)) {
    inventory.restore(previousInventory);
    questManager.restore(previousQuests);
    isRestoringCheckpoint = false;
    return false;
  }
  if (!healthSystem.restore(snapshot.player.health ?? { current: 100, max: 100 })) {
    inventory.restore(previousInventory);
    questManager.restore(previousQuests);
    healthSystem.restore({ current: 100, max: 100 });
    isRestoringCheckpoint = false;
    return false;
  }
  if (!staminaSystem.restore(snapshot.player.stamina ?? { current: GAME_CONFIG.MAX_STAMINA, max: GAME_CONFIG.MAX_STAMINA })) {
    inventory.restore(previousInventory);
    questManager.restore(previousQuests);
    healthSystem.restore(snapshot.player.health ?? { current: 100, max: 100 });
    isRestoringCheckpoint = false;
    return false;
  }

  applyRunProfile(snapshot.world.profile);
  forestMisdirection.restore(snapshot.player.misdirection);
  storySuspense.restore(snapshot.player.suspense);
  explorationJournal.restore(snapshot.player.exploration);
  previousStoryVisual=null;storyPreview=null;
  const story = snapshot.world.story;
  if (story.evidenceArchive) {
    if (!evidenceArchive.restore(story.evidenceArchive)) {
      isRestoringCheckpoint = false;
      return false;
    }
  } else {
    evidenceArchive.reset();
    const legacyPickups = new Set(story.coopWorldSnapshot?.collectedPickups ?? []);
    const legacyEvidence = [
      ["field-notebook", story.notebookCollected || legacyPickups.has("field-notebook")],
      ["cabin-record", story.cabin?.recordRead || legacyPickups.has("cabin-record")],
      ["cabin-route-map", story.cabin?.routeRead || legacyPickups.has("cabin-route-map")],
      ["cave-record", story.cave?.recordRead || legacyPickups.has("cave-record")],
      ["bunker-record", story.bunker?.bunkerRecordRead || legacyPickups.has("bunker-record")],
      ["lab-report", story.bunker?.reportRead || legacyPickups.has("lab-report")],
      ["lumen-transmission", legacyPickups.has("lumen-transmission")],
    ];
    for (const [evidenceId, discovered] of legacyEvidence) {
      if (discovered) recordArchiveEvidence(evidenceId);
    }
  }
  isRestoringCheckpoint = false;
  tryClaimEvidenceReward();
  refreshInvestigationArt();refreshFieldStationArt();
  if (evidenceArchive.getSnapshot().discoveredEvidence.includes("field-recording-01")) scene.remove(fieldRecording);
  else scene.add(fieldRecording);
  cabinState.restore(story.cabin ?? {
    entryDoorOpen: false, storeroomDoorOpen: false, recordRead: false, storeroomKeyFound: false,
  });
  cabinRecordRead = cabinState.getSnapshot().recordRead;
  setCabinDoorVisual("entry", cabinState.getSnapshot().entryDoorOpen);
  setCabinDoorVisual("storeroom", cabinState.getSnapshot().storeroomDoorOpen);
  if (cabinRecordRead) scene.remove(cabinRecord); else scene.add(cabinRecord);
  updateCabinPuzzleVisual(0,true);
  caveState.restore(story.cave ?? { gateOpen: false, recordRead: false, crystalFound: false });
  setCaveGateVisual(caveState.getSnapshot().gateOpen);
  if (caveState.getSnapshot().recordRead) cave.remove(caveRecord); else cave.add(caveRecord);
  if (caveState.getSnapshot().crystalFound) cave.remove(caveCrystal); else cave.add(caveCrystal);
  bunkerState.restore(story.bunker ?? { keycardFound: false, labDoorOpen: false, bunkerRecordRead: false, reportRead: false, powerRestored: false });
  const restoredBunker = bunkerState.getSnapshot();
  setBunkerLabDoorVisual(restoredBunker.labDoorOpen);
  setBunkerPowerVisual(restoredBunker.powerRestored);
  if (restoredBunker.keycardFound) bunker.remove(bunkerKeycard); else bunker.add(bunkerKeycard);
  if (restoredBunker.bunkerRecordRead) bunker.remove(bunkerRecord); else bunker.add(bunkerRecord);
  if (restoredBunker.reportRead) bunker.remove(labReport); else bunker.add(labReport);
  persistedCoopWorldSnapshot = story.coopWorldSnapshot
    ? JSON.parse(JSON.stringify(story.coopWorldSnapshot)) : null;
  if (!persistedCoopWorldSnapshot) {
    persistedCoopWorldSnapshot = createCampaignWorldDefaults(story.entityAI?.state ?? "dormant");
  }
  applyWorkshopFlags(persistedCoopWorldSnapshot.doors,true);
  setBunkerPowerVisual(restoredBunker.powerRestored);updateLumenArt(0,true);
  const legacyStoryMilestones = [
    [cabinState.getSnapshot().recordRead, "story-cabin-record"],
    [caveState.getSnapshot().recordRead, "story-cave-record"],
    [bunkerState.getSnapshot().bunkerRecordRead, "story-bunker-record"],
    [bunkerState.getSnapshot().labDoorOpen, "story-lab-access"],
    [bunkerState.getSnapshot().reportRead, "story-lab-report"],
    [bunkerState.getSnapshot().powerRestored, "story-power-restored"],
  ];
  for (const [complete, milestoneId] of legacyStoryMilestones) {
    if (complete && !persistedCoopWorldSnapshot.unlockedAreas.includes(milestoneId)) persistedCoopWorldSnapshot.unlockedAreas.push(milestoneId);
  }
  setSignalMastResponseVisual(hasCampaignMilestone(persistedCoopWorldSnapshot.unlockedAreas, "story-mast-return"));
  setCabinRadioResponseVisual(hasCampaignMilestone(persistedCoopWorldSnapshot.unlockedAreas, "story-cabin-response"));
  refreshCampaignObjective();
  setCabinRadioChoiceVisual(getRadioChoiceOutcome(persistedCoopWorldSnapshot.unlockedAreas));
  setCoopGateOpen(persistedCoopWorldSnapshot?.doors?.[COOP_PUZZLE_CONFIG.puzzleId] === true);
  if (persistedCoopWorldSnapshot?.unlockedAreas?.includes("deep-woods")
    && !hasCampaignMilestone(persistedCoopWorldSnapshot.unlockedAreas, "story-mast-return")) mastBeaconLight.intensity = 3.4;
  notebookCollected = story.notebookCollected;
  if (notebookCollected) {
    scene.remove(notebook);
  } else {
    scene.add(notebook);
  }
  footprintsDiscovered = story.footprintsDiscovered;
  tracksFollowed = story.tracksFollowed;
  footprintsGroup.visible = footprintsDiscovered;
  entitySeen = story.entitySeen;
  entityGone = story.entityGone;
  stalkStarted = story.stalkStarted;
  stalkFinished = story.stalkFinished;
  stalkDelay = story.stalkDelay;
  stalkSpawned = story.stalkSpawned;
  entitySwayTime = story.entitySwayTime;
  entityAwareness = story.entityAwareness;
  entityMoveSide = story.entityMoveSide;
  entitySideClock = story.entitySideClock;
  entityFeintUsed = story.entityFeintUsed;
  entityReappearDelay = story.entityReappearDelay;
  entityHiddenForReposition = false;
  encounterPacing.restore(story.encounterPacing);entityBlockedSeconds=retreatBlockedSeconds=0;
  roamWaypoint=null;roamRetry=0;
  if(!story.encounterPacing&&story.entitySeen)encounterPacing.release(18);
  entityPath = [];
  entityPathIndex = 0;
  entityPathTargetX = Number.NaN;
  entityPathTargetZ = Number.NaN;
  entityPathRetry = 0;
  entityPathBlocked = false;
  entityPerception.reset();resetPredatorBehavior();
  entityDirector.reset();
  entityAttackSequence.cancel();
  entityAttackCue.visible = false;
  entityEyeMaterial.color.setHex(0x9bafa0);
  entityEyeMaterial.opacity = 0.72;
  playerNoiseClock = 0;
  const restoredAI = story.entityAI ?? {
    state: story.stalkStarted ? "chasing" : story.entitySeen ? "listening" : story.tracksFollowed ? "roaming" : "dormant",
    stateTime: 0,
    lostTargetTime: 0,
  };
  if (!entityAI.restore(safeEntityCheckpointState(restoredAI))) return false;
  if(restoredAI.state==="attacking")encounterPacing.release(8);
  entityCaught = false;
  entityAttackTimer = 0;
  entityGroup.position.fromArray(story.entityPosition);
  territoryCircuit.restore(story.territoryCircuit,entityGroup.position);
  entityGroup.rotation.y = story.entityRotationY;
  entityGroup.visible = story.entityVisible;

  // Preserve new fixed pickup slots and append batteries dropped in the legacy forest.
  const oldForest = snapshot.world.layoutVersion !== 2 && (snapshot.world.medkits?.length ?? 0)<=3;
  const batteries = oldForest && snapshot.world.pickups.length>4
    ? [...snapshot.world.pickups.slice(0,4), ...createWorldSaveSnapshot().pickups.slice(4,fixedBatteries), ...snapshot.world.pickups.slice(4)]
    : snapshot.world.pickups;
  for (let index = 0; index < batteries.length; index += 1) {
    const savedPickup = {...restoreSupplySlot(batteries[index],fixedSupplies.batteries[index])};
    // Legacy players could drop a battery where a new crate now stands.
    if(index>=fixedBatteries&&!savedPickup.collected){
      const c=supplyColliders.find(c=>savedPickup.x>c.minX&&savedPickup.x<c.maxX&&savedPickup.z>c.minZ&&savedPickup.z<c.maxZ);
      if(c){const spot=supplyApproaches(c,savedPickup.x,savedPickup.z).sort((a,b)=>Math.hypot(a[0]-savedPickup.x,a[1]-savedPickup.z)-Math.hypot(b[0]-savedPickup.x,b[1]-savedPickup.z)).find(([x,z])=>!isBlocked(x,z));
        if(spot)[savedPickup.x,savedPickup.z]=spot;}
    }
    let pickup = batteryPickups[index];
    if (!pickup) {
      createBatteryPickup(savedPickup.x, savedPickup.z, index, { countsForQuest: savedPickup.countsForQuest });
      pickup = batteryPickups[index];
    }
    pickup.x = savedPickup.x;
    pickup.z = savedPickup.z;
    pickup.countsForQuest = savedPickup.countsForQuest;
    pickup.collected = savedPickup.collected;
    pickup.group.userData.baseY = supplyHeight("battery",savedPickup.x,savedPickup.z,floorAt,fixedSupplies.batteries[index]);
    pickup.group.position.set(savedPickup.x, pickup.group.userData.baseY, savedPickup.z);
    pickup.group.visible = !savedPickup.collected;
    if (savedPickup.collected) scene.remove(pickup.group);
    else scene.add(pickup.group);
  }

  for(let index=batteries.length;index<batteryPickups.length;index++){
    const pickup=batteryPickups[index],fixed=fixedSupplies.batteries[index];
    pickup.collected=!fixed;pickup.group.visible=Boolean(fixed);
    if(fixed)scene.add(pickup.group);else scene.remove(pickup.group);
  }
  persistedCoopWorldSnapshot=rebuildBatteryPickupIds(persistedCoopWorldSnapshot,batteryPickups);
  for (let index = 0; index < (snapshot.world.medkits ?? []).length; index += 1) {
    const savedPickup = restoreSupplySlot(snapshot.world.medkits[index],fixedSupplies.medkits[index]);
    let pickup = firstAidPickups[index];
    if (!pickup) {
      createFirstAidPickup(savedPickup.x, savedPickup.z, index);
      pickup = firstAidPickups[index];
    }
    pickup.x = savedPickup.x;
    pickup.z = savedPickup.z;
    pickup.collected = savedPickup.collected;
    pickup.group.userData.baseY = supplyHeight("medkit",savedPickup.x,savedPickup.z,floorAt,fixedSupplies.medkits[index]);
    pickup.group.position.set(savedPickup.x, pickup.group.userData.baseY, savedPickup.z);
    pickup.group.visible = !savedPickup.collected;
    if (savedPickup.collected) scene.remove(pickup.group);
    else scene.add(pickup.group);
  }

  for(let index=(snapshot.world.medkits??[]).length;index<firstAidPickups.length;index++){
    const pickup=firstAidPickups[index],fixed=fixedSupplies.medkits[index];
    pickup.collected=!fixed;pickup.group.visible=Boolean(fixed);
    if(fixed)scene.add(pickup.group);else scene.remove(pickup.group);
  }
  camera.position.fromArray(snapshot.player.transform.position);
  setCrouching(false);stanceEyeHeight=PLAYER_EYE_HEIGHT;
  if (onDeck(tower,camera.position.x,camera.position.z) && camera.position.y<10)
    camera.position.set(tower.x,PLAYER_EYE_HEIGHT,tower.z+4.1);
  if (snapshot.world.layoutVersion !== 2) {
    for(const pos of [camera.position,entityGroup.position]){
      if(pos.x<=-14 && pos.x>=-78 && Math.abs(pos.z+34.2)<4.4) pos.z+=UNDERGROUND_Z;
      else if(Math.abs(pos.x)<3 && Math.abs(pos.z+37)<3) pos.add(houseOffset);
      if(isBlocked(pos.x,pos.z)) pos.set(0,pos===camera.position?PLAYER_EYE_HEIGHT:0,11);
    }
  }
  if(inCabinFrontRoom() && isBlocked(camera.position.x,camera.position.z)){
    camera.position.set(village.x,PLAYER_EYE_HEIGHT,village.z+1);
  }
  // The chest was added after layout v2 saves existed. If an old checkpoint
  // occupies its newly-solid footprint, restore on a clear adjacent side.
  if(camera.position.x>supplyCoverCollider.minX&&camera.position.x<supplyCoverCollider.maxX
    &&camera.position.z>supplyCoverCollider.minZ&&camera.position.z<supplyCoverCollider.maxZ){
    const choices=[[supplyCoverX,supplyCoverZ-1.0],[supplyCoverX,supplyCoverZ+1.0],
      [supplyCoverX-1.3,supplyCoverZ],[supplyCoverX+1.3,supplyCoverZ]];
    const spot=choices.find(([x,z])=>!isBlocked(x,z));
    if(spot)camera.position.set(spot[0],floorAt(spot[0],spot[1])+PLAYER_EYE_HEIGHT,spot[1]);
  }
  // Legacy saves may occupy the newly movable workshop cart. Resolve only
  // occupants of the changed footprint to the original centre aisle.
  for(const pos of [camera.position,entityGroup.position]){
    if(!workshopColliders.some(c=>pos.x>c.minX&&pos.x<c.maxX&&pos.z>c.minZ&&pos.z<c.maxZ))continue;
    const offsets=[[0,.7],[0,-.7],[0,1.3],[0,-2.1],[-.4,0],[.4,0]];
    const spot=offsets.map(([x,z])=>[workshopOrigin.x+x,workshopOrigin.z+z]).find(([x,z])=>!isBlocked(x,z));
    if(spot)pos.set(spot[0],floorAt(...spot)+(pos===camera.position?PLAYER_EYE_HEIGHT:0),spot[1]);
  }
  // Layout v2 checkpoints may predate the solid mining-log stand. Keep
  // both saved actors underground and resolve only the new footprint.
  for(const pos of [camera.position,entityGroup.position]){
    const c=caveRecordStandCollider;
    if(pos.x>c.minX&&pos.x<c.maxX&&pos.z>c.minZ&&pos.z<c.maxZ){
      const x=-17.2,z=UNDERGROUND_Z-33.4;
      if(!isBlocked(x,z))pos.set(x,floorAt(x,z)+(pos===camera.position?PLAYER_EYE_HEIGHT:0),z);
    }
  }
  // Legacy saves may have been taken directly on the old ground props.
  // Move only occupants of the newly solid station footprints to a clear side.
  for(const pos of [camera.position,entityGroup.position])for(let i=0;i<INTRO_STATIONS.length;i++){
    const s=INTRO_STATIONS[i],c=introStationColliders[i];
    if(pos.x>c.minX&&pos.x<c.maxX&&pos.z>c.minZ&&pos.z<c.maxZ){
      const choices=[[s.x,s.z+1.15],[s.x,s.z-1.15],[s.x-1.4,s.z],[s.x+1.4,s.z]];
      const spot=choices.find(([x,z])=>!isBlocked(x,z));
      if(spot)pos.set(spot[0],floorAt(...spot)+(pos===camera.position?PLAYER_EYE_HEIGHT:0),spot[1]);
    }
  }
  for(const pos of [camera.position,entityGroup.position])for(const c of introCampColliders){
    if(pos.x>c.minX&&pos.x<c.maxX&&pos.z>c.minZ&&pos.z<c.maxZ){
      const spot=campRecoveryCandidates(c,pos.x,pos.z).find(([x,z])=>!isBlocked(x,z));
      if(spot)pos.set(spot[0],floorAt(...spot)+(pos===camera.position?PLAYER_EYE_HEIGHT:0),spot[1]);
    }
  }
  for(const pos of [camera.position,entityGroup.position])for(const c of supplyColliders){
    if(pos.x>c.minX&&pos.x<c.maxX&&pos.z>c.minZ&&pos.z<c.maxZ){
      const spot=supplyApproaches(c,pos.x,pos.z).sort((a,b)=>Math.hypot(a[0]-pos.x,a[1]-pos.z)-Math.hypot(b[0]-pos.x,b[1]-pos.z)).find(([x,z])=>!isBlocked(x,z));
      if(spot)pos.set(spot[0],floorAt(...spot)+(pos===camera.position?PLAYER_EYE_HEIGHT:0),spot[1]);
    }
  }
  // New furniture may overlap a position from an earlier version. Recover
  // locally inside the same timber room, never through a locked story door.
  for(const pos of [camera.position,entityGroup.position]){
    if(!inTimberBuilding(pos.x,pos.z)||!isBlocked(pos.x,pos.z))continue;
    let spot=null;
    for(let r=.25;r<=2.75&&!spot;r+=.25)for(let i=0;i<24;i++){
      const x=pos.x+Math.cos(i*Math.PI/12)*r,z=pos.z+Math.sin(i*Math.PI/12)*r;
      if(inTimberBuilding(x,z)&&!isBlocked(x,z)&&((pos.z>400)===(z>400))){spot=[x,z];break;}
    }
    if(spot)pos.set(spot[0],floorAt(...spot)+(pos===camera.position?PLAYER_EYE_HEIGHT:0),spot[1]);
  }
  // Old saves may stand where the newly installed locker now exists.
  for(const pos of [camera.position,entityGroup.position]){
    if(Math.hypot(pos.x-lockerSpot.x,pos.z-lockerSpot.z)<1.2&&isBlocked(pos.x,pos.z)&&!isBlocked(lockerSpot.entry.x,lockerSpot.entry.z))
      pos.set(lockerSpot.entry.x,floorAt(lockerSpot.entry.x,lockerSpot.entry.z)+(pos===camera.position?PLAYER_EYE_HEIGHT:0),lockerSpot.entry.z);
  }
  for(const pos of [camera.position,entityGroup.position]){
    if(pos.z<=400||!lumenNewColliders.some(c=>pos.x>c.minX&&pos.x<c.maxX&&pos.z>c.minZ&&pos.z<c.maxZ))continue;
    let spot=null;
    for(let r=.25;r<=2.25&&!spot;r+=.25)for(let i=0;i<32;i++){
      const x=pos.x+Math.cos(i*Math.PI/16)*r,z=pos.z+Math.sin(i*Math.PI/16)*r;
      if(!isBlocked(x,z)&&x<-64.4){spot=[x,z];break;}
    }
    if(spot)pos.set(spot[0],floorAt(...spot)+(pos===camera.position?PLAYER_EYE_HEIGHT:0),spot[1]);
  }
  camera.quaternion.fromArray(snapshot.player.transform.quaternion);
  flashlightCharge = snapshot.player.flashlight.charge;
  setFlashlightEnabled(snapshot.player.flashlight.enabled);
  updateBatteryHud();
  inventoryFeedback.textContent = t("");
  const storedStones=story.stones??{revision:0,remaining:[3,3]};
  // A guest's personal checkpoint becomes the local player when continued
  // solo. Preserve their spent stones, rather than inheriting the host count.
  const ownerAdjusted=story.stoneOwnerSlot==="player-2"&&!isStoneGuest()
    ?{revision:storedStones.revision,remaining:[storedStones.remaining[1],storedStones.remaining[0]]}:storedStones;
  confirmedThrows.clear();stoneAuthority.restore(ownerAdjusted);clearStoneFlights();
  localStoneCooldown=0;pendingStoneRequest=null;refreshStoneButton();
  updateCabinPuzzleVisual(0,true);refreshCampaignObjective();
  return true;
}

let checkpointWriting=false,autosaveClock=0,lastAutosaveKey=null;
function checkpointKey(){
  return JSON.stringify([questManager.getSnapshot().main.stageId,[...getCampaignUnlockedAreas()].sort(),[...evidenceArchive.getSnapshot().discoveredEvidence].sort(),getLumenCircuit(),explorationJournal.snapshot()]);
}
function canSaveSafely(){
  return !(stalkStarted&&!stalkFinished&&entityGroup.visible&&Math.hypot(camera.position.x-entityGroup.position.x,camera.position.z-entityGroup.position.z)<
    (["chasing","attacking"].includes(entityAI.getSnapshot().state)?24:10));
}
async function saveCheckpoint({automatic=false}={}) {
  if(coopSessionSuspended||new URLSearchParams(location.search).get("debug")==="entity"||checkpointWriting)return false;
  if(!sceneStarted||(!automatic&&pauseMenu.hidden)||inventoryOpen||journalOpen||entityCaught)return false;
  if(coopSupport?.locked()){pauseCheckpointStatus.textContent=t("ČAKÁM NA POTVRDENIE PREVODU ZÁSOB.");return false;}
  if(activeHiding){if(!automatic)pauseCheckpointStatus.textContent=t("NA ULOŽENIE NAJPRV OPUSTI ÚKRYT.");return false;}
  if(automatic&&(coopConnected||!isGrounded||isBlocked(camera.position.x,camera.position.z)||!pauseMenu.hidden))return false;
  if(isStoneGuest()&&(!guestStoneState||pendingStoneRequest)){
    pauseCheckpointStatus.textContent=t("ČAKÁM NA POTVRDENIE STAVU KAMEŇOV OD HOSTITEĽA.");return false;
  }
  if(!canSaveSafely()){
    if(!automatic)pauseCheckpointStatus.textContent=t("V BLÍZKOSTI ENTITY SA CHECKPOINT NEDÁ ULOŽIŤ.");
    return false;
  }
  checkpointWriting=true;saveCheckpointButton.disabled=true;
  const key=checkpointKey();
  if(!automatic)pauseCheckpointStatus.textContent=t("UKLADÁM CHECKPOINT…");
  try{
    const snapshot={world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()};
    if(!validateCheckpoint(snapshot))throw Error("Neplatný stav hry. Predchádzajúci checkpoint zostal zachovaný.");
    const result=await saveSystem.save(snapshot);
    lastAutosaveKey=key;
    pauseCheckpointStatus.textContent=t(`${automatic?"AUTOMATICKÝ ":""}CHECKPOINT ULOŽENÝ · ${new Date(result.savedAt).toLocaleTimeString()}`);
    checkpointStatus.textContent=t("CHECKPOINT JE PRIPRAVENÝ NA OBNOVENIE.");
    continueButton.hidden=false;
    return true;
  }catch(error){
    pauseCheckpointStatus.textContent=t(error?.message||"CHECKPOINT SA NEPODARILO ULOŽIŤ.");return false;
  }finally{checkpointWriting=false;saveCheckpointButton.disabled=coopSessionSuspended;}
}
function updateAutosave(delta){
  if(!sceneStarted||coopConnected||document.hidden||entityCaught||(!touchPlaying&&!controls.isLocked))return;
  autosaveClock+=delta;if(autosaveClock<2)return;autosaveClock=0;
  if(evidenceArchive.getSnapshot().discoveredEvidence.length===0||checkpointKey()===lastAutosaveKey)return;
  void saveCheckpoint({automatic:true});
}

const EVIDENCE_ARCHIVE_ENTRIES = Object.freeze([
  { id: "field-notebook", title: "Poľný zápisník", location: "TÁBOR 04", summary: "Osobné poznámky na pracovnom stole opustenej lesnej hliadky." },
  { id: "field-recording-01", title: "Kazeta: Lesný okruh 03", location: "TÁBOR 04 / SPOJENIE", summary: "Nahrávka z pracovného stola zachytáva kroky a hlas, ktorý nemal byť na druhej strane lesa." },
  { id: "cabin-record", title: "Nočná služba", location: "OPUSTENÁ CHATA", summary: "Záznam správcu o signálnej veži a zvláštnom hlase z vysielačky." },
  { id: "cabin-route-map", title: "Mapa správcu", location: "SKLAD V PODHORÍ", summary: "Západný most vedie k starej ťažobnej trase a Jaskyni tieňov." },
  { id: "cave-record", title: "Zelený prach", location: "ZATOPENÉ KATAKOMBY", summary: "Ťažobný denník opisuje minerálne žily a ich vplyv na baterku." },
  { id: "bunker-record", title: "Evakuácia sektora", location: "BUNKER", summary: "Interné oznámenie o evakuácii a opakujúcom sa rádiovom signáli." },
  { id: "lab-report", title: "Výskumná správa", location: "LABORATÓRIUM", summary: "Technický dokument z výskumného komplexu." },
  { id: "lumen-transmission", title: "LUMEN / posledný prenos", location: "LABORATÓRIUM", summary: "Zachovaný prenos z terminálu LUMEN." },
  ...INVESTIGATION_ARCHIVE_ENTRIES,...FIELD_ARCHIVE_ENTRIES,...FIELD_PAIRED_ARCHIVE_ENTRIES,
]);

const explorationMap=attachExplorationMap({
  root:document.querySelector("#exploration-map"),journal:explorationJournal,
  getState:()=>({position:camera.position,evidence:evidenceArchive.getSnapshot().discoveredEvidence,areas:getCampaignUnlockedAreas(),language:localeStore.language})
});
function renderEvidenceArchive() {
  if(document.querySelector("#exploration-map").open)explorationMap.render();
  const snapshot = evidenceArchive.getSnapshot();
  const objective=snapshot.objectives["field-archivist"];
  const post=[...postEndingArchive(getCampaignUnlockedAreas(),snapshot.discoveredEvidence),...fieldEvidenceArchive(snapshot.discoveredEvidence)];
  const entries=visibleArchiveEntries(EVIDENCE_ARCHIVE_ENTRIES,snapshot.discoveredEvidence,post);
  const en=localeStore.language==="en";
  evidenceArchiveProgress.hidden=entries.length===0;
  evidenceArchiveProgress.textContent=entries.length?(en?"Recovered records · ":"Zachované záznamy · ")+entries.length:"";
  evidenceArchiveObjective.hidden=!showDeferredArchiveReward(objective);
  evidenceArchiveObjective.textContent=evidenceArchiveObjective.hidden?"":t("NÁHRADNÁ BATÉRIA / UVOĽNI MIESTO V BATOHU");
  evidenceArchiveList.replaceChildren();
  if(!entries.length){
    const empty=document.createElement("p");empty.className="evidence-archive-empty";empty.textContent=t("Zatiaľ bez záznamov.");
    evidenceArchiveList.append(empty);
  }
  for(const entry of entries){
    const item=document.createElement("article");
    item.className="evidence-archive-entry";
    item.dataset.evidenceId=entry.id;
    const heading=document.createElement("strong"),location=document.createElement("span"),summary=document.createElement("p");
    renderStoryText(heading,entry.title);renderStoryText(location,entry.location);renderStoryText(summary,entry.summary);
    item.append(location,heading,summary);
    const controls=narrationControls.create(entry.id,{previewOnly:true});
    if(controls)item.append(controls);
    evidenceArchiveList.append(item);
  }
}

function openEvidenceArchive() {
  if (!sceneStarted || pauseMenu.hidden || entityCaught || journalOpen || inventoryOpen || evidenceArchiveOpen) return;
  evidenceArchiveOpen = true;
  pauseMenu.hidden = true;
  evidenceArchiveOverlay.hidden = false;
  renderEvidenceArchive();
  evidenceArchiveCloseButton.focus();
  const archiveNotice=coopConnected?"CO-OP / SVET POKRAČUJE, ZOSTAŇ V BEZPEČÍ":"OSOBNÝ ARCHÍV / ZACHOVANÉ DÔKAZY";
  evidenceArchiveOverlay.querySelector(".journal-page__eyebrow").textContent=t(archiveNotice);
  statusLabel.textContent=t(coopConnected?archiveNotice:"ARCHÍV DÔKAZOV / HRA POZASTAVENÁ");
}

function closeEvidenceArchive() {
  if (!evidenceArchiveOpen) return;
  evidenceArchiveOpen = false;
  audioEngine.stopNarration();
  evidenceArchiveOverlay.hidden = true;
  pauseMenu.hidden = false;
  evidenceArchiveButton.focus();
  statusLabel.textContent = t("PAUZA / LES ČAKÁ");
}

const inventoryShareButton=document.createElement("button");
inventoryShareButton.id="inventory-share-button";
inventoryShareButton.type="button";
inventoryShareButton.className="settings-button";
inventoryShareButton.textContent=t("DAŤ SPOLUHRÁČOVI 1");
inventoryShareButton.hidden=true;
inventoryShareButton.disabled=true;
inventoryDropButton.parentElement.append(inventoryShareButton);

function renderInventory() {
  const snapshot = inventory.getSnapshot();
  inventoryCapacityLabel.textContent = t(`OBSADENÉ SLOTY ${snapshot.usedSlots}/${snapshot.capacity}`);
  if (selectedInventorySlot >= snapshot.capacity) selectedInventorySlot = 0;
  inventorySlotsElement.replaceChildren();

  snapshot.slots.forEach((slot, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "inventory-slot";
    button.disabled = !slot;
    button.classList.toggle("is-selected", index === selectedInventorySlot && Boolean(slot));
    if (slot) {
      const definition = inventory.getItemDefinition(slot.itemId);
      button.dataset.item = slot.itemId;
      button.textContent = `${t(definition?.shortLabel ?? definition?.name ?? slot.itemId)} ×${slot.quantity}`;
      button.setAttribute("aria-label", `${t(definition?.name ?? slot.itemId)}, ${t("počet kusov")} ${slot.quantity}`);
      button.setAttribute("aria-pressed", String(index === selectedInventorySlot));
      button.addEventListener("click", () => {
        selectedInventorySlot = index;
        renderInventory();
      });
    } else {
      button.textContent = t("PRÁZDNY SLOT");
      button.setAttribute("aria-label", `${t("Prázdny slot")} ${index + 1}`);
    }
    inventorySlotsElement.append(button);
  });

  const selected = snapshot.slots[selectedInventorySlot];
  const definition = selected ? inventory.getItemDefinition(selected.itemId) : null;
  inventorySelectedDescription.textContent = selected
    ? `${t(definition?.name ?? selected.itemId)} · ${t(definition?.description ?? "")} · ${selected.quantity} ${t("ks")}`
    : t("Vyber predmet v batohu.");
  const canUseBattery = Boolean(selected && selected.itemId === "flashlight-battery" && flashlightCharge < FLASHLIGHT_MAX_CHARGE);
  const canUseMedkit = Boolean(selected && selected.itemId === "first-aid-kit"
    && healthSystem.getSnapshot().current < healthSystem.getSnapshot().max && !consumableSystem.isActive());
  const sharingLocked=Boolean(coopSupport?.locked());
  inventoryUseButton.disabled = sharingLocked || !(canUseBattery || canUseMedkit);
  // Dropping a local object was not synchronized before. In online play use
  // the transactional handoff instead, preventing divergent pickup IDs.
  inventoryDropButton.hidden=coopConnected;
  inventoryDropButton.disabled = sharingLocked || coopConnected || !selected || !definition?.droppable;
  inventoryShareButton.hidden=!coopConnected||!coopSupport;
  inventoryShareButton.disabled=!selected || !SUPPLY_ITEMS.includes(selected.itemId) || sharingLocked || !canSupportTransfer();
  inventoryShareButton.textContent=t(sharingLocked?"POTVRDZUJEM PREVOD…":"DAŤ SPOLUHRÁČOVI 1");
  inventoryOverlay.querySelector(".inventory-hint").textContent=t(coopConnected
    ?(coopSupport?"CO-OP / SVET POKRAČUJE, ZOSTAŇ V BEZPEČÍ":"CO-OP / NA ZDIEĽANIE ZÁSOB OBNOVTE HRU NA OBOCH TELEFÓNOCH")
    :"HRA JE POČAS SPRÁVY BATOHA POZASTAVENÁ");
  inventoryUseButton.textContent = t(selected?.itemId === "first-aid-kit"
    ? (healthSystem.getSnapshot().current >= 100 ? "ZDRAVIE JE PLNÉ" : "OŠETRIŤ SA")
    : flashlightCharge >= FLASHLIGHT_MAX_CHARGE ? "BATERKA JE PLNÁ" : "POUŽIŤ");
  if (!inventoryUiReady) inventoryFeedback.textContent = t("");
}

function openInventory() {
  if (coopSessionSuspended || !sceneStarted || pauseMenu.hidden || entityCaught || journalOpen || inventoryOpen) return;
  settingsPanel.hidden = true;
  settingsButton.setAttribute("aria-expanded", "false");
  inventoryOpen = true;audioEngine.queueCue("bag-open");
  pauseMenu.hidden = true;
  inventoryOverlay.hidden = false;
  inventoryFeedback.textContent = t("");
  renderInventory();
  inventoryCloseButton.focus();
  statusLabel.textContent = t(coopConnected?"INVENTÁR / SPOLOČNÝ SVET POKRAČUJE":"INVENTÁR / HRA POZASTAVENÁ");
}

function closeInventory() {
  if (!inventoryOpen) return;
  inventoryOpen = false;audioEngine.queueCue("bag-close");
  inventoryOverlay.hidden = true;
  pauseMenu.hidden = false;
  inventoryButton.focus();
  statusLabel.textContent = t("PAUZA / LES ČAKÁ");
}

function resumeGameplayFromInventory() {
  if(coopSessionSuspended||orientationOverlay?.hidden===false)return;
  inventoryOpen = false;
  inventoryOverlay.hidden = true;
  pauseMenu.hidden = true;
  audioEngine.setPaused(false);
  if(gamepadMode&&!gamepadInput.connected)gamepadMode=false;
  if (freeControlMode()) activateFreeControls();
  else controls.lock();
}

function useSelectedInventoryItem() {
  if(coopSupport?.locked())return;
  const selected = inventory.getSnapshot().slots[selectedInventorySlot];
  if (!selected) return;
  if (selected.itemId === "flashlight-battery" && flashlightCharge < FLASHLIGHT_MAX_CHARGE) {
    const definition = inventory.getItemDefinition(selected.itemId);
    const restored = Math.min(FLASHLIGHT_MAX_CHARGE - flashlightCharge, definition?.restoreAmount ?? FLASHLIGHT_BATTERY_RESTORE);
    if (restored <= 0 || inventory.removeFromSlot(selectedInventorySlot, 1) !== 1) return;
    const actualRestored = addFlashlightCharge(restored);audioEngine.queueCue("battery-use");
    inventoryFeedback.textContent = t(`BATÉRIA POUŽITÁ · +${Math.round(actualRestored)} %`);
    statusLabel.textContent = t(`BATERKA DOBITÁ / +${Math.round(actualRestored)} %`);
    renderInventory();
    return;
  }
  if (selected.itemId === "first-aid-kit") {
    if (!consumableSystem.start(selectedInventorySlot)) {
      inventoryFeedback.textContent = t("LEKÁRNIČKU MÔŽEŠ POUŽIŤ LEN PRI ZRANENÍ.");
      return;
    }
    resumeGameplayFromInventory();
    releaseAllTouchInputs();
    pressedKeys.clear();
    statusLabel.textContent = t("OŠETRUJEŠ SA / ZOSTAŇ NA MIESTE");
  }
}

function dropSelectedInventoryItem() {
  if(coopConnected||coopSupport?.locked())return;
  const selected = inventory.getSnapshot().slots[selectedInventorySlot];
  if (!selected) return;
  if (selected.itemId === "flashlight-battery") {
    const direction = camera.getWorldDirection(new THREE.Vector3());
    const dropX = camera.position.x + direction.x * 1.1;
    const dropZ = camera.position.z + direction.z * 1.1;
    if (onDeck(tower,dropX,dropZ)!==onDeck(tower,camera.position.x,camera.position.z)
        || (!onDeck(tower,dropX,dropZ)&&isBlocked(dropX,dropZ))) {
      inventoryFeedback.textContent=t("NA TOMTO MIESTE SA BATÉRIA NEDÁ ODLOŽIŤ");
      return;
    }
    const index=findBatteryDropSlot(batteryPickups,fixedBatteries);
    if(index===null){inventoryFeedback.textContent=t("PRÍLIŠ VEĽA ODLOŽENÝCH BATÉRIÍ / NAJPRV NIEKTORÚ ZDVIHNI.");return;}
    if (inventory.removeFromSlot(selectedInventorySlot, 1) !== 1) return;
    const existing=batteryPickups[index];
    if(existing){
      existing.x=dropX;existing.z=dropZ;existing.countsForQuest=false;existing.collected=false;
      delete existing.group.userData.supportCollider;
      prepareSupply(existing.group,"battery",dropX,dropZ,null);
      existing.group.visible=true;scene.add(existing.group);
    }else createBatteryPickup(dropX,dropZ,index,{countsForQuest:false});
    // A new solo drop may reuse or append a slot referenced by an earlier
    // CO-OP checkpoint. Remove only this stale dynamic ID.
    const shared=persistedCoopWorldSnapshot;
    if(Array.isArray(shared?.collectedPickups)&&shared.collectedPickups.includes(`battery-${index}`))
      persistedCoopWorldSnapshot={...shared,collectedPickups:shared.collectedPickups.filter(id=>id!==`battery-${index}`)};
    audioEngine.queueCue("battery-drop");
    inventoryFeedback.textContent = t("BATÉRIA ODLOŽENÁ NA ZEM");
    statusLabel.textContent = t("PREDMET ODLOŽENÝ");
    renderInventory();
  }
}

inventoryUiReady = true;
renderInventory();
inventoryButton.addEventListener("click", openInventory);
evidenceArchiveButton.addEventListener("click", openEvidenceArchive);
evidenceArchiveCloseButton.addEventListener("click", closeEvidenceArchive);
inventoryCloseButton.addEventListener("click", closeInventory);
inventoryUseButton.addEventListener("click", useSelectedInventoryItem);
inventoryDropButton.addEventListener("click", dropSelectedInventoryItem);
inventoryShareButton.addEventListener("click",()=>{
  const selected=inventory.getSnapshot().slots[selectedInventorySlot];
  if(!selected||!coopSupport?.request(selected.itemId))inventoryFeedback.textContent=t("SPOLUHRÁČ MUSÍ BYŤ NABLÍZKU A PRI VEDOMÍ.");
  else inventoryFeedback.textContent=t("ČAKÁM NA POTVRDENIE OD HOSTITEĽA…");
  renderInventory();
});

function campTorchFactor(){
  const {x,z}=INTRO_CAMP.shelter;
  if(Math.hypot(camera.position.x-x,camera.position.z-z)>11)return 1;
  camera.updateMatrixWorld();
  flashlight.getWorldPosition(torchOrigin);
  flashlight.target.getWorldPosition(torchDirection).sub(torchOrigin).normalize();
  bunkerTorchRay.set(torchOrigin,torchDirection);
  const hit=bunkerTorchRay.intersectObjects(campTorchSurfaces.filter(obj=>{
    let root=obj;while(root&&root!==scene&&root.visible)root=root.parent;
    return root===scene;
  }),false)[0];
  // A tabletop may be near the edge of the wide torch cone rather than
  // on the central ray. Include the two actual evidence work surfaces.
  let distance=hit?.distance??Infinity;
  for(const station of INTRO_STATIONS){
    const toward=new THREE.Vector3(station.x,floorAt(station.x,station.z)+station.top+.12,station.z).sub(torchOrigin);
    const length=toward.length();
    if(length>0&&toward.multiplyScalar(1/length).dot(torchDirection)>.90)distance=Math.min(distance,length);
  }
  return torchNearFactor(distance);
}
function updateFlashlightBattery(delta, elapsed) {
  // Solo resources use the same local active-time boundary as controls and
  // threat simulation. CO-OP keeps its live-world reading semantics; pause,
  // suspension, portrait and death never consume the local flashlight.
  const gameIsActive = coopConnected
    ? sceneStarted&&(touchPlaying||controls.isLocked)&&!document.hidden&&!entityCaught
      &&!coopSessionSuspended&&pauseMenu.hidden&&orientationOverlay?.hidden!==false
    : gameplayFrameActive();
  if (gameIsActive && flashlightOn) {
    const inSporePocket = camera.position.x > -26.6 && camera.position.x < -21.8
      && camera.position.z > UNDERGROUND_Z-36.2 && camera.position.z < UNDERGROUND_Z-32.2;
    const beforeCharge=flashlightCharge;
    flashlightCharge=drainCharge(flashlightCharge,delta,{active:gameIsActive,on:flashlightOn,inPocket:inSporePocket,rate:FLASHLIGHT_DRAIN_PER_SECOND*runTuning.batteryDrain});
    if((beforeCharge>FLASHLIGHT_LOW_THRESHOLD&&flashlightCharge<=FLASHLIGHT_LOW_THRESHOLD)||(beforeCharge>FLASHLIGHT_CRITICAL_THRESHOLD&&flashlightCharge<=FLASHLIGHT_CRITICAL_THRESHOLD)||(beforeCharge>0&&flashlightCharge===0))audioEngine.playCue("battery-low");
    if (flashlightCharge === 0) {
      batteryUiClock=.2;
      setFlashlightEnabled(false);
      if(beforeCharge>0&&camera.position.z>400&&!inCellar(camera.position.x,camera.position.z)&&!inAttic(camera.position.x,camera.position.z))
        statusLabel.textContent=t("BATÉRIA VYBITÁ / NÚDZOVÉ ZNAČKY VEDÚ K VÝCHODU");
    }
  }

  batteryUiClock += delta;
  if (batteryUiClock >= 0.2) {
    batteryUiClock = 0;
    updateBatteryHud();
  }

  if (flashlightOn) {
    const optic=batteryOptics(flashlightCharge,elapsed,controlSettings.reducedFlashes);
    const presentation=controlPresentation({lowBattery:0,elapsed,reducedFlashes:true});
    flashlight.color.copy(torchBaseColor).lerp(torchWeakColor,optic.warm);
    flashlightFill.color.copy(fillBaseColor).lerp(torchWeakColor,optic.warm);
    flashlight.intensity=presentation.beam*optic.brightness*(softSpotlight ? .92 : bunkerTorchFactor()*campTorchFactor());
    flashlightFill.intensity=presentation.fill*.72*optic.brightness;
  }
}

function toggleFlashlight() {
  if(activeHiding||flashlightCharge<=0)return;
  setFlashlightEnabled(!flashlightOn);audioEngine.playCue("switch");
}

if (isTouchDevice) {
  // On Android, handle the flashlight on pointerdown so a second finger
  // (movement/look) cannot cancel the synthetic click.
  flashlightButton.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (event.pointerType === "touch") {
      try { flashlightButton.setPointerCapture(event.pointerId); } catch {}
    }
    toggleFlashlight();
  });
} else {
  flashlightButton.addEventListener("click", toggleFlashlight);
}
updateBatteryHud();

function onKeyDown(event) {
  if(rendererRecovery&&!rendererRecovery.canAdvance()){if(event.code==="Tab")trapMenuFocus(event,errorMessage);return;}
  if(!menuDialog.hidden){
    if(event.code==="Escape"){event.preventDefault();closeTitleDialog();}
    else if(event.code==="Tab")trapMenuFocus(event,menuDialog);
    return;
  }
  if(!coopOverlay.hidden&&event.code==="Tab"){trapMenuFocus(event,coopOverlay);return;}
  if (coopSessionSuspended) return;
  if (!coopOverlay.hidden && event.code === "Escape") {
    event.preventDefault();
    closeCoopLobby();
    return;
  }
  if(!sceneStarted||orientationOverlay?.hidden===false)return;
  if(event.target instanceof HTMLElement&&event.target.matches("input,textarea,select,summary,[contenteditable=true]"))return;
  if (inventoryOpen) {
    if (event.code === "Escape" || event.code === "Backspace") {
      event.preventDefault();
      closeInventory();
    }
    return;
  }
  if (journalOpen) {
    if (event.code === "Enter" || event.code === "Space") {
      event.preventDefault();
      closeJournal();
    }
    return;
  }
  if (event.code === "KeyI" && !event.repeat && !pauseMenu.hidden) {
    openInventory();
    return;
  }
  if(event.code==="Escape"&&!event.repeat&&touchPlaying){event.preventDefault();pauseGame();return;}
  if(!pauseMenu.hidden||evidenceArchiveOpen)return;
  if(coopRadioPanel&&!coopRadioPanel.hidden&&/^Digit[1-6]$/.test(event.code)){
    event.preventDefault();sendCoopRadio(Object.keys(RADIO_CODES)[Number(event.code.at(-1))-1]);return;
  }
  if(event.code==="KeyR"&&!event.repeat&&coopConnected&&coopSupport){event.preventDefault();toggleCoopRadio();return;}
  if (event.code === "KeyC" && !event.repeat) {toggleCrouch();return;}
  if(event.code==="KeyG"&&!event.repeat){handleLocalStoneThrow();return;}
  if (event.code === "KeyF" && !event.repeat) {
    toggleFlashlight();
  }
  if (event.code === "KeyE" && !event.repeat) {
    interactionSystem.interact();
  }
  if (["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.code)) {
    event.preventDefault();
  }
  pressedKeys.add(event.code);
}

function onKeyUp(event) {
  pressedKeys.delete(event.code);
}

window.addEventListener("keydown", onKeyDown);
window.addEventListener("keyup", onKeyUp);
window.addEventListener("blur", () => pressedKeys.clear());

controls.addEventListener("lock", () => {
  intro.classList.add("is-hidden");
  pauseMenu.hidden = true;
  document.body.classList.add("is-playing");
  statusLabel.textContent = t("V LESE / PRESKÚMAVANIE");
});

// A resumed checkpoint can complete after the original click's activation
// expires. Keep a recoverable pause screen if desktop pointer lock is denied.
document.addEventListener("pointerlockerror",()=>{
  if(sceneStarted&&!freeControlMode()&&!controls.isLocked&&!entityCaught){
    pauseMenu.hidden=false;resumeButton.focus();void audioEngine.setPaused(true);
    statusLabel.textContent=t("KLIKNUTÍM POKRAČUJ V HRE");
  }
});

controls.addEventListener("unlock", () => {
  consumableSystem.cancel("paused");
  audioEngine.setPaused(true);
  document.body.classList.remove("is-playing");
  pressedKeys.clear();

  if (sceneStarted && !entityCaught) {
    pauseMenu.hidden = false;
    statusLabel.textContent = t("PAUZA / LES ČAKÁ");
  }
});

function sendLocalPlayerSnapshot(){
  if(!sceneStarted||!coopConnected||!coopController||document.hidden)return false;
  const moving=Math.hypot(localSnapshotVelocity.x,localSnapshotVelocity.z)>.12;
  return coopController.sendRealtime("player_snapshot",{
    tick:localSnapshotTick++,position:camera.position.toArray(),
    rotation:[Math.atan2(Math.sin(camera.rotation.y),Math.cos(camera.rotation.y)),camera.rotation.x],
    velocity:localSnapshotVelocity.toArray(),grounded:isGrounded,moving,
    sprinting:moving&&localSprintIntent()&&staminaSystem.canSprint(),crouching,flashlightOn,
  });
}

async function startGame({ loadSaved = false } = {}) {
  if(sceneStarted||!runtimeReady||predatorAssetGate.state==="loading"||rendererRecovery&&!rendererRecovery.canAdvance()){menuLaunch.failed();return;}
  // The actual gameplay flag stays false until fullscreen and restore finish.
  // The menu camera never touches the player transform or progresses the AI.
  menuSoundRequested=false;
  void audioEngine.start();
  closeTitleDialog(false);
  intro.inert=true;
  const launchLabel=loadSaved?"OBNOVUJEM CHECKPOINT…":"VSTUPUJEM DO LESA…";
  checkpointStatus.textContent=t(launchLabel);
  if (isTouchDevice) {
    if (gameRoot.requestFullscreen && !document.fullscreenElement) {
      try { await gameRoot.requestFullscreen(); }
      catch (error) { console.info("Fullscreen nie je dostupný; pokračujem v režime prehliadača.", error); }
    }
    if (screen.orientation?.lock) {
      try { await screen.orientation.lock("landscape"); }
      catch (error) { console.info("Uzamknutie orientácie nie je podporované; zobrazí sa upozornenie.", error); }
    }
  }
  let restoredFromBackup=false;
  if(!loadSaved&&!coopConnected&&!entityLabMode)applyRunProfile(createRunProfile(soloDifficulty?.value??"survival"));
  if(loadSaved){
    try{
      const saved=await saveSystem.load({validate: candidate=>validateCheckpoint(normalizeOversizedBatteryCheckpoint(candidate,fixedBatteries))});
      if(!saved||!applyCheckpoint(saved))throw new Error("Checkpoint sa nenašiel alebo obsahuje neplatné údaje.");
      restoredFromBackup=saved.recovered;
    }catch(error){
      menuLaunch.failed();void audioEngine.setPaused(true);
      intro.inert=false;intro.classList.remove("is-hidden");
      menuAudioButton.setAttribute("aria-pressed","false");
      menuAudioButton.textContent="◉ ZAPNÚŤ ATMOSFÉRU";
      checkpointStatus.textContent=t(error?.message||"CHECKPOINT SA NEPODARILO OBNOVIŤ.");
      return;
    }
  }
  if(rendererRecovery&&!rendererRecovery.canAdvance()){
    menuLaunch.failed();intro.inert=false;void audioEngine.setPaused(true);
    checkpointStatus.textContent=t("NAČÍTANIE PRERUŠILA OBNOVA GRAFIKY. SKÚS ZNOVA.");
    return;
  }
  sceneStarted=true;
  menuCinematic?.end();
  if(coopConnected)coopLeaveGameButton.hidden=false;
  returnMenuButton.hidden=coopConnected||coopSessionSuspended;
  document.body.classList.remove("menu-active");
  menuTransition.classList.add("is-entering");
  intro.classList.add("is-hidden");
  gamepadMode=!isTouchDevice&&gamepadMode&&gamepadInput.connected;
  if (freeControlMode()) {
    activateFreeControls();
    statusLabel.textContent=t(controlSettings.trainingTips?"OVLÁDANIE / POD CIEĽOM OTVOR DETAILY":isTouchDevice?"V LESE / DOTYKOVÉ OVLÁDANIE":"V LESE / GAMEPAD");
  }else controls.lock();
  if(coopConnected&&coopController?.getSnapshot().role==="host"){
    localSnapshotVelocity.set(0,0,0);sendLocalPlayerSnapshot(); // next normal frames retry if realtime is not open yet
  }
  lastAutosaveKey=loadSaved?checkpointKey():null;autosaveClock=0;
  if(loadSaved)statusLabel.textContent=t(restoredFromBackup?"ZÁLOHA OBNOVENÁ / V LESE":"CHECKPOINT OBNOVENÝ / V LESE");
}

async function ensureCoopController(signal) {
  // A new invitation or join always resolves fresh ICE configuration. A
  // cancelled attempt may finish importing but must never create a peer.
  const [{ Peer }, { createCoopController }, { resolveCoopIceConfiguration }] = await Promise.all([
    import("https://cdn.jsdelivr.net/npm/peerjs@1.5.5/+esm"),
    import("./network/coop-controller.js"),
    import("./network/turn-config.js"),
  ]);
  if (signal.aborted || coopLobbyAbort?.signal !== signal) throw new Error("lobby_cancelled");
  if (typeof Peer !== "function") throw new Error("peer_unavailable");
  const { iceServers, mode, reason } = await resolveCoopIceConfiguration({ signal });
  if (signal.aborted || coopLobbyAbort?.signal !== signal) throw new Error("lobby_cancelled");
  coopIceMode = mode;
  coopIceReason = reason;
  coopController = createCoopController({
    Peer,
    peerOptions: { config: { iceServers } },
    onStatus: renderCoopStatus,
    onMessage: handleCoopMessage,
    onRealtimeMessage: handleRealtimeMessage,
    // PeerJS errors may include details of RTC configuration; only log
    // locally-defined diagnostic codes, never a provider response or URL.
    onError: (event) => {console.warn("CO-OP lobby:", event.code);if(event.reason==="protocol_mismatch")coopStatus.textContent="NEZHODNÁ VERZIA HRY · OBNOVTE STRÁNKU NA OBOCH ZARIADENIACH.";},
  });
  return coopController;
}

function createCampaignWorldDefaults(entityState=entityAI.getSnapshot().state){
  const quests=questManager.getSnapshot();
  return createEmptySharedWorldSnapshot({unlockedAreas:["forest-trail"],mainQuestStage:quests.main.stageId,
    sideQuestProgress:quests.side.progress,entityState,profile:runProfile});
}
function createCurrentCoopWorldSnapshot() {
  const quests = questManager.getSnapshot();
  const collectedPickups = [];
  if (cabinRecordRead) collectedPickups.push("cabin-record");
  if(cabinState.getSnapshot().toolFound)collectedPickups.push("cabin-tool");
  if(cabinState.getSnapshot().routeRead)collectedPickups.push("cabin-route-map");
  const caveSnapshot = caveState.getSnapshot();
  if (caveSnapshot.recordRead) collectedPickups.push("cave-record");
  if (caveSnapshot.crystalFound) collectedPickups.push("cave-crystal");
  const bunkerSnapshot = bunkerState.getSnapshot();
  if (bunkerSnapshot.keycardFound) collectedPickups.push("bunker-keycard");
  if (bunkerSnapshot.bunkerRecordRead) collectedPickups.push("bunker-record");
  if (bunkerSnapshot.reportRead) collectedPickups.push("lab-report");
  if (cabinState.getSnapshot().storeroomKeyFound) collectedPickups.push("cabin-key");
  if (notebookCollected) collectedPickups.push("field-notebook");
  if (hasCampaignMilestone(getCampaignUnlockedAreas(), "story-last-transmission")) collectedPickups.push("lumen-transmission");
  evidenceArchive.getSnapshot().discoveredEvidence.forEach((id) => {
    if (!collectedPickups.includes(id)) collectedPickups.push(id);
  });
  batteryPickups.forEach((pickup, index) => { if (pickup.collected) collectedPickups.push(`battery-${index}`); });
  firstAidPickups.forEach((pickup, index) => { if (pickup.collected) collectedPickups.push(`first-aid-${index}`); });
  return {
    revision: persistedCoopWorldSnapshot?.revision ?? 0,
    profile:{...runProfile},
    collectedPickups,
    doors: { ...(persistedCoopWorldSnapshot?.doors ?? {}),
      "cabin-entry-door": cabinState.getSnapshot().entryDoorOpen,
      "cabin-storeroom-door": cabinState.getSnapshot().storeroomDoorOpen,
      "cabin-case-latch":cabinState.getSnapshot().caseUnlatched,
      "cabin-case-lid":cabinState.getSnapshot().caseOpen,
      "cave-stone-gate": caveState.getSnapshot().gateOpen,
      "bunker-lab-door": bunkerState.getSnapshot().labDoorOpen,
      "bunker-power": bunkerState.getSnapshot().powerRestored,
    },
    unlockedAreas: persistedCoopWorldSnapshot?.unlockedAreas?.length
      ? [...persistedCoopWorldSnapshot.unlockedAreas] : ["forest-trail"],
    mainQuestStage: quests.main.stageId,
    sideQuestProgress: quests.side.progress,
    entityState: entityAI.getSnapshot().state,
  };
}

function restoreSharedQuestState(snapshot) {
  const current = questManager.getSnapshot();
  const stage = QUEST_DEFINITIONS.main.stages.find((entry) => entry.id === snapshot.mainQuestStage);
  if (!stage) return false;
  return questManager.restore({
    main: { ...current.main, stageId: stage.id, status: stage.status ?? "active" },
    side: { ...current.side, progress: snapshot.sideQuestProgress },
  });
}

function applySharedWorldEvent(event) {
  const actorSlot=coopController?.getSnapshot().localPlayerSlot;
  if(actorSlot&&event.actorSlot&&event.actorSlot!==actorSlot&&
    ["pickup_collected","door_state_changed"].includes(event.kind))remoteInteractionRemaining=.76;
  if (coopWorldState) persistedCoopWorldSnapshot = coopWorldState.getSnapshot();
  pendingWorldTargets.delete(event.targetId);
  const localSlot = coopController?.getSnapshot().localPlayerSlot;
  if(event.kind==="door_state_changed"&&isInteriorFlag(event.targetId)){applyWorkshopEvent(event.targetId,event.value,event.actorSlot===localSlot);return;}
  const sound=sharedCue(event,localSlot);
  if(sound)playWorldCue(sound.cue,sound.positionId?interactionSystem.positionOf(sound.positionId):coopGate.position);
  if(sound&&coopController?.getSnapshot().role==="host"&&["door","metal-gate","stone-gate"].includes(sound.cue)){
    const pos=sound.positionId?interactionSystem.positionOf(sound.positionId):coopGate.position;
    if(pos)entityPerception.emitNoise({x:pos.x,z:pos.z,loudness:sound.cue==="door"?.62:1.04,kind:sound.cue==="door"?"door":"gate"});
  }

  if(event.kind==="door_state_changed"&&["cabin-case-latch","cabin-case-lid"].includes(event.targetId)&&event.value===true){
    applyCabinPuzzleAction(event.targetId);
  }
  if (event.kind === "door_state_changed" && event.targetId === "cabin-entry-door") {
    cabinState.setDoor("entry", event.value);
    setCabinDoorVisual("entry", event.value);
  }
  if (event.kind === "door_state_changed" && event.targetId === "cabin-storeroom-door") {
    cabinState.setDoor("storeroom", event.value);
    setCabinDoorVisual("storeroom", event.value);
    refreshCampaignObjective();
  }
  if (event.kind === "door_state_changed" && event.targetId === "cave-stone-gate") {
    if(caveState.setGateOpen(event.value))setCaveGateVisual(true);
  }
  if (event.kind === "door_state_changed" && event.targetId === "bunker-lab-door") {
    bunkerState.setLabDoorOpen(event.value);
    setBunkerLabDoorVisual(event.value);
    if (event.actorSlot === localSlot) statusLabel.textContent = t(event.value ? "PRÍSTUP POVOLENÝ / LABORATÓRIUM" : "LABORATÓRIUM UZAMKNUTÉ");
  }
  if(event.kind==="door_state_changed"&&Object.values(LUMEN_FLAGS).includes(event.targetId)){
    updateLumenArt();refreshCampaignObjective();
  }
  if (event.kind === "door_state_changed" && event.targetId === "bunker-power") {
    bunkerState.setPowerRestored(event.value);
    setBunkerPowerVisual(event.value);updateLumenArt();if(event.value)emitLumenStartup();
    if (event.actorSlot === localSlot) statusLabel.textContent = t("NÚDZOVÉ NAPÁJANIE OBNOVENÉ");
  }
  if (event.kind === "door_state_changed" && event.targetId === COOP_PUZZLE_CONFIG.puzzleId) {
    setCoopGateOpen(event.value);
  }
  if (event.kind === "area_unlocked" && event.targetId === "deep-woods") {
    statusLabel.textContent = t("NOVÁ OBLASŤ ODOMKNUTÁ / HLBOKÝ LES");
    if (!hasCampaignMilestone(coopWorldState?.getSnapshot().unlockedAreas ?? [], "story-mast-return")) {
      mastBeaconLight.intensity = 3.4;
    }
  }
  if (event.kind === "area_unlocked" && event.targetId === "story-mast-return") {
    setSignalMastResponseVisual(true);
  }
  if (event.kind === "area_unlocked" && event.targetId === "story-cabin-response") {
    setCabinRadioResponseVisual(true);
  }
  if (event.kind === "area_unlocked" && event.targetId.startsWith("story-radio-outcome-")) {
    const outcome = event.targetId.slice("story-radio-outcome-".length);
    setCabinRadioChoiceVisual(outcome);
    pendingCampaignEnding=outcome;endingAudioLatch.offer(outcome);
    maybeShowCampaignEnding();
    statusLabel.textContent = t(outcome === "answer" ? "ODPOVEĎ VYSIELANÁ"
      : outcome === "silence" ? "VYSIELAČKA ZOSTALA TICHÁ" : "HLASY SA ROZDELILI / SIGNÁL SA ZMENIL");
  }
  if (event.kind==="area_unlocked"&&event.targetId==="story-radio-decision"&&evidenceArchiveOpen)renderEvidenceArchive();
  if (event.kind === "area_unlocked" && event.targetId.startsWith("story-")
    && !isRadioChoiceVoteId(event.targetId) && !event.targetId.startsWith("story-radio-outcome-")) {
    refreshCampaignObjective();
    // The next objective already communicates the new milestone.
  }
  if (event.kind === "entity_state_changed" && coopController?.getSnapshot().role === "guest") {
    const current = entityAI.getSnapshot();
    entityAI.restore({ ...current, state: event.value, stateTime: 0, lostTargetTime: 0 });
  }
  if (event.kind === "pickup_collected") {
    pendingWorldTargets.delete(event.targetId);
    if (EVIDENCE_IDS.includes(event.targetId)) recordArchiveEvidence(event.targetId);
    if(FIELD_EVIDENCE_IDS.includes(event.targetId)||FIELD_PAIRED_IDS.includes(event.targetId)){
      const row=fieldStations.find(r=>r.station.id===event.targetId||r.station.id+"-paired"===event.targetId);
      if(row)playWorldCue("switch",row.position,12);
    }
    if (event.targetId === "field-notebook") {
      if (!notebookCollected) {
        notebookCollected = true;
        footprintsDiscovered = true;
        scene.remove(notebook);
        footprintsGroup.visible = true;
      }
    } else if (["cabin-tool","cabin-key","cabin-route-map"].includes(event.targetId)) {
      applyCabinPuzzleAction(event.targetId);
    } else if (event.targetId === "cabin-record") {
      cabinRecordRead = true;
      cabinState.markRecordRead();
      scene.remove(cabinRecord);
    } else if (event.targetId === "cave-record") {
      caveState.markRecordRead();
      cave.remove(caveRecord);
    } else if (event.targetId === "cave-crystal") {
      caveState.markCrystalFound();
      cave.remove(caveCrystal);
    } else if (event.targetId === "bunker-keycard") {
      bunkerState.markKeycardFound();
      bunker.remove(bunkerKeycard);
    } else if (event.targetId === "bunker-record") {
      bunkerState.markBunkerRecordRead();
      bunker.remove(bunkerRecord);
    } else if (event.targetId === "lab-report") {
      bunkerState.markReportRead();
      bunker.remove(labReport);
    } else if (event.targetId === "field-recording-01") {
      scene.remove(fieldRecording);
    } else {
      const batteryMatch = /^battery-(\d+)$/.exec(event.targetId);
      const medkitMatch = /^first-aid-(\d+)$/.exec(event.targetId);
      const pickup = batteryMatch ? batteryPickups[Number(batteryMatch[1])]
        : medkitMatch ? firstAidPickups[Number(medkitMatch[1])] : null;
      if (pickup && !pickup.collected) {
        pickup.collected = true;
        scene.remove(pickup.group);
        if (event.actorSlot === localSlot) {
          const itemId = batteryMatch ? "flashlight-battery" : "first-aid-kit";
          const added = inventory.addItem(itemId, 1);
          if (added.added !== 1) console.warn("CO-OP world event: inventory capacity changed before pickup confirmation.");
        }
      }
    }
  }
  if (coopWorldState && (event.kind === "quest_stage_changed" || event.kind === "quest_progress_changed")) {
    restoreSharedQuestState(coopWorldState.getSnapshot());
  }
  if (event.kind === "pickup_collected" && event.actorSlot === localSlot && !EVIDENCE_IDS.includes(event.targetId)) {
    statusLabel.textContent = t(event.targetId === "cabin-tool" ? "SERVISNÝ NÁSTROJ ZÍSKANÝ"
      : event.targetId === "cabin-key" ? "KĽÚČ OD SKLADU ZÍSKANÝ"
      : event.targetId === "cave-crystal" ? "MINERÁLNY VZORKA ZÍSKANÁ"
      : event.targetId === "bunker-keycard" ? "PRÍSTUPOVÁ KARTA ZÍSKANÁ"
      : event.targetId.startsWith("battery-") ? "BATÉRIA ULOŽENÁ V BATOHU"
      : "LEKÁRNIČKA ULOŽENÁ V BATOHU");
  }
}

function applySharedWorldSnapshot(snapshot) {
  applyRunProfile(snapshot.profile);
  if(coopController?.getSnapshot().role==="guest"){receivedHostProfile=true;syncPredatorLaunchReadiness();}
  persistedCoopWorldSnapshot = JSON.parse(JSON.stringify(snapshot));
  applyWorkshopFlags(snapshot.doors,true);
  setSignalMastResponseVisual(hasCampaignMilestone(snapshot.unlockedAreas, "story-mast-return"));
  setCabinRadioResponseVisual(hasCampaignMilestone(snapshot.unlockedAreas, "story-cabin-response"));
  const outcome=getRadioChoiceOutcome(snapshot.unlockedAreas);
  setCabinRadioChoiceVisual(outcome);
  // Only a player who submitted a vote this session can be waiting.
  // Wait for both authoritative markers. A snapshot never replays audio.
  if(awaitingRadioOutcome&&outcome&&snapshot.unlockedAreas.includes("story-radio-decision")
    &&snapshot.unlockedAreas.includes(getRadioChoiceOutcomeId(outcome)))pendingCampaignEnding=outcome;
  // Core evidence preserves legacy semantics; optional records are strictly
  // authoritative in this shared case, including on reconnect.
  for (const evidenceId of CORE_EVIDENCE_IDS) {
    if (snapshot.collectedPickups.includes(evidenceId)) recordArchiveEvidence(evidenceId);
  }
  const archive=evidenceArchive.getSnapshot();
  archive.discoveredEvidence=[
    ...archive.discoveredEvidence.filter(id=>!OPTIONAL_EVIDENCE_IDS.includes(id)),
    ...snapshot.collectedPickups.filter(id=>OPTIONAL_EVIDENCE_IDS.includes(id)),
  ];
  evidenceArchive.restore(archive);refreshInvestigationArt();refreshFieldStationArt();
  if(evidenceArchiveOpen)renderEvidenceArchive();
  refreshCampaignObjective();
  pendingWorldTargets.clear();
  cabinRecordRead = snapshot.collectedPickups.includes("cabin-record");
  const caveCurrent = caveState.getSnapshot();
  caveState.restore({
    gateOpen: snapshot.doors["cave-stone-gate"] === true,
    recordRead: snapshot.collectedPickups.includes("cave-record"),
    crystalFound: snapshot.collectedPickups.includes("cave-crystal"),
  });
  setCaveGateVisual(caveState.getSnapshot().gateOpen);
  if (caveState.getSnapshot().recordRead) cave.remove(caveRecord); else if (caveCurrent.recordRead) cave.add(caveRecord);
  if (caveState.getSnapshot().crystalFound) cave.remove(caveCrystal); else cave.add(caveCrystal);
  const currentBunker = bunkerState.getSnapshot();
  bunkerState.restore({
    keycardFound: snapshot.collectedPickups.includes("bunker-keycard"),
    labDoorOpen: snapshot.doors["bunker-lab-door"] === true,
    bunkerRecordRead: snapshot.collectedPickups.includes("bunker-record"),
    reportRead: snapshot.collectedPickups.includes("lab-report"),
    powerRestored: snapshot.doors["bunker-power"] === true,
  });
  const sharedBunker = bunkerState.getSnapshot();
  setBunkerLabDoorVisual(sharedBunker.labDoorOpen);
  setBunkerPowerVisual(sharedBunker.powerRestored);updateLumenArt(0,true);refreshCampaignObjective();
  if (sharedBunker.keycardFound) bunker.remove(bunkerKeycard); else bunker.add(bunkerKeycard);
  if (sharedBunker.bunkerRecordRead) bunker.remove(bunkerRecord); else if (currentBunker.bunkerRecordRead) bunker.add(bunkerRecord);
  if (sharedBunker.reportRead) bunker.remove(labReport); else bunker.add(labReport);
  const currentCabin=cabinState.getSnapshot();
  cabinState.restore(cabinStateFromWorld(snapshot));
  updateCabinPuzzleVisual(0,true);
  refreshCampaignObjective();
  setCabinDoorVisual("entry", cabinState.getSnapshot().entryDoorOpen);
  setCabinDoorVisual("storeroom", cabinState.getSnapshot().storeroomDoorOpen);
  if (cabinRecordRead) scene.remove(cabinRecord);
  else if (currentCabin.recordRead) scene.add(cabinRecord);
  if (snapshot.collectedPickups.includes("field-recording-01")) scene.remove(fieldRecording);
  else if (!evidenceArchive.getSnapshot().discoveredEvidence.includes("field-recording-01")) scene.add(fieldRecording);
  if (snapshot.collectedPickups.includes("field-notebook") && !notebookCollected) {
    notebookCollected = true;
    scene.remove(notebook);
    footprintsDiscovered = true;
    footprintsGroup.visible = true;
  }
  batteryPickups.forEach((pickup, index) => {
    if (!snapshot.collectedPickups.includes(`battery-${index}`) || pickup.collected) return;
    pickup.collected = true;
    scene.remove(pickup.group);
  });
  firstAidPickups.forEach((pickup, index) => {
    if (!snapshot.collectedPickups.includes(`first-aid-${index}`) || pickup.collected) return;
    pickup.collected = true;
    scene.remove(pickup.group);
  });
  restoreSharedQuestState(snapshot);
  setCoopGateOpen(snapshot.doors[COOP_PUZZLE_CONFIG.puzzleId] === true);
  if (snapshot.unlockedAreas.includes("deep-woods")
    && !hasCampaignMilestone(snapshot.unlockedAreas, "story-mast-return")) {
    mastBeaconLight.intensity = 3.4;
  }
  const currentEntity = entityAI.getSnapshot();
  entityAI.restore({ ...currentEntity, state: snapshot.entityState, stateTime: 0, lostTargetTime: 0 });
}

function commitHostWorldCommand(command, actorSlot) {
  // Before the host starts there is no authoritative running world/threat.
  // Reject guest requests; the caller sends the unchanged world snapshot.
  if(actorSlot==="player-2"&&!sceneStarted)return false;
  if(actorSlot==="player-2"&&command?.kind==="pickup_collected"&&["field-notebook","field-recording-01"].includes(command.targetId)){
    const remote=remoteSnapshotBuffer.latest(),index=command.targetId==="field-notebook"?0:1;
    const point=interactionSystem.positionOf(command.targetId),pos=remote?.position;
    // The stand itself supports the evidence; ignore only that collider on the
    // line of sight, not walls or other physical obstacles. Keep small snapshot tolerance.
    if(!remote?.grounded||remotePlayerHealth<=0||!point||!pos||Math.hypot(pos[0]-point.x,pos[2]-point.z)>(index===0?2.85:2.5)
      ||!hasLineOfSightXZ(pos[0],pos[2],point.x,point.z,true,introStationColliders[index]))return false;
  }
  if(command?.kind==="door_state_changed"&&command.value===false&&closingDoorOccupied(command.targetId))return false;
  const supplyMatch=command?.kind==="pickup_collected"?/^(battery|first-aid)-(\d+)$/.exec(command.targetId):null;
  if(supplyMatch){
    const type=supplyMatch[1],index=Number(supplyMatch[2]);
    const pickup=(type==="battery"?batteryPickups:firstAidPickups)[index];
    const remote=actorSlot==="player-2"?remoteSnapshotBuffer.latest():null;
    const pos=actorSlot==="player-2"?(remote?.grounded?{x:remote.position[0],z:remote.position[2]}:null):camera.position;
    if(!pickup||pickup.collected||!pos||Math.hypot(pos.x-pickup.x,pos.z-pickup.z)>(type==="battery"?2.65:2.5))return false;
    if(actorSlot==="player-2"?remotePlayerHealth<=0:healthSystem.getSnapshot().current<=0||coopSupport?.locked()||!inventory.canAddItem(type==="battery"?"flashlight-battery":"first-aid-kit"))return false;
    if(Math.abs(pickup.x-village.x)<2.48&&pickup.z<village.z-.12&&pickup.z>village.z-2.28&&
      !(Math.abs(pos.x-village.x)<2.48&&pos.z<village.z-.12&&pos.z>village.z-2.28))return false;
    if(!supplyReachable(pickup.group,pos.x,pos.z))return false;
  }
  if(command?.targetId===COOP_RELAY_CONFIG.puzzleId&&
    (command.kind!=="door_state_changed"||command.value!==true||actorSlot!=="player-1"||!coopRelaySystem?.snapshot().solved))return false;
  if(command?.targetId===COOP_PUZZLE_CONFIG.puzzleId&&
    (command.kind!=="door_state_changed"||command.value!==true||actorSlot!=="player-1"||!coopPuzzleSystem?.snapshot().solved))return false;
  if(isInteriorFlag(command?.targetId)){
    const remote=actorSlot==="player-2"?remoteSnapshotBuffer.latest():null;
    const at=actorSlot==="player-2"?remote?{x:remote.position[0],z:remote.position[2]}:null:camera.position;
    if(cellarItems[command.targetId]&&actorSlot==="player-1"&&!canTakeCellarSupply(command.targetId))return false;
    if(!canInteriorCommand(workshopLayout,workshopFlags(),command,at,actorSlot==="player-2"?remotePlayerHealth>0:healthSystem.getSnapshot().current>0,workshopOccupants()))return false;
  }
  if(command&&Object.prototype.hasOwnProperty.call(CABIN_PUZZLE_TARGETS,command.targetId)){
    const mechanism=command.targetId==="cabin-case-latch"||command.targetId==="cabin-case-lid";
    const remote=actorSlot==="player-2"?remoteSnapshotBuffer.latest():null;
    const pos=actorSlot==="player-2"?(remote?{x:remote.position[0],z:remote.position[2]}:null):camera.position;
    if(command.kind!==(mechanism?"door_state_changed":"pickup_collected")||(mechanism&&command.value!==true)
      ||(actorSlot==="player-2"?remotePlayerHealth<=0:healthSystem.getSnapshot().current<=0)
      ||!canCabinPuzzleAction(cabinState.getSnapshot(),command.targetId,pos,village))return false;
  }
  if(command&&(Object.values(LUMEN_FLAGS).includes(command.targetId)||command.targetId==="bunker-power")){
    const id=Object.keys(LUMEN_ACTIONS).find(id=>LUMEN_ACTIONS[id].flag===command.targetId&&LUMEN_ACTIONS[id].value===command.value);
    const remote=actorSlot==="player-2"?remoteSnapshotBuffer.latest():null;
    const pos=actorSlot==="player-2"?(remote?{x:remote.position[0],z:remote.position[2]}:null):camera.position;
    if(command.kind!=="door_state_changed"||!id||(actorSlot==="player-2"?remotePlayerHealth<=0:healthSystem.getSnapshot().current<=0)
      ||!canUseLumenAction(id,pos))return false;
  }
  const sharedPickups = coopWorldState?.getSnapshot().collectedPickups ?? [];
  const sharedDoors = coopWorldState?.getSnapshot().doors ?? {};
  // Correct physical control and current authoritative range on either player;
  // no arbitrary field completion by remote ID replay or from within the hut.
  if(command&&FIELD_PAIRED_IDS.includes(command.targetId)){
    const row=fieldStations.find(r=>r.station.id+"-paired"===command.targetId),{actor,partner}=fieldPairPlayers(actorSlot);
    if(!canCommitFieldPair(row,command,actor?.position,partner,sharedPickups,Boolean(actor?.alive&&actor.grounded),clearFieldReach))return false;
  }else if(command&&FIELD_EVIDENCE_IDS.some(id=>command.targetId?.startsWith(id+"-")))return false;
  if(command&&FIELD_EVIDENCE_IDS.includes(command.targetId)){
    const remote=actorSlot==="player-2"?remoteSnapshotBuffer.latest():null;
    const pos=actorSlot==="player-2"?(remote?{x:remote.position[0],y:remote.position[1],z:remote.position[2]}:null):camera.position;
    const alive=actorSlot==="player-2"?remotePlayerHealth>0&&remote?.grounded:healthSystem.getSnapshot().current>0&&isGrounded;
    if(!canCommitFieldEvidence(fieldStations.find(row=>row.station.id===command.targetId),command,pos,sharedPickups,alive,clearFieldReach))return false;
  }
  if(command&&INVESTIGATION_IDS.includes(command.targetId)){
    const remote=actorSlot==="player-2"?remoteSnapshotBuffer.latest():null;
    const pos=actorSlot==="player-2"?(remote?{x:remote.position[0],y:remote.position[1],z:remote.position[2]}:null):camera.position;
    if(command.kind!=="pickup_collected"||(actorSlot==="player-2"?remotePlayerHealth<=0:healthSystem.getSnapshot().current<=0)
      ||!canReadInvestigation(investigationPositions.find(site=>site.id===command.targetId),pos,sharedPickups,coopWorldState?.getSnapshot().unlockedAreas??[]))return false;
  }
  if(command?.targetId===INVESTIGATION_FILED&&(command.kind!=="area_unlocked"||
    !mayFileInvestigation(sharedPickups,coopWorldState?.getSnapshot().unlockedAreas??[])))return false;
  if(command?.kind==="area_unlocked"&&command.targetId==="deep-woods"&&!sharedDoors[COOP_PUZZLE_CONFIG.puzzleId])return false;
  if (command?.kind === "area_unlocked" && command.targetId === "story-cabin-record"
    && !sharedPickups.includes("cabin-record")) return false;
  if (command?.kind === "area_unlocked" && command.targetId === "story-cave-record"
    && !sharedPickups.includes("cave-record")) return false;
  if (command?.kind === "area_unlocked" && command.targetId === "story-bunker-record"
    && !sharedPickups.includes("bunker-record")) return false;
  if (command?.kind === "area_unlocked" && command.targetId === "story-lab-access"
    && !sharedDoors["bunker-lab-door"]) return false;
  if (command?.kind === "area_unlocked" && command.targetId === "story-lab-report"
    && !sharedPickups.includes("lab-report")) return false;
  if (command?.kind === "area_unlocked" && command.targetId === "story-power-restored"
    && !sharedDoors["bunker-power"]) return false;
  if (command?.kind === "area_unlocked" && command.targetId === "story-last-transmission"
    && !sharedPickups.includes("lumen-transmission")) return false;
  if (command?.kind === "area_unlocked" && command.targetId === "story-mast-return"
    && !coopWorldState?.getSnapshot().unlockedAreas.includes("story-last-transmission")) return false;
  if (command?.kind === "area_unlocked" && command.targetId === "story-cabin-response"
    && !coopWorldState?.getSnapshot().unlockedAreas.includes("story-mast-return")) return false;
  const currentAreas = coopWorldState?.getSnapshot().unlockedAreas ?? [];
  if (command?.kind === "area_unlocked" && isRadioChoiceVoteId(command.targetId)
    && !canAcceptRadioChoiceVote(currentAreas, actorSlot, command.targetId)) return false;
  if (command?.kind === "area_unlocked" && command.targetId.startsWith("story-radio-outcome-")
    && command.targetId !== getRadioChoiceOutcomeId(getRadioChoiceOutcome(currentAreas))) return false;
  if (command?.kind === "area_unlocked" && command.targetId === "story-radio-decision"
    && !currentAreas.some((id) => id.startsWith("story-radio-outcome-"))) return false;
  if (command?.kind === "pickup_collected" && command.targetId === "lumen-transmission"
    && !sharedDoors["bunker-power"]) return false;
  if (command?.kind === "door_state_changed" && command.targetId === "bunker-lab-door"
    && command.value === true && !sharedPickups.includes("bunker-keycard")) return false;
  if (command?.kind === "pickup_collected" && command.targetId === "lab-report"
    && !sharedDoors["bunker-lab-door"]) return false;
  if (command?.kind === "door_state_changed" && command.targetId === "bunker-power"
    && command.value === true && (!sharedDoors["bunker-lab-door"] || !sharedPickups.includes("lab-report"))) return false;
  if(command?.targetId==="cave-stone-gate"){
    const remote=actorSlot==="player-2"?remoteSnapshotBuffer.latest():null;
    const pos=actorSlot==="player-2"?(remote?{x:remote.position[0],y:remote.position[1],z:remote.position[2]}:null):camera.position;
    const alive=actorSlot==="player-2"?remotePlayerHealth>0:healthSystem.getSnapshot().current>0;
    if(command.kind!=="door_state_changed"||command.value!==true||!alive||!sharedPickups.includes("cave-record")
      ||!canOpenCaveGate(caveState.getSnapshot(),pos,UNDERGROUND_Z,hasLineOfSightXZ))return false;
  }
  if (command?.kind === "door_state_changed" && command.targetId === "cabin-storeroom-door"
    && command.value === true && !coopWorldState?.getSnapshot().collectedPickups.includes("cabin-key")) return false;
  const result = coopWorldState?.commit(command, actorSlot);
  if (!result?.ok) return false;
  applySharedWorldEvent(result.event);
  coopController?.send("world_event", result.event);

  if (result.event.kind === "door_state_changed" && result.event.targetId === COOP_PUZZLE_CONFIG.puzzleId && result.event.value === true
    && !coopWorldState.getSnapshot().unlockedAreas.includes("deep-woods")) {
    commitHostWorldCommand(coopWorldState.createCommand("area_unlocked", "deep-woods"), actorSlot);
  }
  if (result.event.kind === "door_state_changed" && result.event.targetId === "bunker-lab-door" && result.event.value === true) {
    commitHostWorldCommand(coopWorldState.createCommand("area_unlocked", "story-lab-access"), actorSlot);
  }
  if (result.event.kind === "door_state_changed" && result.event.targetId === "bunker-power" && result.event.value === true) {
    commitHostWorldCommand(coopWorldState.createCommand("area_unlocked", "story-power-restored"), actorSlot);
  }
  if (result.event.kind === "area_unlocked" && isRadioChoiceVoteId(result.event.targetId)) {
    const outcome = getRadioChoiceOutcome(coopWorldState.getSnapshot().unlockedAreas);
    const outcomeId = getRadioChoiceOutcomeId(outcome);
    if (outcomeId) {
      const world=coopWorldState.getSnapshot();
      if(mayFileInvestigation(world.collectedPickups,world.unlockedAreas))commitHostWorldCommand(coopWorldState.createCommand("area_unlocked",INVESTIGATION_FILED),actorSlot);
      commitHostWorldCommand(coopWorldState.createCommand("area_unlocked", outcomeId), actorSlot);
      commitHostWorldCommand(coopWorldState.createCommand("area_unlocked", "story-radio-decision"), actorSlot);
    }
  }
  if (result.event.kind === "pickup_collected") {
    const milestoneByPickup = {
      "cabin-record": "story-cabin-record",
      "cave-record": "story-cave-record",
      "bunker-record": "story-bunker-record",
      "lab-report": "story-lab-report",
      "lumen-transmission": "story-last-transmission",
    };
    const milestone = milestoneByPickup[result.event.targetId];
    if (milestone) commitHostWorldCommand(coopWorldState.createCommand("area_unlocked", milestone), actorSlot);
    if (result.event.targetId === "field-notebook"
      && coopWorldState.getSnapshot().mainQuestStage === "find_notebook") {
      commitHostWorldCommand(coopWorldState.createCommand("quest_stage_changed", "follow_tracks"), actorSlot);
    }
    const match = /^battery-(\d+)$/.exec(result.event.targetId);
    const pickup = match ? batteryPickups[Number(match[1])] : null;
    const currentProgress = coopWorldState.getSnapshot().sideQuestProgress;
    if (pickup?.countsForQuest && currentProgress < 3) {
      commitHostWorldCommand(
        coopWorldState.createCommand("quest_progress_changed", "side", currentProgress + 1),
        actorSlot,
      );
    }
  }
  return true;
}

function commitSharedWorldChange(kind, targetId, value) {
  if (!coopConnected || !coopWorldState || !coopController) return false;
  const command = coopWorldState.createCommand(kind, targetId, value);
  if (!command) return false;
  const role = coopController.getSnapshot().role;
  if (role === "host") return commitHostWorldCommand(command, "player-1");
  if (pendingWorldTargets.size > 0) return false;
  pendingWorldTargets.add(targetId);
  const sent = coopController.send("world_command", command);
  if (!sent) pendingWorldTargets.delete(targetId);
  return sent;
}

function requestSharedPickup(targetId, itemId) {
  if (coopSupport?.locked() || !inventory.canAddItem(itemId, 1) || pendingWorldTargets.size > 0) return false;
  return commitSharedWorldChange("pickup_collected", targetId);
}

function getCampaignUnlockedAreas() {
  return coopWorldState?.getSnapshot().unlockedAreas
    ?? persistedCoopWorldSnapshot?.unlockedAreas ?? [];
}

function refreshCampaignObjective() {
  const areas=getCampaignUnlockedAreas();
  campaignGuidanceOverride=cabinPuzzleGuidance(cabinState.getSnapshot(),areas)??circuitGuidance(getLumenCircuit())??getCampaignGuidance(areas);
  renderObjectiveGuidance(questManager.getSnapshot());
}

function unlockCampaignMilestone(milestoneId) {
  const unlockedAreas = getCampaignUnlockedAreas();
  if (hasCampaignMilestone(unlockedAreas, milestoneId)) return false;
  if (milestoneId === "story-mast-return" && !hasCampaignMilestone(unlockedAreas, "story-last-transmission")) return false;
  if (milestoneId === "story-radio-decision" && !unlockedAreas.some((id) => id.startsWith("story-radio-outcome-"))) return false;
  if (coopConnected && coopWorldState) return commitSharedWorldChange("area_unlocked", milestoneId);
  const current = persistedCoopWorldSnapshot ?? createCampaignWorldDefaults();
  if (!current.unlockedAreas.includes(milestoneId)) current.unlockedAreas.push(milestoneId);
  persistedCoopWorldSnapshot = current;
  if (milestoneId === "story-mast-return") setSignalMastResponseVisual(true);
  if (milestoneId === "story-cabin-response") setCabinRadioResponseVisual(true);
  refreshCampaignObjective();
  return true;
}

function advanceMainQuest(stageId) {
  if (coopConnected && coopWorldState) return commitSharedWorldChange("quest_stage_changed", stageId);
  return questManager.setStage("main", stageId);
}


// Shared world simulation continues while the local player reads a modal.
function canReactivateCoopControls(){
  return freeControlMode()&&sceneStarted&&pauseMenu.hidden&&!touchPlaying
    &&!journalOpen&&!inventoryOpen&&!evidenceArchiveOpen&&!coopSessionSuspended
    &&!entityCaught&&deathOverlay.hidden&&orientationOverlay?.hidden!==false&&(!rendererRecovery||rendererRecovery.canAdvance());
}

function applyCoopReviveSnapshot(snapshot) {
  if (!snapshot?.players || snapshot.players.length !== 2) return;
  const priorRevive=latestCoopReviveSnapshot;
  latestCoopReviveSnapshot = snapshot;
  const localSlot = coopController?.getSnapshot().localPlayerSlot;
  const local = snapshot.players.find((player) => player.slot === localSlot);
  const remote = snapshot.players.find((player) => player.slot !== localSlot);
  if (local && healthSystem.getSnapshot().current !== local.health) {
    healthSystem.restore({ current: local.health, max: 100 });
  }
  if (remote) remotePlayerHealth = remote.health;
  const revive = snapshot.revive;
  if(priorRevive){
    if(revive&&!priorRevive.revive)audioEngine.playCue('revive-start');
    if(snapshot.players.some(p=>p.status==='active'&&priorRevive.players.find(q=>q.slot===p.slot)?.status==='downed'))audioEngine.playCue('revive-end');
  }
  const bothUnavailable = snapshot.players.every((player) => player.status !== "active");
  if (bothUnavailable) {
    statusLabel.textContent = t(snapshot.players.every((player) => player.status === "dead")
      ? "OBA HRÁČI ZOMRELI / RELÁCIA UKONČENÁ"
      : "OBAJA HRÁČI SÚ VYRADENÍ / NIKTO NEMÔŽE OŽIVOVAŤ");
  }
  if (local && local.status !== "active") {
    releaseAllTouchInputs();
    pressedKeys.clear();
    touchPlaying = false;
    mobileControls.classList.remove("is-visible");
  } else if (local?.status === "active" && canReactivateCoopControls()) {
    activateFreeControls();
  }
  if (local?.status === "dead") {
    deathOverlay.hidden = false;
    pauseMenu.hidden = true;
    mobileControls.classList.remove("is-visible");
    touchPlaying = false;
  }
  const now = Date.now();
  revivePrompt.hidden = !coopConnected || !remote || remote.status !== "downed" || !local || local.status !== "active";
  if (revivePrompt.hidden) {
    reviveProgressFill.style.width = "0%";
    reviveProgress.setAttribute("aria-valuenow", "0");
    return;
  }
  reviveHint.textContent = t(revive?.targetSlot === remote.slot
    ? "PREBIEHA OŽIVOVANIE SPOLUHRÁČA" : "SPOLUHRÁČ POTREBUJE POMOC");
  reviveButton.textContent = t(revive?.targetSlot === remote.slot ? "ZRUŠIŤ OŽIVOVANIE" : "OŽIVIŤ SPOLUHRÁČA");
  const progress = revive?.targetSlot === remote.slot
    ? Math.max(0, Math.min(1, (now - revive.startedAt) / (revive.completesAt - revive.startedAt))) : 0;
  reviveProgressFill.style.width = `${progress * 100}%`;
  reviveProgress.setAttribute("aria-valuenow", String(Math.round(progress * 100)));
}

function broadcastCoopReviveState(snapshot) {
  applyCoopReviveSnapshot(snapshot);
  if (coopController?.getSnapshot().role === "host" && coopConnected) {
    const serialized = JSON.stringify(snapshot);
    if (serialized !== lastReviveStateJson) {
      lastReviveStateJson = serialized;
      coopController.send("revive_state", snapshot);
    }
  }
}

function handleLocalReviveAction() {
  if (!coopConnected) return;
  const role = coopController.getSnapshot().role;
  const snapshot = role === "host" ? coopReviveAuthority?.snapshot() : latestCoopReviveSnapshot;
  if (!snapshot) return;
  const localSlot = coopController.getSnapshot().localPlayerSlot;
  const targetSlot = localSlot === "player-1" ? "player-2" : "player-1";
  const active = snapshot.revive;
  if (active?.reviverSlot === localSlot && active.targetSlot === targetSlot) {
    if (role === "host") {
      const result = coopReviveAuthority.handleRequest(localSlot, { action: "cancel", targetSlot });
      if (result.ok) broadcastCoopReviveState(coopReviveAuthority.snapshot());
    } else {
      coopController.send("revive_request", { action: "cancel", targetSlot });
    }
    return;
  }
  if (role === "host") {
    const result = coopReviveAuthority.handleRequest(localSlot, { action: "begin", targetSlot });
    if (result.ok) broadcastCoopReviveState(coopReviveAuthority.snapshot());
    else statusLabel.textContent = t("OŽIVENIE SA NEDÁ ZAČAŤ / SKONTROLUJ VZDIALENOSŤ");
  } else {
    coopController.send("revive_request", { action: "begin", targetSlot });
  }
}
reviveButton.addEventListener("click", handleLocalReviveAction);

function handleRealtimeMessage(message) {
  if (message.type === "player_snapshot") {
    const previous=remoteSnapshotBuffer.latest();
    if(remoteSnapshotBuffer.push(message.payload)){
      const role=coopController?.getSnapshot().role;
      // A valid realtime snapshot is produced only by a running host. It opens
      // the guest start gate without introducing a new protocol message.
      if(role==="guest"&&!receivedHostPlayerSnapshot){receivedHostPlayerSnapshot=true;syncPredatorLaunchReadiness();}
      if(previous&&role==="host"){
        const a=previous.position,b=message.payload.position;
        if((a[2]>400)!==(b[2]>400))observePlayerPassage({x:a[0],z:a[2]},{x:b[0],z:b[2]},"player-2");
      }
    }
  }
  else if (message.type === "entity_snapshot") remoteEntityBuffer.push(message.payload);
}

// Tactical CO-OP support: limited typed radio calls and transactional item
// handoff. No microphone permission or external messaging is requested.
const coopRadioButton=document.createElement("button");
coopRadioButton.id="coop-radio-button";coopRadioButton.type="button";
coopRadioButton.className="mobile-action mobile-action--radio";coopRadioButton.textContent="RÁDIO";
coopRadioButton.setAttribute("aria-label","Vysielačka");coopRadioButton.setAttribute("aria-expanded","false");coopRadioButton.hidden=true;
mobileControls.querySelector(".mobile-actions").append(coopRadioButton);
const coopRadioPanel=document.createElement("section");coopRadioPanel.id="coop-radio-panel";
coopRadioPanel.className="coop-radio-panel";coopRadioPanel.setAttribute("aria-label","Taktické vysielačky");coopRadioPanel.hidden=true;
const coopRadioLabel=document.createElement("strong");coopRadioLabel.textContent="VYSIELAČKA / KRÁTKE SPRÁVY";coopRadioPanel.append(coopRadioLabel);
const radioGrid=document.createElement("div");radioGrid.className="coop-radio-options";coopRadioPanel.append(radioGrid);
const radioLabels=["POĎ SEM","ODLÁKAM HO","NEBEZPEČENSTVO","SCHOVAJ SA","POTREBUJEM ZÁSOBY","PRIPRAVENÝ"];
Object.keys(RADIO_CODES).forEach((code,index)=>{
  const button=document.createElement("button");button.type="button";button.textContent=(index+1)+" · "+radioLabels[index];
  button.dataset.radioCode=code;button.addEventListener("click",()=>sendCoopRadio(code));radioGrid.append(button);
});
const radioClose=document.createElement("button");radioClose.type="button";radioClose.textContent="ZAVRIEŤ";
radioClose.className="coop-radio-close";radioClose.addEventListener("click",()=>toggleCoopRadio(false));coopRadioPanel.append(radioClose);
gameRoot.append(coopRadioPanel);
const coopRadioToast=document.createElement("div");coopRadioToast.id="coop-radio-toast";coopRadioToast.className="coop-radio-toast";
coopRadioToast.setAttribute("role","status");coopRadioToast.setAttribute("aria-live","polite");coopRadioToast.hidden=true;gameRoot.append(coopRadioToast);
let coopRadioUntil=0,coopRadioLast="";
function toggleCoopRadio(force){
  const show=Boolean(coopConnected&&coopSupport&&sceneStarted&&(touchPlaying||controls.isLocked)&&!journalOpen&&!inventoryOpen&&!entityCaught
    &&(force===undefined?coopRadioPanel.hidden:force));
  coopRadioPanel.hidden=!show;coopRadioButton.setAttribute("aria-expanded",String(show));return show;
}
function sendCoopRadio(code){
  const sent=Boolean(coopSupport?.radio(code));
  toggleCoopRadio(false);
  if(!sent){coopRadioToast.textContent=t("RÁDIO / POČKAJ NA VOĽNÚ FREKVENCIU");coopRadioToast.hidden=false;coopRadioUntil=Date.now()+2500;}
  return sent;
}
coopRadioButton.addEventListener("click",()=>toggleCoopRadio());
function canSupportRadio(slot){
  if(!coopConnected||!sceneStarted||entityCaught||coopSessionSuspended)return false;
  return slot==="player-1"&&coopController?.getSnapshot().role==="host"||slot==="player-2"&&coopController?.getSnapshot().role==="guest"
    ?healthSystem.getSnapshot().current>0:remotePlayerHealth>0;
}
function canSupportTransfer(){
  const remote=remoteSnapshotBuffer.latest();
  if(!coopConnected||!sceneStarted||coopSessionSuspended||!remote||!remote.grounded||!isGrounded||entityCaught||activeHiding
    ||healthSystem.getSnapshot().current<=0||remotePlayerHealth<=0||consumableSystem?.isActive()||pendingWorldTargets.size)return false;
  const [x,y,z]=remote.position;
  if((z>400)!==(camera.position.z>400)||Math.abs(y-camera.position.y)>1.5||onDeck(tower,x,z)!==onDeck(tower,camera.position.x,camera.position.z))return false;
  const distance=Math.hypot(x-camera.position.x,z-camera.position.z);
  return distance<=SUPPLY_RANGE&&hasLineOfSightXZ(camera.position.x,camera.position.z,x,z,true);
}
const supportReasons={too_far:"SPOLUHRÁČ NIE JE NABLÍZKU ALEBO JE VYRADENÝ.",full:"BATOH PRÍJEMCU JE PLNÝ.",empty:"DARCA UŽ PREDMET NEMÁ.",busy:"PREBIEHA INÝ PREVOD.",expired:"BEZ ODPOVEDE / AK SA TO OPAKUJE, OBNOVTE HRU NA OBOCH TELEFÓNOCH.",unavailable:"PREVOD NIE JE DOSTUPNÝ.",invalid:"PREVOD NEBOL POTVRDENÝ.",limit:"LIMIT PREVODOV RELÁCIE."};
function notifySupport(event){
  if(event.kind==="radio"){
    const own=event.slot===coopController?.getSnapshot().localPlayerSlot;
    const distance=Math.round(Math.hypot(event.position[0]-camera.position.x,event.position[2]-camera.position.z));
    coopRadioLast=event.code;
    coopRadioToast.textContent=`${t("RÁDIO")} / ${t(own?"TY":"SPOLUHRÁČ")} · ${t(RADIO_CODES[event.code])}${own?"":` (${distance} m)`}`;
    coopRadioToast.hidden=false;coopRadioUntil=Date.now()+5500;
    audioEngine.queueCue("radio-tune");
  }else if(event.kind==="transfer-result"){
    const own=event.donor===coopController?.getSnapshot().localPlayerSlot;
    const label=t(inventory.getItemDefinition(event.itemId)?.name??"Predmet");
    const text=event.committed?`${label.toUpperCase()} / ${t(own?"ODOVZDANÁ":"PRIJATÁ")}`:(supportReasons[event.reason]??"PREVOD ZAMIETNUTÝ");
    inventoryFeedback.textContent=t(text);statusLabel.textContent=t(text);
    if(event.committed)audioEngine.queueCue("bag-close");
  }else if(event.kind==="transfer-error"){
    inventoryFeedback.textContent=t("NEPODARILO SA POTVRDIŤ ZÁSOBY / NEUKLADAJ CHECKPOINT, SKONTROLUJ SPOJENIE.");
  }
}
function connectCoopSupport(role){
  if(!coopSupport)coopSupport=createCoopSupport({
    role,inventory,eligible:canSupportTransfer,
    position:()=>camera.position.toArray(),remotePosition:()=>remoteSnapshotBuffer.latest()?.position,
    mayRadio:canSupportRadio,send:(type,payload)=>coopController?.send(type,payload)??false,
    onNotice:notifySupport,onChange:()=>{
      if(inventoryUiReady)renderInventory();
      if(!coopSupport?.locked())tryClaimEvidenceReward();
    },
  });
  coopSupport.reconnect();
}
function updateCoopSupport(){
  const playing=Boolean(coopConnected&&coopSupport&&sceneStarted&&(touchPlaying||controls.isLocked)&&!entityCaught&&!journalOpen&&!inventoryOpen&&!evidenceArchiveOpen);
  coopRadioButton.hidden=!playing;
  if(!playing&&!coopRadioPanel.hidden)toggleCoopRadio(false);
  if(Date.now()>coopRadioUntil||!coopConnected)coopRadioToast.hidden=true;
  if(coopConnected)coopSupport?.tick();
  if(inventoryOpen&&coopConnected){
    const selected=inventory.getSnapshot().slots[selectedInventorySlot];
    inventoryShareButton.disabled=!selected||!SUPPLY_ITEMS.includes(selected.itemId)||Boolean(coopSupport?.locked())||!canSupportTransfer();
  }
}
// Contextual proximity target avoids adding a persistent "trade" control to
// the already compact mobile HUD.
interactionSystem.register({
  id:"coop-partner-supplies",radius:SUPPLY_RANGE,priority:-1,
  getPosition:()=>{const r=remoteSnapshotBuffer.latest();return r?{x:r.position[0],z:r.position[2]}:null;},
  isVisible:()=>Boolean(coopSupport)&&canSupportTransfer()&&!coopSupport?.locked()&&SUPPLY_ITEMS.some(id=>inventory.getCount(id)>0),
  getPrompt:()=>({description:"SPOLUHRÁČ / ZÁSOBY",actionLabel:"PODAŤ ZÁSOBY",disabled:false,ariaLabel:"Otvoriť batoh na odovzdanie zásob"}),
  action:()=>{pauseGame();if(freeControlMode())openInventory();else setTimeout(openInventory,120);return true;},
});

function handleCoopMessage(message) {
  const role = coopController?.getSnapshot().role;
  if(message.type.startsWith("supply_")||message.type==="radio_request"||message.type==="radio_event"){
    coopSupport?.receive(message.type,message.payload);
  }else if(message.type==="distraction_request"&&role==="host"){
    acceptStoneThrow("player-2",message.payload.requestId);
  }else if(message.type==="distraction_state"&&role==="guest"){
    applyGuestStoneState(message.payload);
  }else if (message.type === "player_damage" && role === "guest"
    && message.payload.targetSlot === coopController?.getSnapshot().localPlayerSlot
    && !processedCombatEvents.has(message.payload.eventId)) {
    processedCombatEvents.add(message.payload.eventId);
    while (processedCombatEvents.size > 256) processedCombatEvents.delete(processedCombatEvents.values().next().value);
    healthSystem.restore({ current: message.payload.currentHealth, max: 100 });
    audioEngine.playEntityAttackImpact();audioEngine.playLanding();
    statusLabel.textContent = t(message.payload.currentHealth <= 0
      ? "ENTITA ŤA VYRADILA / ČAKAJ NA POMOC"
      : "ZASIAHNUTÝ / USTÚP OD ENTITY");
  } else if (message.type === "revive_request" && role === "host" && coopReviveAuthority) {
    const result = coopReviveAuthority.handleRequest("player-2", message.payload);
    if (result.ok) broadcastCoopReviveState(coopReviveAuthority.snapshot());
  } else if (message.type === "revive_state" && role === "guest") {
    applyCoopReviveSnapshot(message.payload);
  } else if (message.type === "world_command" && role === "host" && coopWorldState) {
    // Every rejection, including prerequisite failures before the commit,
    // must release the guest's pending interaction via authoritative state.
    if (!commitHostWorldCommand(message.payload, "player-2"))
      coopController.send("world_snapshot",coopWorldState.getSnapshot());
  } else if (message.type === "world_event" && role === "guest" && coopWorldState) {
    const result = coopWorldState.applyEvent(message.payload);
    if (result.ok) applySharedWorldEvent(message.payload);
  } else if (message.type === "world_snapshot" && role === "guest") {
    if (!coopWorldState) pendingWorldSnapshot = message.payload;
    else if (coopWorldState.restoreSnapshot(message.payload)) applySharedWorldSnapshot(message.payload);
  } else if(message.type==="puzzle_request"&&message.payload.puzzleId===COOP_RELAY_CONFIG.puzzleId&&role==="host"&&coopRelaySystem){
    if(message.payload.action==="activate")coopRelaySystem.activate("player-2",{
      commandId:message.payload.commandId,inRange:relayPlayerActive("player-2")&&coopRelayDistance("player-2")<=COOP_RELAY_CONFIG.maxInteractionDistance,
    });
    else coopRelaySystem.deactivate("player-2");
    coopController.send("puzzle_state",coopRelaySystem.snapshot());
  } else if(message.type==="puzzle_state"&&message.payload.puzzleId===COOP_RELAY_CONFIG.puzzleId&&role==="guest"){
    if(!coopRelaySystem)pendingCoopRelaySnapshot=message.payload;
    else if(coopRelaySystem.applySnapshot(message.payload))renderCoopRelaySnapshot(message.payload);
  } else if (message.type === "puzzle_request" && role === "host" && coopPuzzleSystem) {
    const { action, commandId } = message.payload;
    if (action === "activate") {
      const result = coopPuzzleSystem.activate("player-2", {
        commandId,
        inRange: coopPuzzleDistance("player-2") <= COOP_PUZZLE_CONFIG.maxInteractionDistance,
        nowMs: Date.now(),
      });
      if (!result.ok && result.reason === "out_of_range") {
        coopController?.send("puzzle_state", coopPuzzleSystem.snapshot());
      }
    } else if (action === "deactivate") {
      coopPuzzleSystem.deactivate("player-2");
    }
  } else if (message.type === "puzzle_state" && role === "guest") {
    if (!coopPuzzleSystem) pendingCoopPuzzleSnapshot = message.payload;
    else if (coopPuzzleSystem.applySnapshot(message.payload)) renderCoopPuzzleSnapshot(message.payload);
  }
}

function coopIceNotice() {
  if(coopIceMode === "relay")return " · TURN KONFIGURÁCIA NAČÍTANÁ; SPOJENIE SA EŠTE OVERUJE.";
  if(coopIceMode !== "direct")return "";
  return coopIceReason === "turn_config_not_configured"
    ? " · TURN RELAY NIE JE NASTAVENÝ; SKÚS ROVNAKÚ WI-FI. SPOJENIE NIE JE ZARUČENÉ."
    : " · TURN RELAY NEDOSTUPNÝ; SKÚS ROVNAKÚ WI-FI. SPOJENIE NIE JE ZARUČENÉ.";
}

function renderCoopStatus(snapshot) {
  const wasConnected=coopConnected;
  const connected=snapshot.state==="connected";
  if(!connected&&sceneStarted&&(wasConnected||coopSessionSuspended)){
    coopSessionSuspended=true;
    // Do not complete an open journal locally when the shared connection disappears.
    journalOpen=false;journalOverlay.hidden=true;
    inventoryOpen=false;inventoryOverlay.hidden=true;
    evidenceArchiveOpen=false;evidenceArchiveOverlay.hidden=true;
    pauseGame();
    touchPlaying=false;pauseMenu.hidden=false;
    resumeButton.disabled=true;saveCheckpointButton.disabled=true;inventoryButton.disabled=true;
    pauseCheckpointStatus.textContent=t(snapshot.reason==="protocol_mismatch"
      ?"NEZHODNÁ VERZIA HRY · OBNOVTE STRÁNKU NA OBOCH ZARIADENIACH."
      :snapshot.state==="disconnected"?"RELÁCIA SKONČILA. VRÁŤ SA DO MENU; NEULOŽENÝ POSTUP SA NEOBNOVÍ."
      :"CO-OP POZASTAVENÝ / OBNOVUJEM SPOJENIE…");
  }else if(connected&&coopSessionSuspended){
    coopSessionSuspended=false;
    resumeButton.disabled=false;saveCheckpointButton.disabled=false;inventoryButton.disabled=false;
    pauseCheckpointStatus.textContent=t("SPOJENIE OBNOVENÉ / STLAČ POKRAČOVAŤ");
  }
  coopConnected = connected;
  coopStartButton.hidden=!connected||sceneStarted;
  syncPredatorLaunchReadiness();
  if(hostDifficulty)hostDifficulty.disabled=connected||coopActive;
  coopLeaveGameButton.hidden=!sceneStarted||!(connected||coopSessionSuspended);
  returnMenuButton.hidden=connected||coopSessionSuspended;
  if (!coopConnected) {
    endingAudioLatch.clear();
    if(!sceneStarted){receivedHostProfile=false;receivedHostPlayerSnapshot=false;}
    if (coopPuzzleSystem && snapshot.role === "host") coopPuzzleSystem.disconnect("player-2");
    if(coopRelaySystem&&snapshot.role==="host")coopRelaySystem.disconnect("player-2");
    remoteSnapshotBuffer.reset();
    remoteEntityBuffer.reset();
    remotePlayerRoot.visible = false;remoteInteractionRemaining=0;
    hasPreviousSnapshotPosition = false;
    snapshotSendClock = 0;
    if (snapshot.state === "idle" || snapshot.state === "closed") {
      guestStoneState=null;presentedStoneRevision=-1;pendingStoneRequest=null;clearStoneFlights();
      remotePlayerHealth = 100;
      entityTargetSlot = "player-1";
      processedCombatEvents.clear();
      coopWorldState = null;coopSupport=null;
      pendingWorldSnapshot = null;
      pendingWorldTargets.clear();
      coopReviveAuthority = null;
      latestCoopReviveSnapshot = null;
      lastReviveStateJson = "";
      if (coopPuzzleSystem && coopController?.getSnapshot().role === "host") coopPuzzleSystem.disconnect("player-2");
      coopPuzzleSystem = null;
      coopRelaySystem=null;latestCoopRelaySnapshot=null;pendingCoopRelaySnapshot=null;lastRelayStateJson="";
      latestCoopPuzzleSnapshot = null;
      pendingCoopPuzzleSnapshot = null;
      lastPuzzleStateJson = "";
      renderCoopPuzzleSnapshot({
        puzzleId: COOP_PUZZLE_CONFIG.puzzleId, revision: 0, activeSlots: [],
        chargingSince: null, solved: false, solvedAt: null,
      });
      revivePrompt.hidden = true;
    }
  } else if (!coopWorldState) {
    const role = snapshot.role;
    coopWorldState = createCoopWorldState({
      role,
      localPlayerSlot: snapshot.localPlayerSlot,
      ...(role === "host" ? { initialSnapshot: createCurrentCoopWorldSnapshot() } : {}),
    });
  }
  if(coopConnected&&!wasConnected&&snapshot.supportsNewPresentation)connectCoopSupport(snapshot.role);
  if(coopConnected&&snapshot.supportsNewPresentation&&!coopRelaySystem){
    const role=snapshot.role;
    coopRelaySystem=createCoopPuzzleSystem({role,config:COOP_RELAY_CONFIG,onChange:state=>{
      renderCoopRelaySnapshot(state);
      if(role==="host"&&coopConnected){
        const encoded=JSON.stringify(state);
        if(encoded!==lastRelayStateJson){lastRelayStateJson=encoded;coopController?.send("puzzle_state",state);}
      }
    }});
    if(role==="host"&&coopWorldState?.getSnapshot().doors[COOP_RELAY_CONFIG.puzzleId]===true){
      const restoredAt=Date.now();
      coopRelaySystem.restore({puzzleId:COOP_RELAY_CONFIG.puzzleId,revision:1,activeSlots:["player-1","player-2"],
        chargingSince:Math.max(0,restoredAt-COOP_RELAY_CONFIG.holdDurationMs),solved:true,solvedAt:restoredAt});
    }else if(role==="guest"&&pendingCoopRelaySnapshot){
      if(coopRelaySystem.applySnapshot(pendingCoopRelaySnapshot))renderCoopRelaySnapshot(pendingCoopRelaySnapshot);
      pendingCoopRelaySnapshot=null;
    }else renderCoopRelaySnapshot(coopRelaySystem.snapshot());
  }
  if(coopConnected&&snapshot.role==="host"&&coopRelaySystem){
    const state=coopRelaySystem.snapshot();lastRelayStateJson=JSON.stringify(state);coopController?.send("puzzle_state",state);
  }
  if (coopConnected && !coopPuzzleSystem) {
    const role = snapshot.role;
    coopPuzzleSystem = createCoopPuzzleSystem({
      role,
      onChange: (state) => {
        renderCoopPuzzleSnapshot(state);
        if (role === "host" && coopConnected) {
          const serialized = JSON.stringify(state);
          if (serialized !== lastPuzzleStateJson) {
            lastPuzzleStateJson = serialized;
            coopController?.send("puzzle_state", state);
          }
        }
      },
    });
    if (role === "host" && coopWorldState?.getSnapshot().doors[COOP_PUZZLE_CONFIG.puzzleId] === true) {
      const restoredAt = Date.now();
      coopPuzzleSystem.restore({
        puzzleId: COOP_PUZZLE_CONFIG.puzzleId, revision: 1,
        activeSlots: ["player-1", "player-2"],
        chargingSince: Math.max(0, restoredAt - COOP_PUZZLE_CONFIG.holdDurationMs),
        solved: true, solvedAt: restoredAt,
      });
    }
    if (role === "guest" && pendingCoopPuzzleSnapshot) {
      if (coopPuzzleSystem.applySnapshot(pendingCoopPuzzleSnapshot)) {
        renderCoopPuzzleSnapshot(pendingCoopPuzzleSnapshot);
      }
      pendingCoopPuzzleSnapshot = null;
    }
  }
  if (coopConnected && snapshot.role === "host" && coopPuzzleSystem) {
    const puzzleSnapshot = coopPuzzleSystem.snapshot();
    lastPuzzleStateJson = JSON.stringify(puzzleSnapshot);
    coopController?.send("puzzle_state", puzzleSnapshot);
  }
  if (coopConnected && snapshot.role === "host" && !coopReviveAuthority) {
    coopReviveAuthority = createCoopReviveAuthority({ onState: broadcastCoopReviveState });
    coopReviveAuthority.restore({ players: [
      { slot: "player-1", health: healthSystem.getSnapshot().current, status: healthSystem.getSnapshot().current > 0 ? "active" : "downed", downedAt: healthSystem.getSnapshot().current > 0 ? null : Date.now(), bleedoutAt: healthSystem.getSnapshot().current > 0 ? null : Date.now() + 60000 },
      { slot: "player-2", health: remotePlayerHealth, status: remotePlayerHealth > 0 ? "active" : "downed", downedAt: remotePlayerHealth > 0 ? null : Date.now(), bleedoutAt: remotePlayerHealth > 0 ? null : Date.now() + 60000 },
    ], revive: null });
  }
  // A reconnect is a fresh control-channel generation. Always send the full
  // authoritative revive snapshot so the guest cannot keep stale health/state.
  if (coopConnected && snapshot.role === "host" && coopReviveAuthority) {
    const reviveSnapshot = coopReviveAuthority.snapshot();
    lastReviveStateJson = JSON.stringify(reviveSnapshot);
    coopController?.send("revive_state", reviveSnapshot);
  }
  if (coopConnected && snapshot.role === "host" && coopWorldState) {
    coopController?.send("world_snapshot", coopWorldState.getSnapshot());
    broadcastStoneState();
  } else if (coopConnected && snapshot.role === "guest" && coopWorldState && pendingWorldSnapshot) {
    if (coopWorldState.restoreSnapshot(pendingWorldSnapshot)) applySharedWorldSnapshot(pendingWorldSnapshot);
    pendingWorldSnapshot = null;
  }
  if (snapshot.state === "idle") {
    coopActive = false;
    coopHostButton.hidden = false;
    coopHostButton.disabled = false;
    coopJoinPanel.hidden = false;
    coopCodePanel.hidden = true;
    coopCancelButton.hidden = true;
    coopStatus.textContent = t("ONLINE SPOJENIE VYŽADUJE INTERNET.");
    return;
  }
  if (snapshot.state === "starting") {
    coopActive = true;
    coopHostButton.hidden = true;
    coopJoinPanel.hidden = true;
    coopCancelButton.hidden = false;
    coopStatus.textContent = t("PRIPÁJAM SA K PEERJS SIGNALIZÁCII…" + coopIceNotice());
  } else if (snapshot.state === "waiting") {
    coopStatus.textContent = t(snapshot.warning === "invalid_owner_credentials"
      ? "POZVÁNKA VYPRŠALA. VYTVOR NOVÚ RELÁCIU."
      : "RELÁCIA JE PRIPRAVENÁ. ČAKÁM NA DRUHÉHO HRÁČA…" + coopIceNotice());
    if (snapshot.code) {
      coopCodeValue.textContent = snapshot.code;
      coopCodePanel.hidden = false;
      coopHostButton.hidden = true;
      coopJoinPanel.hidden = true;
      coopCancelButton.hidden = false;
      coopActive = true;
    }
  } else if (snapshot.state === "guest-found") {
    coopStatus.textContent = t("POZVÁNKA PRIJATÁ. ČAKÁM NA SPOJENIE…" + coopIceNotice());
  } else if (snapshot.state === "connecting") {
    coopStatus.textContent = t("VYTVÁRAM SPOJENIE MEDZI HRÁČMI…" + coopIceNotice());
    coopHostButton.hidden = true;
    coopJoinPanel.hidden = true;
    coopCancelButton.hidden = false;
    coopActive = true;
  } else if (snapshot.state === "reconnecting") {
    coopStatus.textContent = t((snapshot.reason==="connection_timeout"
      ?"SPOJENIE SA NEOTVORILO · SKÚŠAM ZNOVA."
      :"SPOJENIE SA PRERUŠILO · OBNOVUJEM SPOJENIE…") + coopIceNotice());
    coopHostButton.hidden = true;
    coopJoinPanel.hidden = true;
    coopCancelButton.hidden = false;
    coopActive = true;
  } else if (snapshot.state === "connected") {
    const localSlot = snapshot.localPlayerSlot === "player-1" ? "HRÁČ 1" : "HRÁČ 2";
    const remoteSlot = snapshot.remotePlayerSlot === "player-1" ? "HRÁČ 1" : "HRÁČ 2";
    coopStatus.textContent = t("SPOJENIE HOTOVÉ · TY SI " + localSlot + " · DRUHÝ HRÁČ JE " + remoteSlot + ".");
    coopHostButton.hidden = true;
    coopJoinPanel.hidden = true;
    coopCodePanel.hidden = true;
    coopCancelButton.hidden = false;
    coopActive = true;
  } else if (snapshot.state === "expired") {
    coopStatus.textContent = t("POZVÁNKA VYPRŠALA. VYTVOR NOVÚ RELÁCIU.");
    coopHostButton.hidden = false;
    coopHostButton.disabled = false;
    coopJoinPanel.hidden = false;
    coopCodePanel.hidden = true;
    coopCancelButton.hidden = true;
    coopActive = false;
  } else if (snapshot.state === "disconnected") {
    coopStatus.textContent=t(snapshot.reason==="protocol_mismatch"?"NEZHODNÁ VERZIA HRY · OBNOVTE STRÁNKU NA OBOCH ZARIADENIACH.":"RELÁCIA SKONČILA. ZRUŠ JU A SKÚS NOVÉ SPOJENIE." + coopIceNotice());
    coopHostButton.hidden = true;
    coopJoinPanel.hidden = true;
    coopCancelButton.hidden = false;
    coopActive = true;
  }
}

function formatLobbyError(error) {
  const messages = {
    invalid_invite_format: "POZVÁNKA NEMÁ PLATNÝ FORMÁT.",
    invite_expired: "POZVÁNKA VYPRŠALA. POŽIADAJ O NOVÚ.",
    invalid_invite_expiry: "POZVÁNKA MÁ NEPLATNÚ EXPIRÁCIU.",
    secure_random_unavailable: "BEZPEČNÉ VYTVORENIE POZVÁNKY NIE JE DOSTUPNÉ.",
    peer_unavailable: "ONLINE MODUL SA NEPODARILO NAČÍTAŤ. SKONTROLUJ INTERNET A OBNOV STRÁNKU.",
  };
  return messages[error] || "SPOJENIE SA NEPODARILO. SKONTROLUJ INTERNET A SKÚS ZNOVA.";
}

function resetCoopLobbyControls() {
  coopActive = false;
  receivedHostProfile=false;receivedHostPlayerSnapshot=false;if(hostDifficulty)hostDifficulty.disabled=false;
  coopCancelButton.hidden = true;
  coopHostButton.hidden = false;
  coopJoinPanel.hidden = false;
  coopHostButton.disabled = false;
  coopJoinButton.disabled = false;
  coopCodePanel.hidden = true;
}

async function startCoopAttempt(mode, code=null) {
  if(coopActive||coopConnected||coopLobbyAbort||coopLobbyCancelling||sceneStarted)return;
  if(mode==="host")applyRunProfile(createRunProfile(hostDifficulty?.value??"survival"));
  receivedHostProfile=false;receivedHostPlayerSnapshot=false;if(hostDifficulty)hostDifficulty.disabled=true;
  const abort = new AbortController();
  coopLobbyAbort = abort;
  coopIceMode = null;coopIceReason=null;
  coopActive = true;
  coopCancelButton.hidden = false;
  coopHostButton.disabled = true;
  coopJoinButton.disabled = true;
  coopStatus.textContent = t("OVERUJEM MOŽNOSTI SPOJENIA…");
  const current = () => coopLobbyAbort === abort && !abort.signal.aborted;
  try {
    // Even an expired/idle invitation must not leave a peer alive when
    // credentials are refreshed for another room.
    const previous=coopController;
    if(previous){
      await previous.cancel();
      if(!current())return;
      coopController=null;
      coopActive=true;coopHostButton.disabled=true;coopJoinButton.disabled=true;
      coopCancelButton.hidden=false;
      coopStatus.textContent = t("OVERUJEM MOŽNOSTI SPOJENIA…");
    }
    const controller = await ensureCoopController(abort.signal);
    if (!current()) return;
    const result = mode === "host" ? await controller.host() : await controller.join({ code });
    if (!current()) return;
    if (!result.ok) {
      // The controller already ended its failed session; a later attempt
      // gets fresh credentials rather than reusing expired credentials.
      coopController = null;
      resetCoopLobbyControls();
      coopStatus.textContent = t(formatLobbyError(result.error) + coopIceNotice());
    }
  } catch (error) {
    if (!current()) return;
    if (coopController) await coopController.cancel();
    if (!current()) return;
    coopController = null;
    resetCoopLobbyControls();
    coopStatus.textContent = t(formatLobbyError(error?.message) + coopIceNotice());
  } finally {
    if (current()) coopLobbyAbort = null;
  }
}

async function startCoopHost() {
  return startCoopAttempt("host");
}

async function joinCoopSession() {
  const code = coopCodeInput.value.trim();
  if (!code || code.length > 1024) {
    coopStatus.textContent = t("VLOŽ CELÚ POZVÁNKU, KTORÚ TI POSLAL HOSTITEĽ.");
    coopCodeInput.focus();
    return;
  }
  return startCoopAttempt("guest",code);
}

async function cancelCoopLobby() {
  if(coopLobbyCancelling)return;
  coopLobbyCancelling=true;
  coopCancelButton.disabled = true;
  coopStatus.textContent = t("UKONČUJEM RELÁCIU…");
  // No wait for a hung credential fetch or module import. A stale
  // continuation cannot resurrect the closed lobby.
  const abort=coopLobbyAbort;
  coopLobbyAbort=null;
  abort?.abort();
  const controller=coopController;
  try {
    await controller?.cancel();
    coopStatus.textContent = t("ONLINE SPOJENIE VYŽADUJE INTERNET.");
  } catch {
    coopStatus.textContent = t("RELÁCIU SA NEPODARILO UKONČIŤ. OBNOV STRÁNKU.");
  } finally {
    if (coopController===controller) coopController=null;
    coopIceMode=null;coopIceReason=null;
    coopCancelButton.disabled = false;
    coopCodeInput.value = "";
    resetCoopLobbyControls();
    coopLobbyCancelling=false;
  }
}

function closeCoopLobby() {
  if ((coopActive || coopLobbyAbort) && !coopConnected) void cancelCoopLobby();
  coopOverlay.hidden = true;
  intro.inert=false;
  coopOpenButton.focus();
}

function openCoopLobby(){
  if(entityLabMode||sceneStarted||menuLaunch.state.launching)return;
  intro.inert=true;
  coopOverlay.hidden = false;
  if(coopConnected){
    coopStatus.textContent=t("SPOJENIE HOTOVÉ / VSTÚP DO SPOLOČNEJ HRY.");
    coopStartButton.focus();
  }else{
    coopStatus.textContent = t("ONLINE SPOJENIE VYŽADUJE INTERNET.");
    coopHostButton.focus();
  }
}
coopOpenButton.addEventListener("click",openCoopLobby);
coopCloseButton.addEventListener("click", closeCoopLobby);
coopHostButton.addEventListener("click", startCoopHost);
coopStartButton.addEventListener("click",()=>{
  if(!coopConnected||sceneStarted||!runtimeReady||predatorAssetGate.state==="loading"||(coopController?.getSnapshot().role==="guest"&&(!receivedHostProfile||!receivedHostPlayerSnapshot))||menuLaunch.request("coop",true)!=="launch")return;
  coopOverlay.hidden=true;coopStartButton.hidden=true;coopLeaveGameButton.hidden=false;
  void startGame();
});
coopLeaveGameButton.addEventListener("click",async()=>{
  await coopController?.cancel();
  window.location.reload();
});
coopJoinButton.addEventListener("click", joinCoopSession);
coopCancelButton.addEventListener("click", cancelCoopLobby);
coopCodeInput.addEventListener("input", () => {
  coopCodeInput.value = coopCodeInput.value.trim().slice(0, 1024);
});
coopCopyButton.addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(coopCodeValue.textContent);
    coopStatus.textContent = t("POZÝVACÍ KÓD SKOPÍROVANÝ.");
  } catch {
    coopStatus.textContent = t("SKOPÍRUJ KÓD RUČNE: " + coopCodeValue.textContent);
  }
});

function trapMenuFocus(event,container){
  const nodes=[...container.querySelectorAll("button,input,select,textarea,a[href],summary")].filter(n=>!n.disabled&&n.getClientRects().length&&(!n.closest("details:not([open])")||n.tagName==="SUMMARY"));
  if(!nodes.length)return;
  const first=nodes[0],last=nodes[nodes.length-1];
  if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
  else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
}
function openTitleDialog(kind,opener){
  menuDialogKind=kind;menuDialogOpener=opener;
  menuDialogTitle.textContent=t(({settings:"NASTAVENIA",credits:"KREDITY",confirm:"NOVÁ HRA",return:"HLAVNÉ MENU"})[kind]);
  menuSettingsHost.hidden=kind!=="settings";menuCredits.hidden=kind!=="credits";
  menuNewConfirm.hidden=kind!=="confirm";menuReturnConfirm.hidden=kind!=="return";
  if(kind==="settings"){menuSettingsHost.append(settingsPanel);settingsPanel.hidden=false;}
  menuDialog.hidden=false;intro.inert=true;pauseMenu.inert=kind==="return";
  document.querySelector("#main-menu-dialog-close").focus();
}
function closeTitleDialog(restoreFocus=true){
  if(menuDialog.hidden)return;
  if(menuDialogKind==="settings"){
    settingsPanel.hidden=true;settingsHome.insertBefore(settingsPanel,settingsNext);
    settingsButton.setAttribute("aria-expanded","false");
  }
  if(menuDialogKind==="confirm")menuLaunch.cancel();
  menuDialog.hidden=true;intro.inert=sceneStarted;pauseMenu.inert=false;
  menuDialogKind=null;
  if(restoreFocus)menuDialogOpener?.focus();
  menuDialogOpener=null;
}
const currentCoop=()=>coopActive||coopConnected||coopSessionSuspended;
function requestMenuLaunch(mode){
  if(isTouchDevice&&window.matchMedia("(orientation: portrait)").matches)return;
  if(!runtimeReady||predatorAssetGate.state==="loading"||rendererRecovery&&!rendererRecovery.canAdvance())return;
  const result=menuLaunch.request(mode,currentCoop());
  if(result==="confirm"){openTitleDialog("confirm",enterButton);return;}
  if(result==="coop"){openCoopLobby();return;}
  if(result==="launch")void startGame({loadSaved:mode==="continue"});
}
enterButton.addEventListener("click",()=>requestMenuLaunch("new"));
continueButton.addEventListener("click",()=>requestMenuLaunch("continue"));
document.querySelector("#menu-settings-button").addEventListener("click",event=>openTitleDialog("settings",event.currentTarget));
document.querySelector("#menu-credits-button").addEventListener("click",event=>openTitleDialog("credits",event.currentTarget));
document.querySelector("#main-menu-dialog-close").addEventListener("click",()=>closeTitleDialog());
document.querySelector("#cancel-new-game-button").addEventListener("click",()=>closeTitleDialog());
document.querySelector("#confirm-new-game-button").addEventListener("click",()=>{
  if(!runtimeReady||predatorAssetGate.state==="loading")return;
  const result=menuLaunch.confirmNew(currentCoop());
  if(result==="launch")void startGame();
  else if(result==="coop"){closeTitleDialog(false);openCoopLobby();}
});
returnMenuButton.addEventListener("click",event=>openTitleDialog("return",event.currentTarget));
document.querySelector("#cancel-return-menu-button").addEventListener("click",()=>closeTitleDialog());
document.querySelector("#confirm-return-menu-button").addEventListener("click",()=>window.location.reload());
menuTransition.addEventListener("animationend",()=>menuTransition.classList.remove("is-entering"));
saveCheckpointButton.addEventListener("click",saveCheckpoint);
restartButton.addEventListener("click",()=>window.location.reload());

function syncPredatorLaunchReadiness(){
  const loading=!runtimeReady||predatorAssetGate.state==="loading";
  const guest=coopController?.getSnapshot().role==="guest";
  enterButton.disabled=loading||!menuCheckpointReady;
  continueButton.disabled=loading||!menuCheckpointReady;
  coopStartButton.disabled=loading||Boolean(coopConnected&&guest&&(!receivedHostProfile||!receivedHostPlayerSnapshot));
  if(coopConnected&&!sceneStarted)coopStartButton.textContent=loading?t("PRIPRAVUJEM LES…")
    :guest&&(!receivedHostProfile||!receivedHostPlayerSnapshot)?t("ČAKÁM NA HOSTITEĽA…")
    :t("VSTÚPIŤ DO HRY")+" · "+t(difficultyTuning(runProfile.difficulty).label);
  if(!sceneStarted&&!menuLaunch.state.launching)checkpointStatus.textContent=t(loading||!menuCheckpointReady?"PRIPRAVUJEM LES…":menuCheckpointNotice);
}
async function refreshMenuCheckpoint(){
  menuCheckpointReady=false;
  syncPredatorLaunchReadiness();
  const preview=document.querySelector("#checkpoint-details");
  try{
    const raw=await saveSystem.load();
    const validate=candidate=>validateCheckpoint(normalizeOversizedBatteryCheckpoint(candidate,fixedBatteries));
    const saved=raw&&validate(raw)?raw:raw?await saveSystem.load({validate}):null;
    const details=checkpointPreview(saved,sites);
    menuLaunch.resolveSave(details?"available":raw?"protected":"empty");
    continueButton.hidden=!details;preview.hidden=!details;
    enterButton.classList.toggle("menu-action--primary",!details);
    menuCheckpointNotice="";
    if(details){
      const timestamp=new Intl.DateTimeFormat(localeStore.language==="en"?"en-GB":"sk-SK",{dateStyle:"short",timeStyle:"short"}).format(details.savedAt);
      preview.textContent=t(details.location)+" · "+t(difficultyTuning(resolveRunProfile(saved.world.profile).difficulty).label)+" · "+timestamp+(saved.recovered?" · "+t("ZÁLOHA"):"");
    }else if(raw)menuCheckpointNotice="Checkpoint sa nedá obnoviť. Pred začatím novej hry bude potrebné potvrdenie.";
  }catch(error){
    menuLaunch.resolveSave("unknown");continueButton.hidden=true;preview.hidden=true;
    menuCheckpointNotice=error?.message||"LOKÁLNE UKLADANIE NIE JE DOSTUPNÉ.";
  }finally{menuCheckpointReady=true;syncPredatorLaunchReadiness();menuCinematic?.invalidate();}
}
void refreshMenuCheckpoint();

function syncMenuAudio(){
  menuAudioButton.setAttribute("aria-pressed",String(menuSoundRequested));
  menuAudioButton.textContent=t(menuSoundRequested?"◉ ATMOSFÉRA ZAPNUTÁ":"◉ ZAPNÚŤ ATMOSFÉRU");
}
menuAudioButton.addEventListener("click",async()=>{
  if(rendererRecovery&&!rendererRecovery.canAdvance())return;
  if(sceneStarted||menuLaunch.state.launching)return;
  menuSoundRequested=!menuSoundRequested;syncMenuAudio();
  menuAudioButton.disabled=true;
  try{
    if(menuSoundRequested){
      const started=await audioEngine.start();
      if(!started){menuSoundRequested=false;syncMenuAudio();}
      else if(!sceneStarted&&!document.hidden)audioEngine.playInspectDevice("radio",.55);
    }else await audioEngine.setPaused(true);
  }finally{menuAudioButton.disabled=false;}
});
document.addEventListener("visibilitychange",()=>{
  if(sceneStarted||!menuSoundRequested||rendererRecovery&&!rendererRecovery.canAdvance())return;
  if(document.hidden)void audioEngine.setPaused(true);else void audioEngine.start();
});

controlSettingsController.bind();
const interfaceLocale=attachStaticInterfaceLocale(gameRoot,localeStore);
const languagePicker=document.querySelector("#interface-language");
languagePicker.value=localeStore.language;
function applyInterfaceLocale(){
  interfaceLocale.apply();soundCaptionHud.refresh();
  fieldStationArt.setLanguage(localeStore.language);
  // Exact authored translations are used for known story passages. Newly
  // edited or untranslated passages retain their original Slovak and lang.
  document.documentElement.lang=localeStore.language;
  journalOverlay.setAttribute("lang",localeStore.language);evidenceArchiveList.setAttribute("lang",localeStore.language);
  intro.querySelector(".intro__description").textContent=t(CAMPAIGN_INTRO);
  renderObjectiveGuidance(questManager.getSnapshot());refreshStoneButton();setCrouching(crouching);updateBatteryHud();syncMenuAudio();
  audioToggle.textContent=t(audioMuted?"ZVUK: VYPNUTÝ":"ZVUK: ZAPNUTÝ");
  if(menuDialogKind)menuDialogTitle.textContent=t(({settings:"NASTAVENIA",credits:"KREDITY",confirm:"NOVÁ HRA",return:"HLAVNÉ MENU"})[menuDialogKind]);
}
languagePicker.addEventListener("change",()=>{if(localeStore.set(languagePicker.value)){applyInterfaceLocale();if(!sceneStarted)void refreshMenuCheckpoint();}});
if(localeStore.language==="en")applyInterfaceLocale();

const trainingNote=document.querySelector("#training-note");
const trainingTip=document.querySelector("#training-tip");
document.querySelector("#training-dismiss").addEventListener("click",()=>{
  controlSettings.trainingTips=false;controlSettingsController.syncUi();controlSettingsController.save();trainingNote.hidden=true;
});
function updateTraining(active){
  trainingCoach.observe({active,position:camera.position,yaw:camera.rotation.y,torch:flashlightOn,crouched:crouching,interacted:notebookCollected});
  const hint=t(trainingCoach.hint({enabled:controlSettings.trainingTips,mode:gamepadInput.connected?"gamepad":isTouchDevice?"touch":"desktop",leftHanded:controlSettings.leftHanded}));
  if(trainingTip.textContent!==hint)trainingTip.textContent=hint;
  if(trainingNote.hidden!==!hint)trainingNote.hidden=!hint;
}
settingsButton.addEventListener("click", () => {
  settingsPanel.hidden = !settingsPanel.hidden;
  settingsButton.setAttribute("aria-expanded", String(!settingsPanel.hidden));
  if (!settingsPanel.hidden) document.querySelector("#look-sensitivity").focus();
});

resumeButton.addEventListener("click", () => {
  if(rendererRecovery&&!rendererRecovery.canAdvance())return;
  if (coopSessionSuspended||orientationOverlay?.hidden===false) return;
  pauseCheckpointStatus.textContent = t("");
  settingsPanel.hidden = true;
  settingsButton.setAttribute("aria-expanded", "false");
  audioEngine.setPaused(false);
  if(gamepadMode&&!gamepadInput.connected)gamepadMode=false;
  if (freeControlMode()) {
    activateFreeControls();
    statusLabel.textContent = t("V LESE / PRESKÚMAVANIE");
  } else controls.lock();
});

function activateFreeControls(){
  // Orientation may change while Android resolves fullscreen or IndexedDB.
  if(isTouchDevice&&window.matchMedia("(orientation: portrait)").matches){
    updateOrientationHint();pauseGame({preserveJournal:true});return;
  }
  touchPlaying=true;pauseMenu.hidden=true;
  document.body.classList.add("is-playing");
  if(isTouchDevice){
    mobileControls.classList.add("is-visible");
    document.body.classList.add("is-touch-playing");
  }
}
function captureTouchPointer(element,id){try{element.setPointerCapture(id);}catch{}}
function releaseCapturedPointer(element,id){if(id===null)return;try{if(element.hasPointerCapture(id))element.releasePointerCapture(id);}catch{}}

function releaseAllTouchInputs() {
  const pointerOwners=[[interactionButton,contextFinger?.id],[flashlightButton,torchFinger],[joystick,joystickPointerId],[mobileLook,lookPointerId],[sprintButton,touchSprint.pointer],[jumpButton,touchJump.pointer],[crouchButton,touchCrouchPointer]];
  contextFinger=null;torchFinger=null;joystickPointerId=null;lookPointerId=null;touchCrouchPointer=null;
  joystickX=0;joystickY=0;touchSprint.reset();touchJump.reset();pendingTouchJump=null;gamepadJump=false;
  if(touchCrouchHeld&&!activeHiding){setCrouching(touchCrouchPrior);}
  touchCrouchHeld=false;
  for(const [element,id] of pointerOwners)releaseCapturedPointer(element,id);
  sprintButton.classList.remove("is-pressed");
  sprintButton.setAttribute("aria-pressed","false");
  jumpButton.classList.remove("is-pressed");
  jumpButton.setAttribute("aria-pressed","false");
  joystickThumb.style.transform = "translate(0, 0)";
}

function pauseGame(options={}) {
  if (!sceneStarted) return;
  consumableSystem.cancel("paused");
  // An OS/browser interruption is not the player's explicit decision to
  // finish a document. Keep it above the pause menu until they close it.
  if (journalOpen&&!options.preserveJournal) closeJournal();
  if (freeControlMode()) {
    settingsPanel.hidden = true;
    settingsButton.setAttribute("aria-expanded", "false");
    audioEngine.setPaused(true);
    touchPlaying = false;
    releaseAllTouchInputs();
    pressedKeys.clear();
    mobileControls.classList.remove("is-visible");
    document.body.classList.remove("is-playing", "is-touch-playing");
    pauseMenu.hidden = false;
    statusLabel.textContent = t("PAUZA / LES ČAKÁ");
  } else if (controls.isLocked) {
    controls.unlock();
  }
}

pauseButton.addEventListener("click", pauseGame);

// Block 21 — pause safely when the browser or app leaves the foreground.
// The game never resumes automatically: the player must explicitly tap Resume.
function pauseForAppInterruption() {
  if(audioEngine.previewNarration)audioEngine.stopNarration();
  if (!sceneStarted || entityCaught) return;
  if (!touchPlaying && !controls.isLocked) return;
  pauseGame({preserveJournal:true});
}

document.addEventListener("visibilitychange", () => {
  if (document.hidden) pauseForAppInterruption();
});
window.addEventListener("blur", pauseForAppInterruption);
window.addEventListener("pagehide", pauseForAppInterruption);

audioToggle.addEventListener("click", () => {
  audioMuted = !audioMuted;
  audioEngine.setMuted(audioMuted);
  audioToggle.textContent = t(audioMuted ? "ZVUK: VYPNUTÝ" : "ZVUK: ZAPNUTÝ");
  audioToggle.setAttribute("aria-label", t(audioMuted ? "Zapnúť zvuk" : "Vypnúť zvuk"));
});

if (isTouchDevice) {
  mobileControls.classList.add("is-touch-device");
  mobileLook.addEventListener("pointerdown", (event) => {
    if (!touchPlaying || lookPointerId !== null) return;
    event.preventDefault();
    lookPointerId = event.pointerId;
    lookLastX = event.clientX;
    lookLastY = event.clientY;
    captureTouchPointer(mobileLook,event.pointerId);
  });
  const dragCamera = (event) => {
    if (event.pointerId !== lookPointerId || !touchPlaying) return;
    const dx = event.clientX - lookLastX;
    const dy = event.clientY - lookLastY;
    lookLastX = event.clientX;
    lookLastY = event.clientY;
    camera.rotation.order = "YXZ";
    camera.rotation.y -= dx * 0.0042 * controlSettings.lookSensitivity;
    const verticalDirection = controlSettings.invertLookY ? 1 : -1;
    camera.rotation.x = THREE.MathUtils.clamp(camera.rotation.x + dy * 0.0035 * controlSettings.lookSensitivity * verticalDirection, -1.35, 1.35);
  };
  mobileLook.addEventListener("pointermove",dragCamera);
  const releaseLook = (event) => {
    if (event.pointerId === lookPointerId) lookPointerId = null;
  };
  mobileLook.addEventListener("pointerup", releaseLook);
  mobileLook.addEventListener("pointercancel", releaseLook);
  mobileLook.addEventListener("lostpointercapture", releaseLook);

  joystick.addEventListener("pointerdown", (event) => {
    if (!touchPlaying || joystickPointerId !== null) return;
    event.preventDefault();
    joystickPointerId = event.pointerId;
    captureTouchPointer(joystick,event.pointerId);
    updateJoystick(event);
  });
  joystick.addEventListener("pointermove", (event) => {
    if (event.pointerId === joystickPointerId) updateJoystick(event);
  });
  const releaseJoystick = (event) => {
    if (event.pointerId !== joystickPointerId) return;
    joystickPointerId = null;
    joystickX = 0;
    joystickY = 0;
    joystickThumb.style.transform = "translate(0, 0)";
  };
  joystick.addEventListener("pointerup", releaseJoystick);
  joystick.addEventListener("pointercancel", releaseJoystick);
  joystick.addEventListener("lostpointercapture", releaseJoystick);

  function updateJoystick(event) {
    const rect = joystick.getBoundingClientRect();
    const radius = rect.width * 0.34;
    const dx = event.clientX - (rect.left + rect.width / 2);
    const dy = event.clientY - (rect.top + rect.height / 2);
    const length = Math.hypot(dx, dy);
    const scale = length > radius ? radius / length : 1;
    const limitedX = dx * scale;
    const limitedY = dy * scale;
    const response=radialInput(limitedX/radius,limitedY/radius,controlSettings.joystickDeadzone);
    joystickX=response.x;joystickY=response.y;
    joystickThumb.style.transform = `translate(${limitedX}px, ${limitedY}px)`;
  }

  // A held sprint/jump/crouch finger can steer after a deliberate drag.
  // A separate camera finger always retains ownership. Pointer capture
  // stays on the button, so a slide cannot cancel the held action.
  function allowActionLook(button,owner){
    let origin=null;
    button.addEventListener("pointerdown",e=>{
      if(e.pointerType==="touch"&&owner()===e.pointerId)origin={id:e.pointerId,x:e.clientX,y:e.clientY};
    });
    button.addEventListener("pointermove",e=>{
      if(!origin||origin.id!==e.pointerId||owner()!==e.pointerId||!touchPlaying)return;
      if(lookPointerId===null){
        if(Math.hypot(e.clientX-origin.x,e.clientY-origin.y)<9)return;
        lookPointerId=e.pointerId;lookLastX=origin.x;lookLastY=origin.y;
      }
      if(lookPointerId===e.pointerId)dragCamera(e);
      else {origin.x=e.clientX;origin.y=e.clientY;}
    });
    for(const type of ["pointerup","pointercancel","lostpointercapture"])button.addEventListener(type,e=>{
      if(e.pointerId===origin?.id){origin=null;releaseLook(e);}
    });
  }
  function bindTouchAction(button,action,mode){
    const refresh=()=>{
      button.classList.toggle("is-pressed",action.active);
      button.setAttribute("aria-pressed",String(action.active));
    };
    button.addEventListener("pointerdown",event=>{
      event.preventDefault();event.stopPropagation();
      if(!touchPlaying||button.disabled||!action.press(event.pointerId,mode()))return;
      if(action===touchJump)pendingTouchJump=event.pointerId;
      captureTouchPointer(button,event.pointerId);refresh();
    });
    for(const type of ["pointerup","pointercancel","lostpointercapture"]){
      button.addEventListener(type,event=>{
        if(action.release(event.pointerId,type!=="pointerup")){
          // A normal up is followed by lostpointercapture. At that point
          // release() is false and the short tap must stay queued.
          if(action===touchJump&&type!=="pointerup"&&pendingTouchJump===event.pointerId)pendingTouchJump=null;
          refresh();
        }
      });
    }
  }
  bindTouchAction(sprintButton,touchSprint,()=>controlSettings.sprintMode);
  bindTouchAction(jumpButton,touchJump,()=>"hold");
  // Sliding from the interaction target steers without using the object.
  // Multi-touch does not reliably synthesize click on Android.

  interactionButton.addEventListener("pointerdown",e=>{
    if(e.pointerType!=="touch"||!touchPlaying||contextFinger||interactionButton.disabled)return;
    e.preventDefault();
    contextFinger={id:e.pointerId,x:e.clientX,y:e.clientY,target:interactionSystem.getCurrent()?.id,drag:false};
    captureTouchPointer(interactionButton,e.pointerId);
  });
  interactionButton.addEventListener("pointermove",e=>{
    if(contextFinger?.id===e.pointerId&&Math.hypot(contextFinger.x-e.clientX,contextFinger.y-e.clientY)>=9)contextFinger.drag=true;
  });
  allowActionLook(interactionButton,()=>contextFinger?.id);
  for(const type of ["pointerup","pointercancel","lostpointercapture"])interactionButton.addEventListener(type,e=>{
    if(contextFinger?.id!==e.pointerId)return;
    const finger=contextFinger;contextFinger=null;
    suppressTouchClickUntil=performance.now()+600;
    if(type==="pointerup"&&touchPlaying&&!finger.drag&&Math.hypot(finger.x-e.clientX,finger.y-e.clientY)<9&&
        finger.target&&interactionSystem.getCurrent()?.id===finger.target)interactionSystem.interact();
  });
  window.addEventListener("blur",()=>{contextFinger=null;});

  flashlightButton.addEventListener("pointerdown",e=>{if(e.pointerType==="touch")torchFinger=e.pointerId;});
  allowActionLook(flashlightButton,()=>torchFinger);
  for(const type of ["pointerup","pointercancel","lostpointercapture"])flashlightButton.addEventListener(type,e=>{
    if(e.pointerId===torchFinger)torchFinger=null;
  });
  allowActionLook(sprintButton,()=>touchSprint.pointer);
  allowActionLook(jumpButton,()=>touchJump.pointer);
  allowActionLook(crouchButton,()=>touchCrouchPointer);

  // Do not leave a virtual button stuck when Android interrupts the page.
  window.addEventListener("blur", releaseAllTouchInputs);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) releaseAllTouchInputs();
  });
}

function updateOrientationHint() {
  if (!orientationOverlay) return;
  const blocked=isTouchDevice&&window.matchMedia("(orientation: portrait)").matches;
  const entering=blocked&&orientationOverlay.hidden;
  orientationOverlay.hidden=!blocked;
  // A portrait rotation is an interruption, never an unseen live solo
  // encounter. Preserve any open document; do not mark it read on rotation.
  if(entering&&sceneStarted&&!entityCaught){
    releaseAllTouchInputs();pressedKeys.clear();
    if(!journalOpen&&!inventoryOpen&&!evidenceArchiveOpen&&(touchPlaying||controls.isLocked))
      pauseForAppInterruption();
  }
  orientationOverlay.querySelector("[data-orientation-solo]").hidden=!(blocked&&sceneStarted&&!coopConnected);
  orientationOverlay.querySelector("[data-orientation-coop]").hidden=!(blocked&&sceneStarted&&coopConnected);
}

updateOrientationHint();
window.addEventListener("resize", updateOrientationHint);
window.addEventListener("orientationchange", updateOrientationHint);

document.addEventListener("visibilitychange", () => {
  if (!document.hidden) coopController?.resume?.();
});

function updateGamepad(delta){
  const wasConnected=gamepadInput.connected;
  try {gamepadInput=readGamepad(navigator.getGamepads?.()||[],controlSettings.gamepadDeadzone);}
  catch {gamepadInput=readGamepad([]);}
  const {connected,edge,look}=gamepadInput;
  if(!connected){
    if(wasConnected&&gamepadMode&&touchPlaying){pauseGame({preserveJournal:true});gamepadMode=false;statusLabel.textContent=t("GAMEPAD ODPOJENÝ / PAUZA");}
    return;
  }
  if(document.hidden||orientationOverlay?.hidden===false)return;
  if(rendererRecovery&&!rendererRecovery.canAdvance()){
    const nodes=[...errorMessage.querySelectorAll("button")].filter(n=>!n.hidden&&!n.disabled);
    if(nodes.length&&(edge.up||edge.down||edge.left||edge.right)){
      const index=nodes.indexOf(document.activeElement);
      nodes[index<0?0:(index+(edge.up||edge.left?-1:1)+nodes.length)%nodes.length].focus();
    }else if(edge.jump&&nodes.includes(document.activeElement))document.activeElement.click();
    return;
  }
  const active=sceneStarted&&(touchPlaying||controls.isLocked)&&pauseMenu.hidden&&!entityCaught&&!journalOpen&&!inventoryOpen&&!evidenceArchiveOpen&&!coopSessionSuspended;
  if(active){
    camera.rotation.order="YXZ";
    camera.rotation.y-=look.x*2.7*delta*controlSettings.lookSensitivity;
    camera.rotation.x=THREE.MathUtils.clamp(camera.rotation.x+look.y*2.3*delta*controlSettings.lookSensitivity*(controlSettings.invertLookY?1:-1),-1.35,1.35);
    if(edge.pause){pauseGame();return;}
    if(edge.jump)gamepadJump=true;
    if(edge.interact){
      if(!revivePrompt.hidden)reviveButton.click();
      else interactionSystem.interact();
    }
    if(edge.crouch)toggleCrouch();
    if(edge.light)toggleFlashlight();
    if(edge.stone)handleLocalStoneThrow();
    return;
  }
  const overlays=[menuDialog,coopOverlay,journalOverlay,inventoryOverlay,evidenceArchiveOverlay,deathOverlay,pauseMenu,intro];
  const panel=overlays.find(el=>!el.hidden&&(el!==intro||!sceneStarted)&&!el.inert);
  if(!panel)return;
  const nodes=[...panel.querySelectorAll("button,input,select,textarea,a[href],summary")].filter(n=>!n.disabled&&n.getClientRects().length&&(!n.closest("details:not([open])")||n.tagName==="SUMMARY"));
  if(!nodes.length)return;
  let index=nodes.indexOf(document.activeElement);
  if(edge.up||edge.down){
    index=index<0?0:(index+(edge.down?1:-1)+nodes.length)%nodes.length;
    nodes[index].focus();return;
  }
  const focused=nodes[index];
  if((edge.left||edge.right)&&focused?.type==="range"){
    if(edge.right)focused.stepUp();else focused.stepDown();
    focused.dispatchEvent(new Event("input",{bubbles:true}));return;
  }
  if((edge.left||edge.right)&&focused?.tagName==="SELECT"){
    const next=focused.selectedIndex+(edge.right?1:-1);
    focused.selectedIndex=Math.max(0,Math.min(focused.options.length-1,next));
    focused.dispatchEvent(new Event("change",{bubbles:true}));return;
  }
  if(edge.jump){
    if(index<0){nodes[0].focus();return;}
    if(!isTouchDevice&&(focused===enterButton||focused===continueButton||focused===resumeButton||focused===coopStartButton||focused===document.querySelector("#confirm-new-game-button")))gamepadMode=true;
    focused.click();return;
  }
  if(edge.crouch||edge.pause){
    if(panel===menuDialog)closeTitleDialog();
    else if(panel===coopOverlay)closeCoopLobby();
    else if(panel===journalOverlay)closeJournal();
    else if(panel===inventoryOverlay)closeInventory();
    else if(panel===evidenceArchiveOverlay)evidenceArchiveCloseButton.click();
    else if(panel===pauseMenu&&!coopSessionSuspended){if(!isTouchDevice)gamepadMode=true;resumeButton.click();}
  }
}
function onResize() {
  const width = window.innerWidth;
  const height = window.innerHeight;

  camera.aspect = width / height;
  camera.updateProjectionMatrix();

  graphicsSettings.apply();
  renderer.setSize(width, height);
  menuCinematic?.invalidate();
}

window.addEventListener("resize", onResize);

// Block 22 — opt-in local performance diagnostics. Enable with ?debug=perf.
const performanceDebug = new URLSearchParams(window.location.search).get("debug") === "perf";
const performanceProfiler=performanceDebug?createPerformanceProfiler():null;
const gpuDiagnostics=performanceDebug&&new URLSearchParams(location.search).get("stages")==="1";
let performanceGpu=gpuDiagnostics?createGpuFrameTimer(renderer.getContext()):null;
const performanceBackend=performanceDebug?renderBackendEvidence(renderer.getContext()):null;
const renderSampleCount=performanceDebug?renderer.getContext().getParameter(renderer.getContext().SAMPLES):null;
const performanceBuild=buildLabel(intro?.querySelector(".intro__note")?.textContent);
let performancePixelRatio=null,performanceViewport=null,performanceCinematic=null;
let performanceLastUiAt=-Infinity,performanceLastHeapAt=-Infinity;
function performanceReport(){
  performanceGpu?.poll();
  return {
    gpu:performanceGpu?.snapshot()??null,
    waterReflection:valley.waterReflectionState(),rainSurface:valley.rainVisualState(),
    build:performanceBuild,
    rendererBackend:performanceBackend,
    msaaSamples:Number.isFinite(renderSampleCount)?renderSampleCount:null,
    edgeAA:edgeAA?.snapshot()??null,
    frameCap:frameCap.snapshot(),
    // This profile measures a browser only. A mobile viewport/touch profile
    // does not establish a real Android hardware run.
    deviceEvidence:navigator.webdriver===true?"browser-automation":"browser-physical-device-unverified",
    touchProfile:isTouchDevice,
    viewport:performanceViewport,pixelRatio:performancePixelRatio,
    shaderPrograms:renderer.info.programs?.length??null,
    graphics:graphicsSettings.get(),softSpotlight,heightFog,localLightFastPath,staticPropDrawsSaved,cinematic:performanceCinematic, architectureTextures:scannedArchitectureStats(),
    ...performanceProfiler.snapshot(),
  };
}
const performanceView=performanceDebug?mountPerformanceDebug({
  root:gameRoot,pausePanel:pauseMenu.querySelector(".pause-menu__panel"),
  getReport:performanceReport,
}):null;
function pausePerformance(){
  performanceProfiler?.pause();
  performanceView?.setActive(false);
}
function gameplayFrameActive(){
  return sceneStarted&&(touchPlaying||controls.isLocked)&&!document.hidden&&!entityCaught
    &&!coopSessionSuspended&&pauseMenu.hidden&&!journalOpen&&!inventoryOpen&&!evidenceArchiveOpen
    &&orientationOverlay?.hidden!==false;
}
if(performanceDebug){
  // Reset once before the top-level render so nested reflector passes are
  // included exactly once. Counters are read only after render completes.
  renderer.info.autoReset=false;
  document.addEventListener("visibilitychange",()=>{if(document.hidden)pausePerformance();});
  window.addEventListener("blur",pausePerformance);
  window.addEventListener("pagehide",pausePerformance);
}


const entityDebug = entityLabMode;
if (entityDebug) {
  const panel = document.createElement("div");
  panel.style.cssText = "position:fixed;top:8px;left:8px;z-index:9999;background:#101812ee;color:white;padding:8px;border:1px solid #769780;border-radius:8px;font:12px system-ui;max-width:230px;max-height:calc(100dvh - 16px);overflow-y:auto;pointer-events:auto";
  const label = document.createElement("div");
  label.textContent = "PREDATOR LAB / 09 · SOLO RAM";
  coopOpenButton.disabled=true;
  coopOpenButton.title="Testovacie scény sú izolované od reálneho CO-OP.";
  panel.append(label);
  const output = document.createElement("div");
  output.textContent = t("Spusti novú sólo hru.");
  let scenario = "";
  let observedWindup = false;
  let observedStrike = false;
  let initialDistance = 0;
  const initialLabSnapshot=structuredClone({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()});
  const labGuide=document.createElement("p");labGuide.style.cssText="color:#c6e7c7;line-height:1.35;margin:5px 0 9px";
  labGuide.textContent=t("Izolované sólo testy. Po obnovení stránky sa RAM stav zahodí; herné uloženia ostanú nedotknuté.");
  panel.append(labGuide);
  function restoreLab(snapshot){
    releaseAllTouchInputs();pressedKeys.clear();consumableSystem.cancel("debug-reset");
    journalOpen=false;journalOverlay.hidden=true;inventoryOpen=false;inventoryOverlay.hidden=true;
    evidenceArchiveOpen=false;evidenceArchiveOverlay.hidden=true;deathOverlay.hidden=true;
    setCrouching(false,true);stanceEyeHeight=PLAYER_EYE_HEIGHT;
    if(!applyCheckpoint(structuredClone(snapshot)))return false;
    verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;
    if(isTouchDevice){touchPlaying=true;pauseMenu.hidden=true;mobileControls.classList.add("is-visible");document.body.classList.add("is-playing","is-touch-playing");void audioEngine.setPaused(false);}
    storyPreview=null;scenario="";observedWindup=observedStrike=false;return true;
  }
  function labPosition(x,z,viewX=x,viewZ=z-2){
    if(isBlocked(x,z)&&!safePredatorRefuge(x,z))return false;
    camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(viewX,camera.position.y,viewZ);
    verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;return true;
  }
  async function runFaultLab(id){
    if(!sceneStarted||coopConnected||coopSessionSuspended){output.textContent=t("Najprv spusti izolovanú sólo hru.");return false;}
    const snapshot=()=>structuredClone({world:createWorldSaveSnapshot(),player:createPlayerSaveSnapshot()});
    if(id==="save"){
      const state=snapshot();if(!validateCheckpoint(state)||activeHiding||entityCaught){output.textContent=t("Najprv opusti úkryt alebo obnov platný stav.");return false;}
      await saveSystem.save(state);return true;
    }
    if(id==="restore"){
      const state=await saveSystem.load({validate:validateCheckpoint});
      if(!state||!restoreLab(state)){output.textContent=t("Najprv ulož platný testovací stav.");return false;}return true;
    }
    if(id==="pause") {pauseGame();return true;}
    if(!restoreLab(initialLabSnapshot)){output.textContent=t("Čistý testovací stav sa nepodarilo obnoviť.");return false;}
    if(id==="fresh")return true;
    if(id==="village")return labPosition(village.x,village.z+4.2,village.x,village.z);
    if(id==="lumen"){
      const link=createPassageLinks({sites,cave:caveState,bunker:bunkerState}).find(l=>l.id==="lumen-facility"&&l.inbound);
      if(!link)return false;
      const point=[[0,0],[0,1],[0,-1],[1,0],[-1,0]].map(([x,z])=>({x:link.from.x+x,z:link.from.z+z})).find(p=>!isBlocked(p.x,p.z));
      return Boolean(point&&labPosition(point.x,point.z,link.from.x,link.from.z));
    }
    if(id==="refuge"){
      if(!labPosition(tower.x,tower.z,tower.x,tower.z+4))return false;
      const ground=[[0,4.3],[0,-5],[5,0],[-5,0]].map(([x,z])=>({x:tower.x+x,z:tower.z+z})).find(p=>!isEntityBlocked(p.x,p.z));
      if(ground){entityGroup.position.set(ground.x,floorAt(ground.x,ground.z),ground.z);entityGroup.rotation.y=0;}
      return Boolean(ground);
    }
    if(id==="hide"){
      const spot=hideSpots.find(s=>s.id.includes("podhorie"));
      if(!spot||!labPosition(spot.entry.x,spot.entry.z,spot.x,spot.z))return false;
      const ground=[[0,4.3],[0,5.1],[4.6,4.3]].map(([x,z])=>({x:village.x+x,z:village.z+z})).find(p=>!isEntityBlocked(p.x,p.z));
      if(ground)entityGroup.position.set(ground.x,floorAt(ground.x,ground.z),ground.z);
      setCrouching(true,true);setFlashlightEnabled(false);return Boolean(ground);
    }
    if(id==="interrupted"){
      // Explicit legacy fault injection; not a normal gameplay save.
      launch("Útok spredu",1.3,false);
      const state=snapshot();state.world.story.entityAI={state:'attacking',stateTime:.4,lostTargetTime:0};
      return restoreLab(state)&&entityAI.getSnapshot().state==="retreating"&&entityAttackSequence.getSnapshot().phase==="idle";
    }
    return false;
  }
  for(const item of LAB_SCENARIOS){
    const button=document.createElement("button");button.type="button";button.dataset.labScenario=item.id;button.textContent=t(item.label);
    button.style.cssText="display:block;width:100%;margin:4px 0;padding:7px;color:white;background:#253c2e;border:1px solid #769780;border-radius:4px";
    button.addEventListener("pointerdown",event=>event.stopPropagation());
    button.addEventListener("click",async event=>{
      event.stopPropagation();button.disabled=true;
      labGuide.textContent=t(item.steps)+" "+t("Očakávanie:")+" "+t(item.expected);
      try{if(await runFaultLab(item.id)){output.textContent=t("SCENÁR PRIPRAVENÝ")+" · "+t(item.label);}
      else output.textContent=t("SCENÁR NEDOSTUPNÝ")+" · "+t(item.label)+". "+output.textContent;}
      catch{output.textContent=t("TESTOVACÍ SCENÁR SA NEPODARILO OBNOVIŤ.");}
      finally{button.disabled=false;}
    });panel.append(button);
  }
  function launch(name, distance, behind, cabinDoor = null) {
    if (!sceneStarted || coopConnected || !touchPlaying && !controls.isLocked) {
      output.textContent = "Najprv spusti sólo hru a pokračuj z pauzy.";
      return;
    }
    let x = camera.position.x, z = camera.position.z;
    setCrouching(false,true);
    const coverScenario=name==="Krytie: stoj"||name==="Krytie: skrčenie";
    const tinScenario=name==="Páska 01 · hodiť na veko";
    const breachScenario=name==="Dielňa · skúška závory";
    const stoneScenario=name==="Odlákanie kameňom"||tinScenario;
    const provocationScenario=name==="Priblíženie k ustupujúcej entite";
    const pounceScenario=name==="Predátor: výpad skokom";
    const lightScenario=name==="Predátor: reakcia na baterku";
    const searchScenario=name==="Predátor: čuchanie a stopa";
    const denScenario=name==="Predátor: brloh a ústup";
    const windowScenario=name==="Predátor: pri okne chaty";
    const forward = camera.getWorldDirection(new THREE.Vector3()).setY(0).normalize();
    const sign = behind ? -1 : 1;
    let ex = x + forward.x * distance * sign, ez = z + forward.z * distance * sign;
    if(pounceScenario||lightScenario||searchScenario){
      x=0;z=11;ex=0;ez=4;
      if(searchScenario){ex=2;ez=6.5;}
      distance=Math.hypot(ex-x,ez-z);
      camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(ex,camera.position.y,ez);
      verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;
      releaseAllTouchInputs();pressedKeys.clear();setFlashlightEnabled(lightScenario);
    }
    if(denScenario){
      const den=predatorDens[0];
      if(!den){output.textContent="Voľný brloh sa nenašiel.";return;}
      ex=den.x;ez=den.z;
      const approach=[[0,6],[0,-6],[6,0],[-6,0]].map(([u,v])=>({x:ex+u,z:ez+v}))
        .find(p=>!isBlocked(p.x,p.z)&&hasLineOfSightXZ(ex,ez,p.x,p.z));
      if(!approach){output.textContent="Voľná cesta k brlohu sa nenašla.";return;}
      x=approach.x;z=approach.z;distance=Math.hypot(ex-x,ez-z);
      camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(ex,camera.position.y,ez);
      verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;
      releaseAllTouchInputs();pressedKeys.clear();setFlashlightEnabled(false);
    }
    if(name==="Prirodzená hliadka"){
      x=0;z=11;ex=0;ez=7;distance=4;
      camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(ex,camera.position.y,ez);
      verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;
      releaseAllTouchInputs();pressedKeys.clear();
    }
    if(provocationScenario){
      x=0;z=11;ex=0;ez=7;distance=4;
      camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(ex,camera.position.y,ez);
      verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;
      releaseAllTouchInputs();pressedKeys.clear();setCrouching(false,true);
    }
    if(stoneScenario){
      x=0;z=11;ex=2;ez=6.5;distance=Math.hypot(ex-x,ez-z);
      verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;
      camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(x,camera.position.y,z-9);
      setCrouching(true,true);setFlashlightEnabled(false);releaseAllTouchInputs();pressedKeys.clear();
      confirmedThrows.clear();stoneAuthority.restore({revision:0,remaining:[3,3]});clearStoneFlights();localStoneCooldown=0;refreshStoneButton();
    }
    if(tinScenario||breachScenario){
      if(!entityLabMode)return;
      if(tinScenario){
        const reel=surveyReels[0];
        x=reel.x+9;z=reel.z;ex=2;ez=z+5.4;
        camera.position.set(x,floorAt(x,z)+stanceEyeHeight,z);
        camera.lookAt(reel.x,.21,reel.z);
      }else{
        const world=persistedCoopWorldSnapshot??createCurrentCoopWorldSnapshot();
        world.doors[INTERIOR.exit]=false;world.doors[INTERIOR.barricade]=false;
        persistedCoopWorldSnapshot=world;applyWorkshopFlags(workshopFlags(),true);
        x=ex=workshopOrigin.x;z=workshopOrigin.z-.55;ez=workshopOrigin.z-4.1;
        releaseAllTouchInputs();pressedKeys.clear();setFlashlightEnabled(true);
        camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);camera.lookAt(ex,1.10,ez);
        verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;
      }
      distance=Math.hypot(ex-x,ez-z);
    }
    if(coverScenario){
      x=supplyCoverX;z=supplyCoverZ-.83;ex=supplyCoverX;ez=supplyCoverZ+3.9;
      verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;
      camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);
      setCrouching(name==="Krytie: skrčenie",true);
      setFlashlightEnabled(false);
      camera.lookAt(ex,camera.position.y,ez);releaseAllTouchInputs();pressedKeys.clear();
      distance=Math.hypot(ex-x,ez-z);
    }
    if (cabinDoor !== null) {
      x=village.x; z=village.z+1.25; ex=village.x; ez=village.z+4.3;
      setCabinDoorOpen("entry",cabinDoor);
      camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);
      camera.lookAt(ex,camera.position.y,ez);
      verticalVelocity=0; isGrounded=true;
      hasPreviousSnapshotPosition=false;
      releaseAllTouchInputs(); pressedKeys.clear();
      distance=Math.hypot(ex-x,ez-z);
    }
    if (safePredatorRefuge(x,z) || isBlocked(ex,ez) || (coverScenario&&isBlocked(x,z)) || (cabinDoor === null && !breachScenario && !coverScenario && !stoneScenario && !hasLineOfSightXZ(ex,ez,x,z))) {
      output.textContent = "Nájdi voľný priestor a skús znova.";
      return;
    }
    storyPreview=null;
    encounterPacing.reset();roamWaypoint=null;roamRetry=0;entityBlockedSeconds=retreatBlockedSeconds=0;activeHiding=null;lockerDoor.rotation.y=0;
    for(const button of [crouchButton,jumpButton,sprintButton,flashlightButton])button.disabled=false;
    healthSystem.restore({current:100,max:100});
    tracksFollowed = entitySeen = entityGone = stalkStarted = stalkSpawned = true;
    stalkFinished = entityCaught = entityHiddenForReposition = false;
    entityFeintUsed = true;
    entityAwareness = 0.9;
    entityPath = []; entityPathIndex = 0; entityPathTargetX = NaN; entityPathTargetZ = NaN;
    entityPathRetry = 0; entityPathBlocked = false;
    entityPerception.reset(); resetPredatorBehavior(); entityDirector.reset();
    if (cabinDoor !== null) entityPerception.emitNoise({x,z,loudness:1,kind:"sprint"});
    if(breachScenario)entityPerception.emitNoise({...workshopLayout[INTERIOR.power].point,...interiorNoise(INTERIOR.power)});
    if(searchScenario)entityPerception.emitNoise({x:ex-.65,z:ez,loudness:1.1,kind:"impact"});
    entityAttackSequence.cancel(); entityAttackCue.visible = false;
    entityAI.restore({state:breachScenario||searchScenario||windowScenario?"investigating":coverScenario||stoneScenario?"listening":"chasing",stateTime:0,lostTargetTime:0});
    entityGroup.position.set(ex,floorAt(ex,ez),ez);
    entityGroup.lookAt(x,entityGroup.position.y,stoneScenario||searchScenario?ez-5:z);
    entityGroup.visible = true;
    if(name==="Prirodzená hliadka"||provocationScenario||denScenario){
      encounterPacing.release(provocationScenario?30:18);
      entityAI.update(0,{enabled:true,withdraw:true});
    }
    scenario = name; observedWindup = observedStrike = false; initialDistance = distance;
  }
  for (const [name,distance,behind,cabinDoor] of [["Dielňa · skúška závory",3,false],["Páska 01 · hodiť na veko",9,false],["Útok zozadu",1.3,true],["Útok spredu",1.3,false],["Pohľad nezastaví hon",5,false],["Prirodzená hliadka",4,false],["Priblíženie k ustupujúcej entite",4,false],["Chata: zatvorené dvere",0,false,false],["Chata: otvorené dvere",0,false,true],["Krytie: stoj",0,false],["Krytie: skrčenie",0,false],["Odlákanie kameňom",0,false],["Predátor: výpad skokom",7,false],["Predátor: reakcia na baterku",7,false],["Predátor: čuchanie a stopa",5,false],["Predátor: brloh a ústup",6,false],["Predátor: pri okne chaty",0,false,false]]) {
    const button = document.createElement("button");
    button.textContent = name;
    button.style.cssText = "display:block;width:100%;margin:4px 0;padding:7px;color:white;background:#253c2e;border:1px solid #769780;border-radius:4px";
    button.addEventListener("pointerdown",event=>event.stopPropagation());
    button.addEventListener("click",event=>{event.stopPropagation();launch(name,distance,behind,cabinDoor ?? null);
      if(name==="Dielňa · skúška závory"||name==="Páska 01 · hodiť na veko")toggle.click();
    });
    panel.append(button);
  }
  const puzzleButton=document.createElement("button");
  puzzleButton.textContent="Kufrík správcu / hádanka";
  puzzleButton.style.cssText="display:block;width:100%;margin:4px 0;padding:7px;color:white;background:#253c2e;border:1px solid #769780;border-radius:4px";
  puzzleButton.addEventListener("pointerdown",event=>event.stopPropagation());
  puzzleButton.addEventListener("click",event=>{
    event.stopPropagation();
    if(!sceneStarted||coopConnected||!touchPlaying&&!controls.isLocked)return;
    releaseAllTouchInputs();pressedKeys.clear();setCrouching(false);stanceEyeHeight=PLAYER_EYE_HEIGHT;
    cabinState.restore({entryDoorOpen:true,storeroomDoorOpen:false,recordRead:false,storeroomKeyFound:false,
      toolFound:false,caseUnlatched:false,caseOpen:false,routeRead:false});
    cabinRecordRead=false;scene.add(cabinRecord);setCabinDoorVisual("entry",true);setCabinDoorVisual("storeroom",false);
    camera.position.set(village.x,floorAt(village.x,village.z+1.1)+PLAYER_EYE_HEIGHT,village.z+1.1);
    camera.lookAt(cabinRecord.position.x,cabinRecord.position.y,cabinRecord.position.z);
    verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;
    stalkFinished=true;stalkStarted=stalkSpawned=false;entityGroup.visible=false;
    entityAttackSequence.cancel();entityAttackCue.visible=false;
    entityAI.restore({state:"dormant",stateTime:0,lostTargetTime:0});
    storyPreview=null;scenario="";updateCabinPuzzleVisual(0,true);
    output.textContent="Nájdi poznámku pri rádiu a sprevádzkuj zaseknutý kufrík.";
  });
  panel.append(puzzleButton);
  const lumenDebug=document.createElement("button");
  lumenDebug.textContent="LUMEN: servisná hádanka";lumenDebug.style.cssText=puzzleButton.style.cssText;
  lumenDebug.addEventListener("pointerdown",event=>event.stopPropagation());
  lumenDebug.addEventListener("click",event=>{
    event.stopPropagation();if(!sceneStarted||coopConnected||!touchPlaying&&!controls.isLocked)return;
    activeHiding=null;lockerDoor.rotation.y=0;for(const b of [crouchButton,jumpButton,sprintButton,flashlightButton])b.disabled=false;
    releaseAllTouchInputs();pressedKeys.clear();setCrouching(false,true);setFlashlightEnabled(true);
    bunkerState.restore({keycardFound:true,bunkerRecordRead:true,labDoorOpen:true,reportRead:true,powerRestored:false});
    const world=createCurrentCoopWorldSnapshot();
    for(const flag of Object.values(LUMEN_FLAGS))delete world.doors[flag];world.doors["bunker-power"]=false;
    world.unlockedAreas=world.unlockedAreas.filter(id=>!["story-power-restored","story-last-transmission","story-mast-return","story-cabin-response","story-radio-decision"].includes(id));
    persistedCoopWorldSnapshot=world;setBunkerLabDoorVisual(true);setBunkerPowerVisual(false);bunker.remove(labReport);updateLumenArt(0,true);
    camera.position.set(-66.5,PLAYER_EYE_HEIGHT,UNDERGROUND_Z-34.2);camera.lookAt(-70,camera.position.y,UNDERGROUND_Z-34.2);
    verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;
    stalkFinished=true;stalkStarted=stalkSpawned=false;entityGroup.visible=false;entityAttackSequence.cancel();entityAttackCue.visible=false;
    storyPreview=null;scenario="";refreshCampaignObjective();output.textContent="Získaj modul M-07, zvoľ okruh a spusti panel.";
  });panel.append(lumenDebug);
  // Safe solo debug jump supports mobile inspection without console commands.
  // Normal checkpoints are disabled for the entity debug URL.
  const investigationDebug=document.createElement("button");
  investigationDebug.textContent="Pátranie: ďalšia stopa";investigationDebug.style.cssText=puzzleButton.style.cssText;
  investigationDebug.addEventListener("pointerdown",event=>event.stopPropagation());
  investigationDebug.addEventListener("click",event=>{
    event.stopPropagation();
    if(!sceneStarted||coopConnected||!touchPlaying&&!controls.isLocked)return;
    const file=investigationProgress(evidenceArchive.getSnapshot().discoveredEvidence);
    if(file.complete){output.textContent="Pátranie 4/4. Otvor archív alebo test záverečnej voľby.";return;}
    const site=investigationPositions.find(row=>row.id===file.next.id),p=site.approach;
    activeHiding=null;lockerDoor.rotation.y=0;for(const b of [crouchButton,jumpButton,sprintButton,flashlightButton])b.disabled=false;
    releaseAllTouchInputs();pressedKeys.clear();setCrouching(false,true);setFlashlightEnabled(true);
    if(site.requires){
      const world=createCurrentCoopWorldSnapshot();
      if(!world.unlockedAreas.includes(site.requires))world.unlockedAreas.push(site.requires);
      persistedCoopWorldSnapshot=world;
      bunkerState.restore({...bunkerState.getSnapshot(),keycardFound:true,labDoorOpen:true});setBunkerLabDoorVisual(true);
    }
    camera.position.set(p.x,floorAt(p.x,p.z)+PLAYER_EYE_HEIGHT,p.z);camera.lookAt(investigationArt.get(site.id).position);
    verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;
    stalkFinished=true;stalkStarted=stalkSpawned=false;entityGroup.visible=false;entityAttackSequence.cancel();entityAttackCue.visible=false;
    storyPreview=null;scenario="";output.textContent=file.next.location+" / prečítaj stopu, potom otvor ďalšiu.";
  });panel.append(investigationDebug);
  const investigationEndingDebug=document.createElement("button");
  investigationEndingDebug.textContent="Pátranie: záverečná voľba";investigationEndingDebug.style.cssText=puzzleButton.style.cssText;
  investigationEndingDebug.addEventListener("pointerdown",event=>event.stopPropagation());
  investigationEndingDebug.addEventListener("click",event=>{
    event.stopPropagation();if(!sceneStarted||coopConnected||!touchPlaying&&!controls.isLocked)return;
    if(!investigationProgress(evidenceArchive.getSnapshot().discoveredEvidence).complete){output.textContent="Najprv získaj štyri voliteľné stopy.";return;}
    const world=createCurrentCoopWorldSnapshot();
    world.unlockedAreas=world.unlockedAreas.filter(id=>!isRadioChoiceVoteId(id)&&!id.startsWith("story-radio-outcome-")&&id!=="story-radio-decision"&&id!==INVESTIGATION_FILED);
    for(const id of ["story-cabin-response","story-mast-return","story-last-transmission"])if(!world.unlockedAreas.includes(id))world.unlockedAreas.push(id);
    persistedCoopWorldSnapshot=world;setCabinRadioResponseVisual(true);setCabinRadioChoiceVisual(null);pendingCampaignEnding=null;awaitingRadioOutcome=false;endingAudioLatch.reset();
    activeHiding=null;lockerDoor.rotation.y=0;releaseAllTouchInputs();pressedKeys.clear();setCrouching(false,true);
    camera.position.set(village.x+1.1,floorAt(village.x+1.1,village.z+1.2)+PLAYER_EYE_HEIGHT,village.z+1.2);
    camera.lookAt(cabinRadioWorldPosition);verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;
    stalkFinished=true;stalkStarted=stalkSpawned=false;entityGroup.visible=false;entityAttackSequence.cancel();entityAttackCue.visible=false;
    storyPreview=null;scenario="";output.textContent="Testovací spis 4/4. Rozhodni pri rádiu a otvor archív.";
  });panel.append(investigationEndingDebug);
  const audioHeading=document.createElement("div");
  audioHeading.textContent="ZVUKOVÝ TEST";
  audioHeading.style.cssText="margin-top:8px;color:#b6c8b3;font-weight:bold";
  panel.append(audioHeading);
  for(const [name,play] of [
    ["Zvuk: kroky monštra",()=>audioEngine.playEntityStep(.85)],
    ["Zvuk: vrčanie monštra",()=>audioEngine.playEntityGrowl(.85)],
    ["Zvuk: varovanie pred útokom",()=>audioEngine.playEntityAttackTell()],
    ["Zvuk: napodobnenie hlasu",()=>predatorVoice.prepare(audioEngine).then(ok=>{if(ok)predatorVoice.play(audioEngine,5,0,true);})],
    ["Zvuk: dvere",()=>audioEngine.playCue("door")],
    ["Kroky: les",()=>audioEngine.playFootstep("forest")],
    ["Kroky: štrk",()=>audioEngine.playFootstep("trail")],
    ["Kroky: drevo",()=>audioEngine.playFootstep("wood")],
    ["Kroky: kameň",()=>audioEngine.playFootstep("cave")],
    ["Kroky: kov",()=>audioEngine.playFootstep("metal")],
    ["Kroky: skrčenie",()=>audioEngine.playFootstep("forest",false,true)],
    ["Zvuk: zápisník",()=>audioEngine.playCue("paper")],
    ["Zvuk: kľúče",()=>audioEngine.playCue("keys")],
    ["Zvuk: batoh",()=>audioEngine.playCue("bag-open")],
    ["Zvuk: baterka",()=>audioEngine.playCue("switch")],
    ["Zvuk: ošetrenie",()=>audioEngine.playCue("heal-start")],
    ["Zvuk: kovová brána",()=>audioEngine.playCue("metal-gate")],
    ["Zvuk: rádio",()=>audioEngine.playRadioPlayback()],
    ["Titulky: blízke kroky vľavo",()=>{audioEngine.entityPan=-.8;const blocked=audioEngine.entityOccluded;audioEngine.entityOccluded=false;audioEngine.playEntityStep(.85,5);audioEngine.entityOccluded=blocked;}],
    ["Titulky: tlmený rev",()=>{const blocked=audioEngine.entityOccluded;audioEngine.entityOccluded=true;audioEngine.playEntityAttackTell(5);audioEngine.entityOccluded=blocked;}],
    ["Titulky: vzdialený nepriateľ",()=>{const blocked=audioEngine.entityOccluded;audioEngine.entityOccluded=true;audioEngine.playEntityStep(.12,23);audioEngine.entityOccluded=blocked;}],
    ["Zvuk: dych hráča",()=>audioEngine.playCue("player-breath")],
    ["Priestor: spoluhráč vľavo",()=>audioEngine.playFootstep("wood",false,false,{gain:.72,pan:-.9,cutoff:10000})],
    ["Priestor: spoluhráč vpravo",()=>audioEngine.playFootstep("wood",false,false,{gain:.72,pan:.9,cutoff:10000})]
  ]){
    const button=document.createElement("button");
    button.textContent=name;button.style.cssText="display:block;width:100%;margin:4px 0;padding:7px;color:white;background:#253c2e;border:1px solid #769780;border-radius:4px";
    button.addEventListener("pointerdown",event=>event.stopPropagation());
    button.addEventListener("click",event=>{
      event.stopPropagation();
      if((audioEngine.muted||audioEngine.volume===0)&&!audioEngine.canCaption()){output.textContent="Zapni zvuk alebo titulky zvukov.";return;}
      if((audioEngine.context?.state!=="running"||!audioEngine.active)&&!audioEngine.canCaption()){output.textContent="Najprv spusti hru.";return;}
      const oldPan=audioEngine.entityPan;audioEngine.entityPan=0;
      play();audioEngine.entityPan=oldPan;
      output.textContent=name+" / "+(audioEngine.muted||audioEngine.volume===0?"titulky, bez zvuku":audioEngine.bank?.buffer?"nahrávky + foley":"procedurálna záloha");
    });panel.append(button);
  }
  const artHeading=document.createElement("div");
  artHeading.textContent="VIZUÁL PROSTREDIA";
  artHeading.style.cssText="margin-top:8px;color:#b6c8b3;font-weight:bold";
  panel.append(artHeading);
  const shadowSite=sites.find(p=>p.id==="shadow-cave"),mineSite=sites.find(p=>p.id==="mine-cavern");
  const bridgeView=bridgePoint(bridges[0],14,0),bridgeSouthView=bridgePoint(bridges[1],14,0);
  for(const [name,x,z,lookX,lookZ] of [
    ["Západný most → Jaskyňa tieňov",bridgeView.x,bridgeView.z,bridges[0].x,bridges[0].z],
    ["Južný most → Banská jaskyňa",bridgeSouthView.x,bridgeSouthView.z,bridges[1].x,bridges[1].z],
    ["Rybárska osada → mólo",FISHER_PIER.minX-2,FISHER_PIER.z-.4,FISHER_PIER.maxX,FISHER_PIER.z],
    ["Tábor 04: príchod",.8,-16.8,3.45,-28.9],
    ["Tábor 04: zásoby",10.5,-30.8,10.5,-32.8],
    ["Vstup: Jaskyňa tieňov",shadowSite.x,shadowSite.z+8,shadowSite.x,shadowSite.z],
    ["Vstup: Banská jaskyňa",mineSite.x,mineSite.z+8,mineSite.x,mineSite.z],
    ["Podzemie: minerálna žila",-21,UNDERGROUND_Z-34.2,-26,UNDERGROUND_Z-34.2],
    ["Bunker: vstup",-46,UNDERGROUND_Z-34.2,-58,UNDERGROUND_Z-34.2],
    ["Bunker: archív",-54,UNDERGROUND_Z-34.2,-56.3,UNDERGROUND_Z-37.2],
    ["LUMEN: laboratórium",-66,UNDERGROUND_Z-34.2,-74,UNDERGROUND_Z-34.2],
    ["Dielňa: predný vstup",workshopOrigin.x,workshopOrigin.z+4.4,workshopOrigin.x,workshopOrigin.z],
    ["Dielňa: poklop do pivnice",cellarHatch.x,cellarHatch.z+.45,cellarHatch.x,cellarHatch.z-.72],
    ["Pivnica: vnútorný náhľad",CELLAR.arrival.x,CELLAR.arrival.z,CELLAR.x,CELLAR.z+1.3],
    ["Povala: rebrík strážcu",atticEntry.x,atticEntry.z+.25,atticEntry.x,atticEntry.z-.6],
    ["Povala: vnútorný náhľad",ATTIC.arrival.x,ATTIC.arrival.z,ATTIC.x,ATTIC.z+1.1],
    ...hideSpots.map(s=>[s.kind==="locker"?"Úkryt: skriňa LUMEN":s.id.includes("podhorie")?"Úkryt: posteľ Podhorie":s.id.includes("workshop")?"Úkryt: ponk dielne":"Úkryt: posteľ hliadky",s.entry.x,s.entry.z,s.x,s.z]),
  ]){
    const button=document.createElement("button");
    button.textContent=name;button.style.cssText="display:block;width:100%;margin:4px 0;padding:7px;color:white;background:#253c2e;border:1px solid #769780;border-radius:4px";
    button.addEventListener("pointerdown",event=>event.stopPropagation());
    button.addEventListener("click",event=>{
      event.stopPropagation();
      if(!sceneStarted||coopConnected||!touchPlaying&&!controls.isLocked||isBlocked(x,z)){
        output.textContent="Najprv spusti novú sólo hru.";return;
      }
      releaseAllTouchInputs();pressedKeys.clear();setCrouching(false);stanceEyeHeight=PLAYER_EYE_HEIGHT;
      camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);
      camera.lookAt(lookX,camera.position.y-(name.includes("zásoby")?1.0:name.includes("most")||name.includes("mólo")?.45:z>400?.65:0),lookZ);
      verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;
      if(!/^(Dielňa|Pivnica|Povala|Úkryt: ponk)/.test(name)){
        stalkFinished=true;stalkStarted=stalkSpawned=false;entityGroup.visible=false;
        entityAttackSequence.cancel();entityAttackCue.visible=false;
        entityAI.restore({state:"dormant",stateTime:0,lostTargetTime:0});
        audioEngine.updateEntityStalking(22,false,.1);
      }
      scenario="";storyPreview=null;setFlashlightEnabled(true);
      output.textContent=name+" / náhľad bez zmeny príbehu";
    });
    panel.append(button);
  }
  const storyHeading=document.createElement("div");
  storyHeading.textContent="PRÍBEHOVÉ UDALOSTI";
  storyHeading.style.cssText="margin-top:8px;color:#b6c8b3;font-weight:bold";
  panel.append(storyHeading);
  for(const [name,id,x,z,lookX,lookZ] of [
    ["Klopanie v chate","cabin-knock",village.x+1.1,village.z+.75,village.x,village.z+2.45],
    ["Kroky v jaskyni","cave-steps",-32.2,UNDERGROUND_Z-34.2,-17.2,UNDERGROUND_Z-34.2],
    ["Výpadok LUMEN","lumen-sag",-74,UNDERGROUND_Z-34.2,-72,UNDERGROUND_Z-34.2],
    ["Rádiový šum pri veži","mast-static",tower.x+6,tower.z-1,tower.x+6,tower.z-4],
  ]){
    const button=document.createElement("button");
    button.textContent=name;
    button.style.cssText="display:block;width:100%;margin:4px 0;padding:7px;color:white;background:#253c2e;border:1px solid #769780;border-radius:4px";
    button.addEventListener("pointerdown",event=>event.stopPropagation());
    button.addEventListener("click",event=>{
      event.stopPropagation();
      if(!sceneStarted||coopConnected||!touchPlaying&&!controls.isLocked||isBlocked(x,z)){
        output.textContent="Najprv spusti novú sólo hru.";return;
      }
      // Isolated presentation preview; no quest flags, doors, pickups or health edits.
      activeHiding=null;lockerDoor.rotation.y=0;
      for(const button of [crouchButton,jumpButton,sprintButton,flashlightButton])button.disabled=false;
      releaseAllTouchInputs();pressedKeys.clear();
      setCrouching(false);stanceEyeHeight=PLAYER_EYE_HEIGHT;
      camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);
      camera.lookAt(lookX,camera.position.y+(id==="mast-static"?3:id==="lumen-sag"?1:0),lookZ);
      verticalVelocity=0;isGrounded=true;hasPreviousSnapshotPosition=false;
      stalkFinished=true;stalkStarted=stalkSpawned=false;entityGroup.visible=false;
      entityAttackSequence.cancel();entityAttackCue.visible=false;
      entityAI.restore({state:"dormant",stateTime:0,lostTargetTime:0});
      audioEngine.updateEntityStalking(22,false,.1);
      scenario="";storyPreview={id,elapsed:0};
      output.textContent=name+" / náhľad bez zmeny príbehu";
    });
    panel.append(button);
  }
  panel.append(output);
  const close = document.createElement("button");
  close.textContent = "Ukončiť lab";
  close.onclick = () => { window.location.href = window.location.pathname; };
  panel.append(close);
  const toggle = document.createElement("button");
  toggle.className = "entity-debug-toggle";
  toggle.textContent = "DEBUG";
  toggle.style.cssText = "position:fixed;top:8px;right:8px;z-index:10000;padding:9px 14px;background:#253c2e;color:white;border:1px solid #769780;border-radius:6px;pointer-events:auto;font:bold 12px system-ui";
  toggle.addEventListener("pointerdown",event=>event.stopPropagation());
  toggle.addEventListener("click",event=>{
    event.stopPropagation();
    panel.hidden = !panel.hidden;
    panel.style.display = panel.hidden ? "none" : "block";
    toggle.textContent = panel.hidden ? "DEBUG" : "DEBUG ×";
  });
  panel.hidden = true;
  panel.style.display = "none";
  gameRoot.append(panel,toggle);
  setInterval(()=>{
    if (!scenario) return;
    const phase = entityAttackSequence.getSnapshot().phase;
    observedWindup ||= phase === "windup";
    observedStrike ||= phase === "strike";
    const distance = Math.hypot(entityGroup.position.x-camera.position.x,entityGroup.position.z-camera.position.z);
    output.textContent = scenario + " | AI: " + entityAI.getSnapshot().state + " | fáza: " + phase
      + " | varovanie: " + (observedWindup?"ÁNO":"–") + " | úder: " + (observedStrike?"ÁNO":"–")
      + " | vzdialenosť: " + distance.toFixed(2) + " m / štart " + initialDistance
      + " | HP: " + healthSystem.getSnapshot().current
      + " | postoj: "+(crouching?"SKRČENÝ":"STOJ")+" | vidí: "+(entityPerception.getSnapshot().canSeePlayer?"ÁNO":"NIE")+" | zvuk: "+(entityPerception.getSnapshot().lastKnownSource??"–")+" | kamene: "+getStoneState().remaining[0]
      + " | animácia: " + (importedEntity?.controller.activeName ?? "procedurálna") + (entityVisualAttackTime!==null?" f"+Math.round(entityVisualAttackTime*30):"")
      + " | pokoj: "+encounterPacing.snapshot().remaining.toFixed(1)+" s";
  },100);
}

let materialQualityKey=null;
function updateMaterialQuality(profile=graphicsSettings.get()){
 if(profile.artKey!==materialQualityKey){materialQualityKey=profile.artKey;applyMaterialQuality(scene,renderer,profile);}
}
const updateLighting = mobileLighting(scene, flashlightFill);
const updateContactShadows=createActorContactShadows(scene,floorAt,[{actor:entityGroup,width:1.55,length:2.6},{actor:remotePlayerRoot,width:.95,length:1.25}]);
updateOpticalSlots();
cinematicLighting.update({profile:graphicsSettings.get(),outside:true,torch:true,camera});
// Prepare the nearby authored forest and actual gameplay HDR before asking
// the driver to compile. The old compile ran before these assets arrived,
// warming the wrong program variants for the first gameplay camera turn.
if(isTouchDevice&&typeof renderer.compileAsync==='function'){
  const warm=()=>valley.update(camera.position.x,camera.position.z,0,false,graphicsSettings.get().vegetationDetail,null);
  warm();
  await Promise.race([Promise.allSettled([valley.prepareVegetation(),cinematicLighting.preloadEnvironment()]),new Promise(resolve=>setTimeout(resolve,2400))]);
  warm();
  cinematicLighting.update({profile:graphicsSettings.get(),outside:true,torch:true,camera});
}
// No extra full-frame draw. Drivers with asynchronous compilation can work
// on the prewarmed programs while the title and user interaction are loading.
if(typeof renderer.compileAsync==='function')renderer.compileAsync(scene,camera).catch(error=>console.warn('Príprava grafiky:',error));
// Some mobile drivers finalize a shader pipeline or upload a material only
// on its first real draw, even when compileAsync already returned. Briefly
// draw the critical water/deck/cabin views at low loading resolution using
// the real default framebuffer (same tone mapping, MSAA and shader keys).
let shaderWarmCover=null;
if(isTouchDevice&&!renderer.getContext().isContextLost()){
  shaderWarmCover=document.createElement("div");
  shaderWarmCover.setAttribute("role","status");shaderWarmCover.textContent=t("PRIPRAVUJEM LES…");
  shaderWarmCover.style.cssText="position:absolute;inset:0;z-index:9000;display:grid;place-items:center;background:#060a0b;color:#dce1dc;font:600 14px sans-serif;letter-spacing:.12em";
  gameRoot.append(shaderWarmCover);
  const oldRatio=renderer.getPixelRatio(),warmView=camera.clone(false),bridge=bridges[0];
  warmView.fov=90;warmView.updateProjectionMatrix();
  const warmFrame=()=>new Promise(resolve=>{let done=false;const finish=()=>{if(done)return;done=true;clearTimeout(timer);resolve();};const timer=setTimeout(finish,120);requestAnimationFrame(finish);});
  const riverAim=bridge?bridgePoint(bridge,0,10):null;
  const poses=[
    [0,-7,0,-28],
    ...(bridge&&riverAim?[[bridge.x,bridge.z,riverAim.x,riverAim.z]]:[]),
    [village.x+5,village.z+12,village.x,village.z-4],
    [village.x+5,village.z+12,village.x+9,village.z-7],
    [village.x+5,village.z+12,village.x+15,village.z+20]
  ];
  try{
    // Allow the loading cover to paint; world and input simulation have not started.
    await warmFrame();await warmFrame();
    renderer.setPixelRatio(Math.min(oldRatio,.65));
    for(const [x,z,tx,tz] of poses){
      if(renderer.getContext().isContextLost())break;
      const y=floorAt(x,z)+PLAYER_EYE_HEIGHT;
      warmView.position.set(x,y,z);warmView.lookAt(tx,y-.6,tz);
      valley.update(x,z,0,false,graphicsSettings.get().vegetationDetail,warmView);
      renderer.render(scene,warmView);edgeAA?.render();
      await warmFrame();
    }
  }catch(error){console.warn("Vizuálna predpríprava nedostupná",error);}
  finally{
    renderer.setPixelRatio(oldRatio);
    valley.update(camera.position.x,camera.position.z,0,false,graphicsSettings.get().vegetationDetail,camera);
    if(renderer.getContext().isContextLost()){shaderWarmCover.remove();shaderWarmCover=null;throw new Error("Graphics context unavailable during warmup");}
  }
}
menuCinematic=createMenuScene({
  scene,renderer,floorAt,mobile:isTouchDevice,getPredator:()=>importedEntity,
  restoreGraphics:()=>graphicsSettings.apply(),
  onRadio:()=>{if(menuSoundRequested&&!document.hidden)audioEngine.playInspectDevice("radio",.55);},
  updateWorld(view,delta,elapsed,heavy){
    const p=view.position;
    if(heavy){
      updateMaterialQuality();
      valley.update(p.x,p.z,elapsed,false,graphicsSettings.get().vegetationDetail);
      valley.setRainVisual({intensity:0,elapsed,cameraX:p.x,cameraZ:p.z});
      introCampArt.update(p.x,p.z,graphicsSettings.get().vegetationDetail);
      for(let i=0;i<INTRO_STATIONS.length;i++){
        const s=INTRO_STATIONS[i],near=Math.hypot(p.x-s.x,p.z-s.z)<34;
        introStationArt[i].visible=near;(i===0?notebook:fieldRecording).visible=near;
      }
      for(const crate of supplyCrates)crate.visible=Math.hypot(crate.position.x-p.x,crate.position.z-p.z)<34;
      for(const item of [...batteryPickups,...firstAidPickups])item.group.visible=!item.collected&&Math.hypot(item.x-p.x,item.z-p.z)<24;
      for(const object of investigationArt.values())object.children[0].visible=false;
      fieldStationArt.hide();lumenCircuitArt.setVisible(false);
      moon.visible=stars.visible=true;moon.position.copy(p).add(moonOffset);moonGlow.position.copy(moon.position);
      stars.position.copy(p);moonLight.target.position.copy(p);moonLight.position.copy(p).add(lightOffset);
      moonLight.intensity=atmosphereProfile.moonIntensity;ambientLight.intensity=ambientArtIntensity(atmosphereProfile.ambientIntensity*1.6);
      ambientLight.color.copy(skyFill);ambientLight.groundColor.copy(groundFill);moonLight.color.copy(moonTint);
      scene.background.set(scene.fog.color);scene.fog.density=atmosphereProfile.fogDensity*.80;
      nightSky.update({position:p,elapsed,rain:0,detail:graphicsSettings.get().weatherDetail,reducedMotion:kitReducedMotion.matches,fogColor:scene.fog.color,moon,stars});
      updateLighting(p,graphicsSettings.get().localLights);
    }
    stars.rotation.y=Math.sin(elapsed*.025)*.012;
  }
});
// Show the real menu before lifting the loading cover, without depending on
// a later animation-loop callback (also keeps manual WebGL test harnesses usable).
if(shaderWarmCover){
  try{menuCinematic.frame(performance.now());}finally{shaderWarmCover.remove();shaderWarmCover=null;}
}
for(const id of ["graphics-quality","graphics-brightness"])document.querySelector("#"+id).addEventListener("input",()=>menuCinematic.invalidate());
document.querySelector("#graphics-quality").addEventListener("change",()=>menuCinematic.invalidate());
let suspendedRenderElapsed=0;
rendererRecovery=bindRendererRecovery(renderer.domElement,{isContextLost:()=>renderer.getContext().isContextLost(),onChange:state=>{
  if(state==="lost"){
    performanceGpu?.reset();edgeAA?.reset();
    suspendedRenderElapsed=clock.elapsedTime;
    menuSoundRequested=false;syncMenuAudio();
    pauseForAppInterruption();releaseAllTouchInputs();pressedKeys.clear();
    void audioEngine.setPaused(true);
    showRecoveryPanel("lost");
  }else if(state==="restored"){
    if(gpuDiagnostics)performanceGpu=createGpuFrameTimer(renderer.getContext());
    cinematicLighting.resetEnvironment();
    showRecoveryPanel("restored",{onAcknowledge:()=>rendererRecovery.acknowledge()});
  }else{
    // Do not feed lost-context wall-clock time into the gameplay simulation.
    clock.getDelta();clock.elapsedTime=suspendedRenderElapsed;
    graphicsSettings.apply();onResize();menuCinematic?.invalidate();
    hideRecoveryPanel();
    if(sceneStarted&&!entityCaught&&!coopSessionSuspended){
      pauseMenu.hidden=false;resumeButton.focus();
      statusLabel.textContent=t("GRAFIKA OBNOVENÁ / POKRAČUJ V HRE");
    }else if(!sceneStarted){
      intro.inert=!menuDialog.hidden||!coopOverlay.hidden;
      if(!menuDialog.hidden)document.querySelector("#main-menu-dialog-close").focus();
      else if(!coopOverlay.hidden)coopCloseButton.focus();
      else enterButton.focus();
    }
  }
}});
let lastPausedDraw=-Infinity;
renderer.setAnimationLoop((frameTime) => {
  if(!rendererRecovery.canAdvance()){frameCap.reset();pausePerformance();updateGamepad(0);return;}
  if(!frameCap.allow(frameTime,gameplayFrameActive()))return;
  if(performanceDebug)renderer.info.reset();
  const inputDelta=Math.min(clock.getDelta(),.05);
  updateGamepad(inputDelta);
  if(!sceneStarted){
    breathVapor.update(0);
    pausePerformance();
    if(performanceDebug)renderer.info.reset();
    // Never simulate AI, pickups, quest, network world or player in the menu.
    const light=flashlight.visible,fill=flashlightFill.visible;
    flashlight.visible=flashlightFill.visible=false;updateOpticalSlots();
    cinematicLighting.update({profile:graphicsSettings.get(),outside:true,torch:false,menu:true});
    try{rendererRecovery.render(()=>menuCinematic.frame(performance.now()));if(shaderWarmCover){shaderWarmCover.remove();shaderWarmCover=null;}}finally{flashlight.visible=light;flashlightFill.visible=fill;updateOpticalSlots();}
    return;
  }
  // A paused solo scene had been submitting the entire valley at full
  // display refresh, even on a 120 Hz screen. Preserve gamepad/UI cadence
  // and a low-rate live backdrop. Never throttle the shared simulation.
  if(!pauseMenu.hidden&&!coopConnected&&!coopActive&&!entityCaught&&Number.isFinite(frameTime)){
    pausePerformance();
    if(frameTime>=lastPausedDraw&&frameTime-lastPausedDraw<1000/12-1)return;
    lastPausedDraw=frameTime;
  }else lastPausedDraw=-Infinity;
  menuCinematic.end();
  const frameStarted=performance.now();
  const measuringGameplay=gameplayFrameActive();
  performanceProfiler?.beginFrame(frameStarted,measuringGameplay);
  graphicsSettings.frame(frameStarted,measuringGameplay);
  const frameGraphics=graphicsSettings.get();
  updateMaterialQuality(frameGraphics);
  performanceView?.setActive(measuringGameplay);
  const delta = inputDelta;
  const elapsed = clock.elapsedTime;
  if(pendingCampaignEnding&&sceneStarted)maybeShowCampaignEnding();
  updateMovement(delta);
  if(measuringGameplay)explorationJournal.observe(camera.position);
  updateTraining(measuringGameplay);
  // The added lab is behind the real access gate and bunker wall, outside
  // sight of surface / native cave. Avoid rendering its subassemblies there.
  lumenCircuitArt.setVisible(camera.position.z>400&&camera.position.x< -46&&camera.position.x>-80);
  if(camera.position.z>400)updateLumenArt(delta);
  updateAutosave(delta);
  if (!hasPreviousSnapshotPosition) {
    previousSnapshotPosition.copy(camera.position);
    localSnapshotVelocity.set(0, 0, 0);
    hasPreviousSnapshotPosition = true;
  } else if (delta > 0) {
    localSnapshotVelocity.set(
      (camera.position.x - previousSnapshotPosition.x) / delta,
      (camera.position.y - previousSnapshotPosition.y) / delta,
      (camera.position.z - previousSnapshotPosition.z) / delta,
    );
    previousSnapshotPosition.copy(camera.position);
  }
  if (sceneStarted && coopConnected && coopController && !document.hidden) {
    snapshotSendClock += delta;
    if (snapshotSendClock >= 0.1) {
      snapshotSendClock %= 0.1;
      sendLocalPlayerSnapshot();
    }
  } else {
    snapshotSendClock = 0;
  }
  if (coopConnected && latestCoopReviveSnapshot) applyCoopReviveSnapshot(latestCoopReviveSnapshot);
  const remoteState = coopConnected ? remoteSnapshotBuffer.sample() : null;
  if (coopConnected && coopReviveAuthority && coopController?.getSnapshot().role === "host") {
    const localMoving = Math.hypot(localSnapshotVelocity.x, localSnapshotVelocity.z) > 0.12;
    coopReviveAuthority.updatePlayer("player-1", [camera.position.x, camera.position.z], localMoving);
    if (remoteState) coopReviveAuthority.updatePlayer("player-2", [remoteState.position[0], remoteState.position[2]], Boolean(remoteState.moving));
    coopReviveAuthority.update();
    const current = coopReviveAuthority.snapshot();
    broadcastCoopReviveState(current);
    const local = current.players.find((player) => player.slot === "player-1");
    if (local?.status === "downed") {
      releaseAllTouchInputs();
      touchPlaying = false;
      mobileControls.classList.remove("is-visible");
    } else if (local?.status === "active" && healthSystem.getSnapshot().current > 0 && canReactivateCoopControls()) {
      activateFreeControls();
    }
  }
  remoteInteractionRemaining=Math.max(0,remoteInteractionRemaining-delta);
  if (remoteState) {
    ensureRemoteResearcher();
    remotePlayerRoot.visible = !hidingSpotAt(hideSpots,{x:remoteState.position[0],z:remoteState.position[2]},remoteState.crouching);
    remotePlayerRoot.position.set(
      remoteState.position[0],
      remoteState.grounded?floorAt(remoteState.position[0],remoteState.position[2]):remoteState.position[1]-stanceProfile(remoteState.crouching).eyeHeight,
      remoteState.position[2],
    );
    remotePlayerRoot.rotation.y = remoteState.rotation[0];
    if(remoteResearcher){
      remotePlayerRoot.scale.setScalar(1);
      const remoteSlot=coopController?.getSnapshot().localPlayerSlot==="player-1"?"player-2":"player-1";
      remoteResearcher.update({...remoteState,
        interacting:remoteInteractionRemaining>0,
        reviving:latestCoopReviveSnapshot?.revive?.reviverSlot===remoteSlot
      },remotePlayerHealth,remoteSlot,delta,partnerFlashlightLimit);
    }else{
      remotePlayerRoot.scale.y=remoteState.crouching?.64:1;
      remoteBody.scale.y=remoteState.moving?(remoteState.sprinting?1.04:1.015):1;
    }
    const dx=remoteState.position[0]-camera.position.x,dz=remoteState.position[2]-camera.position.z,d=Math.hypot(dx,dz);
    if(d<16){const look=camera.getWorldDirection(new THREE.Vector3());const occluded=d>2&&!hasLineOfSightXZ(camera.position.x,camera.position.z,remoteState.position[0],remoteState.position[2],true);
      audioEngine.updateRemoteFootsteps(remoteState.moving&&remotePlayerHealth>0,remoteState.sprinting,remoteState.grounded,delta,soundSurface(remoteState.position[0],remoteState.position[2]).surface,remoteState.crouching,dx,dz,look.x,look.z,occluded);}
    else audioEngine.remoteStepClock=0;
  } else {
    remotePlayerRoot.visible = false;audioEngine.remoteStepClock=0;
  }
  if (coopConnected && coopPuzzleSystem && coopController?.getSnapshot().role === "host") {
    const puzzle = coopPuzzleSystem.snapshot();
    for (const slot of puzzle.activeSlots) {
      if (coopPuzzleDistance(slot) > COOP_PUZZLE_CONFIG.maxInteractionDistance) {
        coopPuzzleSystem.deactivate(slot);
      }
    }
    coopPuzzleSystem.update(Date.now());
  }
  updateFlashlightBattery(delta, elapsed);
  emergencyRoute.visible=emergencyRouteVisible({underground:camera.position.z>400&&!inCellar(camera.position.x,camera.position.z)&&!inAttic(camera.position.x,camera.position.z),flashlightOn});
  consumableSystem.update(delta);
  updateCabinPuzzleVisual(delta);
  // Sub-half-metre notes only need a draw call in their local discovery
  // neighbourhood; do not render them through the bunker or across the map.
  for(const object of investigationArt.values()){
    const dx=camera.position.x-object.position.x,dz=camera.position.z-object.position.z;
    object.children[0].visible=dx*dx+dz*dz<7.5*7.5&&Math.abs(camera.position.y-object.position.y)<3;
  }
  fieldStationArt.nearby(camera.position);
  caveRearRelease.visible=!caveState.getSnapshot().gateOpen&&camera.position.z>400&&camera.position.x<=-35.55&&Math.abs(camera.position.x+34.8)<7;
  // Small props become indistinguishable in dense fog. Keep distant world
  // caches from consuming draw calls, without changing collision or pickup IDs.
  for(const crate of supplyCrates)crate.visible=Math.hypot(crate.position.x-camera.position.x,crate.position.z-camera.position.z)<(isTouchDevice?34:44);
  const pickupRange2=(isTouchDevice?24:32)**2;
  for(const p of batteryPickups)p.group.visible=!p.collected&&(p.x-camera.position.x)**2+(p.z-camera.position.z)**2<pickupRange2;
  for(const p of firstAidPickups)p.group.visible=!p.collected&&(p.x-camera.position.x)**2+(p.z-camera.position.z)**2<pickupRange2;
  updateCoopSupport();updateCoopRelay();
  updateNearbyInteraction(elapsed,delta,frameGraphics.vegetationDetail);
  updateFootprints();
  updateStoneFlights(delta);
  updateEntity(delta, elapsed);
  if (sceneStarted && coopConnected && coopController?.getSnapshot().role === "host" && !document.hidden) {
    entitySnapshotClock += delta;
    if (entitySnapshotClock >= 0.1) {
      entitySnapshotClock %= 0.1;
      const ai = entityAI.getSnapshot();
      const attackPhase = entityAttackSequence.getSnapshot().phase;
      const phase = attackPhase === "windup" || attackPhase === "strike" ? "attacking"
        : entitySeen && !entityGone ? "watching" : stalkStarted
          ? ["stalking","chasing","retreating","crawling"].includes(entityVisualPhase) ? "stalking" : "watching" : "hidden";
      coopController.sendRealtime("entity_snapshot", {
        tick: entitySnapshotTick++,
        position: [entityGroup.position.x, entityGroup.position.y, entityGroup.position.z],
        rotation: [entityGroup.rotation.y],
        visible: entityGroup.visible,
        state: ai.state,
        alertLevel: ai.alertLevel,
        phase,
        visualPhase:entityVisualPhase,
        ...(entityVisualAttackTime!==null?{attackClip:entityVisualAttackClip,attackTime:entityVisualAttackTime}:{}),
        ...(predatorVoiceCueTtl>0&&predatorVoiceCue?{voiceCue:predatorVoiceCue,voiceCueSeq:predatorVoiceCueSeq}:{}),
      });
    }
  } else {
    entitySnapshotClock = 0;
  }

  // Keep the sky distant throughout the valley and lower ambient light underground.
  const belowGround = camera.position.z > 400;
  // Render visibility only: colliders, interaction registries and network state
  // never depend on the scene group's parent visibility. A broad overlap keeps
  // the existing cave/bunker junction visible from either side on the transition.
  cave.visible=belowGround&&camera.position.x>-70;
  bunker.visible=belowGround&&camera.position.x<-25;
  // The valley already draws the exterior shell. Do not send the furniture,
  // door hardware or internal partitions from the other side of the valley.
  // Keep the entire cabin in tower vistas, on desktop and at close range.
  cabin.visible=!isTouchDevice||(!belowGround&&(onDeck(tower,camera.position.x,camera.position.z)
    ||(camera.position.x-village.x)**2+(camera.position.z-village.z)**2<80**2));
  if(cabin.visible)storyCabinArt.update(camera.position);
  rangerChest.visible=cabin.visible;
  cabinRecord.visible=cabin.visible;
  moon.visible = stars.visible = !belowGround;
  const darkwood = Math.max(0,Math.min(1,(camera.position.x-145)/100,(158-camera.position.z)/50));
  const caveApproach=belowGround?0:Math.min(...caveAtmosphereSites.map(s=>Math.hypot(s.x-camera.position.x,s.z-camera.position.z)));
  const climate=zoneAtmosphere({belowGround,shore:belowGround?Infinity:shoreDistance(camera.position.x,camera.position.z),cave:caveApproach,darkwood,rain:weatherAt(elapsed)});
  const illumination=illuminationRegion({x:camera.position.x,z:camera.position.z,rooms:atmosphericRooms,belowGround});
  scene.fog.color.copy(forestFog).lerp(riverFog,climate.shoreMix*.65).lerp(caveFog,belowGround?1:climate.caveMix*.34);
  // A wet night has a soft blue distance, warm pools of practical light
  // indoors, and a distinct cool mineral/industrial underground palette.
  if(belowGround)scene.fog.color.lerp(lumenFog,illumination.lumenMix*.75);
  else scene.fog.color.lerp(roomFog,illumination.roomMix*.8);
  scene.background.set(belowGround ? 0x080e0b : scene.fog.color);
  moon.position.copy(camera.position).add(moonOffset);
  moonGlow.position.copy(moon.position);
  stars.position.copy(camera.position);
  moonLight.target.position.copy(camera.position);
  moonLight.position.copy(camera.position).add(lightOffset);
  moonLight.color.copy(moonTint);
  moonLight.intensity = belowGround ? 0 : atmosphereProfile.moonIntensity*(1.15-.88*illumination.roomMix)*(1-.18*weatherAt(elapsed));
  ambientLight.color.copy(belowGround?caveFill:skyFill);
  if(belowGround)ambientLight.color.lerp(industrialFill,illumination.lumenMix);
  else ambientLight.color.lerp(roomFill,illumination.roomMix);
  ambientLight.groundColor.copy(groundFill).lerp(roomFill,belowGround?.25:illumination.roomMix*.45);
  ambientLight.intensity = ambientArtIntensity(atmosphereProfile.ambientIntensity * climate.ambientScale*(belowGround?1.32:(.76+.06*illumination.roomMix)));
  scene.fog.density = atmosphereProfile.fogDensity * climate.fogScale*(belowGround?.90:1-.34*illumination.roomMix);

  stars.rotation.y = Math.sin(elapsed * 0.025) * 0.012;
  const storyFrame=updateStorySuspense(delta,elapsed);
  updateForestSuspense(delta,storyFrame);

  if(onDeck(tower,camera.position.x,camera.position.z)) scene.fog.density *= .35;
  const stageWorldStarted=performanceDebug?performance.now():0;
  valley.update(camera.position.x, camera.position.z, elapsed, onDeck(tower, camera.position.x, camera.position.z),frameGraphics.vegetationDetail,camera);
  const stageWorldMs=performanceDebug?performance.now()-stageWorldStarted:0;
  const practicalLights=updateLighting(camera.position,frameGraphics.localLights);
  updateContactShadows(camera.position,frameGraphics.contactShadows);
  updateOpticalSlots();
  performanceCinematic=cinematicLighting.update({profile:frameGraphics,outside:!belowGround,torch:flashlightOn,camera});
  const weatherDetail=frameGraphics.weatherDetail;
  const rainReducedMotion=kitReducedMotion.matches||controlSettings.reducedFlashes;
  if(gameRoot.dataset.visualReduceMotion!==String(rainReducedMotion))gameRoot.dataset.visualReduceMotion=String(rainReducedMotion);
  const localAtmosphere=interiorAtmosphere.update(camera,sceneStarted?elapsed:0,
    sceneStarted&&entityGroup.visible&&stalkStarted&&!stalkFinished?{visible:true,x:entityGroup.position.x,z:entityGroup.position.z}:null,
    {detail:weatherDetail,reducedMotion:rainReducedMotion});
  valley.setRainVisual({intensity:localAtmosphere.rain,elapsed,cameraX:camera.position.x,cameraZ:camera.position.z,rooms:atmosphericRooms,detail:weatherDetail,reducedMotion:rainReducedMotion});
  nightSky.update({position:camera.position,elapsed,rain:localAtmosphere.rain,detail:weatherDetail,reducedMotion:rainReducedMotion,visible:!belowGround,fogColor:scene.fog.color,moon,stars});
  let stageReflectionMs=0,stageSubmitStarted=0;
  if(measuringGameplay)performanceGpu?.begin();
  try{
  const stageReflectionStarted=performanceDebug?performance.now():0;
  valley.updateWaterReflection(renderer,scene,camera,elapsed,frameGraphics.reflectionDetail);
  stageReflectionMs=performanceDebug?performance.now()-stageReflectionStarted:0;
  if(sceneStarted)audioEngine.updateInteriorAcoustics(localAtmosphere.room,localAtmosphere.rain);
  firstPersonKit.update(delta,{active:measuringGameplay&&!activeHiding,flashlight:flashlightOn,speed:Math.hypot(localSnapshotVelocity.x,localSnapshotVelocity.z),crouching,reducedMotion:kitReducedMotion.matches,aspect:camera.aspect,usingItem:consumableSystem.isActive()});
  // Cosmetic condensation: the existing room, velocity and replicated
  // stance determine visibility. No extra simulation/network fields.
  const partnerRoom=remoteState?roomAt(remoteState.position[0],remoteState.position[2],atmosphericRooms)?.profile??'outdoor':null;
  breathVapor.update(delta,{active:measuringGameplay&&!activeHiding,reducedMotion:rainReducedMotion,
    localCold:coldBreathRoom(localAtmosphere.room),localSprint:localSprintIntent()&&Math.hypot(localSnapshotVelocity.x,localSnapshotVelocity.z)>4.3,
    remoteCold:coldBreathRoom(partnerRoom),remoteVisible:remotePlayerRoot.visible&&remotePlayerHealth>0,
    remoteSprinting:Boolean(remoteState?.sprinting),remoteHead:remoteResearcher?.root.getObjectByName('Head')??remoteHead,remoteYaw:remotePlayerRoot.rotation.y});
  // Change only the imported skinned mesh draw topology/visibility. The
  // actor, movement, animation pose, audio and network state are untouched.
  importedEntity?.updateRenderDetail?.(camera,entityGroup,flashlight);
  if(remotePlayerRoot.visible)remoteResearcher?.updateRenderDetail?.(camera,{
    low:frameGraphics.artKey==='low',limitedVisibility:localAtmosphere.rain>.55||scene.fog.density>=.037
  });
  beamMotes.update(camera,{torch:flashlightOn,practicals:practicalLights,elapsed,reducedMotion:rainReducedMotion,pixelRatio:renderer.getPixelRatio()});
  scenicFx.update(camera,{elapsed,reducedMotion:kitReducedMotion.matches,reducedFlashes:controlSettings.reducedFlashes,pixelRatio:renderer.getPixelRatio()});
  stageSubmitStarted=performanceDebug?performance.now():0;
  if(!rendererRecovery.render(()=>{cinematicVignette.render(renderer,camera);edgeAA?.render();})){pausePerformance();return;}
  }
  finally{if(measuringGameplay)performanceGpu?.end();beamMotes.hide();scenicFx.hide();}

  if(performanceDebug){
    if(measuringGameplay&&gameplayFrameActive()){
      const completedAt=performance.now();
      const sampleHeap=completedAt-performanceLastHeapAt>=1000;
      if(sampleHeap)performanceLastHeapAt=completedAt;
      if(performanceProfiler.endFrame(completedAt,captureRenderCounters(renderer,performance,{sampleHeap}),{worldMs:stageWorldMs,submitMs:completedAt-stageSubmitStarted,reflectionMs:stageReflectionMs})){
        performancePixelRatio=Number(renderer.getPixelRatio().toFixed(2));
        performanceViewport=window.innerWidth+"x"+window.innerHeight;
        if(completedAt-performanceLastUiAt>=1000){
          performanceLastUiAt=completedAt;
          performanceView.update(performanceReport());
        }
      }
    }else pausePerformance();
  }
});

// Do not arm any entry point during the asynchronous foliage + shader warm-up.
// The real menu view, recovery listeners and animation loop now all exist.
runtimeReady=true;
syncPredatorLaunchReadiness();

function moveBetweenLevels(x,z,yaw) {
    if((camera.position.z>400)!==(z>400))observePlayerPassage(camera.position,{x,z},"player-1");
    if (onDeck(tower, camera.position.x, camera.position.z) || onDeck(tower, x, z))
      audioEngine.playEffect("ladder");
    camera.position.set(x,floorAt(x,z)+PLAYER_EYE_HEIGHT,z);
    camera.rotation.set(0,yaw,0,"YXZ");
    verticalVelocity=0;
    isGrounded=true;
    hasPreviousSnapshotPosition=false;
    audioEngine.playLanding();
  }
// Do not descend/leave a passage directly inside a living predator. The
// creature continues its patrol while the player waits; no extra safe zone.
function predatorArrivalOccupied(x,z){return entityGroup.visible&&Math.hypot(entityGroup.position.x-x,entityGroup.position.z-z)<1.5;}
registerLadder({tower,interactionSystem,player:camera.position,move:moveBetweenLevels,isBlocked,isOccupied:predatorArrivalOccupied});
registerPassages({
  sites, interactionSystem, isBlocked, isOccupied:predatorArrivalOccupied, cave:caveState, bunker:bunkerState,
  marker(x,z) {
    const hatch = new THREE.Mesh(new THREE.BoxGeometry(1.3,.07,1.3), materials.rock);
    hatch.position.set(x,.04,z);
    for(const side of [-1,1]){
      const strip = new THREE.Mesh(new THREE.BoxGeometry(.07,.015,1.24),
        new THREE.MeshBasicMaterial({color:0xe9a33f}));
      strip.position.set(side*.55,.045,0);
      hatch.add(strip);
    }
    scene.add(hatch);
  },
  move:moveBetweenLevels,
});
statusLabel.textContent = t("ÚDOLIE SMRČINY");
