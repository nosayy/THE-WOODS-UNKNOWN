// Data-driven quest definitions and state transitions for the local prototype.
export const QUEST_DEFINITIONS = Object.freeze({
  main: Object.freeze({
    id: "main",
    type: "main",
    title: "Stopy v lese",
    stages: Object.freeze([
      Object.freeze({id:"find_notebook",location:"Tábor 04",objective:"Preskúmať opustený tábor",hint:"Poľný zápisník na osvetlenom stole môže objasniť, čo sa tu stalo."}),
      Object.freeze({id:"follow_tracks",location:"Lesná hranica",objective:"Zistiť, kam vedú stopy",hint:"Odtlačky v blate vedú z tábora. Záznamník hliadky môže vysvetliť ich pôvod."}),
      Object.freeze({id:"tracks_end",location:"Les",objective:"Preveriť Podhorie",hint:"Zápisník spomína rádio v chate. Žlté smerovníky vedú do Podhoria."}),
      Object.freeze({id:"entity_encounter",location:"Les",objective:"Preveriť Podhorie",hint:"Zápisník spomína rádio v chate. Žlté smerovníky vedú do Podhoria."}),
      Object.freeze({id:"stalking",location:"Les",objective:"Preveriť Podhorie",hint:"Zápisník spomína rádio v chate. Žlté smerovníky vedú do Podhoria."}),
      Object.freeze({id:"caught",location:"Les",objective:"Spojenie prerušené",hint:"Návrat k poslednému uloženému bodu.",status:"failed"}),
    ]),
  }),
  side: Object.freeze({
    id: "side",
    type: "side",
    title: "Náhradné batérie",
    target: 3,
    objective: "Batérie ·",
    completedObjective: "Batérie · doplnená",
  }),
});

export function getOpeningGuidance(stageId){
  return QUEST_DEFINITIONS.main.stages.find(stage=>stage.id===stageId)??null;
}

// An encounter may happen before the notebook or tracks. It does not grant
// those facts; advance only when the real current quest reaches that point.
export function nextPredatorGuidance(stageId,seen){
  if(!seen)return null;
  if(stageId==="tracks_end")return "entity_encounter";
  if(stageId==="entity_encounter")return "stalking";
  return null;
}

function cloneQuestState(definition) {
  if (definition.type === "main") {
    const firstStage = definition.stages[0];
    return {
      id: definition.id,
      type: definition.type,
      title: definition.title,
      stageId: firstStage.id,
      objective: firstStage.objective,
      status: "active",
    };
  }
  return {
    id: definition.id,
    type: definition.type,
    title: definition.title,
    progress: 0,
    target: definition.target,
    objective: `${definition.objective} 0/${definition.target}`,
    status: "active",
  };
}

export function createQuestManager({ definitions = QUEST_DEFINITIONS, onChange = () => {} } = {}) {
  const states = Object.fromEntries(
    Object.entries(definitions).map(([id, definition]) => [id, cloneQuestState(definition)]),
  );

  function snapshot() {
    return {
      main: { ...states.main },
      side: { ...states.side },
    };
  }

  function notify() {
    onChange(snapshot());
  }

  function setStage(questId, stageId) {
    const definition = definitions[questId];
    const state = states[questId];
    if (!definition || definition.type !== "main" || !state) return false;
    const currentIndex = definition.stages.findIndex((entry) => entry.id === state.stageId);
    const nextIndex = definition.stages.findIndex((entry) => entry.id === stageId);
    if (nextIndex < 0 || state.status !== "active" || (stageId !== "caught" && nextIndex !== currentIndex + 1)) return false;
    const stage = definition.stages[nextIndex];
    state.stageId = stage.id;
    state.objective = stage.objective;
    state.status = stage.status ?? "active";
    notify();
    return true;
  }

  function addProgress(questId, amount = 1) {
    const definition = definitions[questId];
    const state = states[questId];
    if (!definition || definition.type !== "side" || !state || state.status !== "active") return false;
    const increment = Number(amount);
    if (!Number.isFinite(increment) || increment <= 0) return false;
    state.progress = Math.min(state.target, state.progress + increment);
    if (state.progress >= state.target) {
      state.status = "completed";
      state.objective = definition.completedObjective;
    } else {
      state.objective = `${definition.objective} ${state.progress}/${state.target}`;
    }
    notify();
    return true;
  }

  function restore(savedState) {
    if (!savedState || typeof savedState !== "object") return false;
    const main = savedState.main;
    const side = savedState.side;
    const mainDefinition = definitions.main;
    const sideDefinition = definitions.side;
    if (!main || !side || !mainDefinition || !sideDefinition) return false;
    const stage = mainDefinition.stages.find((entry) => entry.id === main.stageId);
    if (!stage || main.status !== (stage.status ?? "active")) return false;
    if (!Number.isInteger(side.progress) || side.progress < 0 || side.progress > sideDefinition.target) return false;

    states.main = {
      id: "main",
      type: "main",
      title: mainDefinition.title,
      stageId: stage.id,
      objective: stage.objective,
      status: main.status,
    };
    const sideCompleted = side.progress >= sideDefinition.target;
    states.side = {
      id: "side",
      type: "side",
      title: sideDefinition.title,
      progress: side.progress,
      target: sideDefinition.target,
      objective: sideCompleted
        ? sideDefinition.completedObjective
        : `${sideDefinition.objective} ${side.progress}/${sideDefinition.target}`,
      status: sideCompleted ? "completed" : "active",
    };
    notify();
    return true;
  }

  notify();
  return Object.freeze({ setStage, addProgress, getSnapshot: snapshot, restore });
}
