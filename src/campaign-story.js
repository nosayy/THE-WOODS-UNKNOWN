export const CAMPAIGN_MILESTONES = Object.freeze([
  Object.freeze({ id: "story-cabin-record", chapter: "LES / SIGNÁL", objective: "NÁJDI ZÁZNAM V CHATE PRI TABULI PODHORIE." }),
  Object.freeze({ id: "story-cave-record", chapter: "PODZEMIE / BRÁNA", objective: "PREJDI CEZ ZÁPADNÝ MOST DO JASKYNE TIEŇOV. NÁJDI ZÁZNAM PRI VSTUPE DO PODZEMIA." }),
  Object.freeze({ id: "story-bunker-record", chapter: "BUNKER / EVAKUÁCIA", objective: "OTVOR KAMENNÚ BRÁNU A V BUNKRI PREČÍTAJ EVAKUAČNÝ ZÁZNAM." }),
  Object.freeze({ id: "story-lab-access", chapter: "LABORATÓRIUM / LUMEN", objective: "NÁJDI KARTU V BUNKRI A OTVOR LABORATÓRIUM." }),
  Object.freeze({ id: "story-lab-report", chapter: "LABORATÓRIUM / NAPÁJANIE", objective: "PREČÍTAJ SPRÁVU PROJEKTU LUMEN V LABORATÓRIU." }),
  Object.freeze({ id: "story-power-restored", chapter: "RIADIACA MIESTNOSŤ / ZÁZNAM", objective: "OBNOV NÚDZOVÉ NAPÁJANIE ZARIADENIA." }),
  Object.freeze({ id: "story-last-transmission", chapter: "LES / ODPOVEĎ", objective: "PREHRAJ POSLEDNÝ ZÁZNAM V RIADIACOM TERMINÁLI." }),
  Object.freeze({ id: "story-mast-return", chapter: "SIGNÁL / NÁVRAT", objective: "VYJDI CEZ LUMEN A CHOĎ NA VÝCHOD K PRIJÍMAČU PRI STRÁŽNEJ VEŽI." }),
  Object.freeze({ id: "story-cabin-response", chapter: "CHATKA / ODPOVEĎ", objective: "VRÁŤ SA K RÁDIU V CHATE V PODHORÍ A NALAĎ FREKVENCIU." }),
  Object.freeze({ id: "story-radio-decision", chapter: "CHATKA / ROZHODNUTIE", objective: "ROZHODNITE, ČI ODPOVIETE NA ZACHYTENÝ SIGNÁL." }),
]);

export function hasCampaignMilestone(unlockedAreas, milestoneId) {
  return Array.isArray(unlockedAreas) && unlockedAreas.includes(milestoneId);
}

export function getCampaignObjective(unlockedAreas) {
  if (!Array.isArray(unlockedAreas)) return null;
  let lastCompleted = -1;
  for (let index = 0; index < CAMPAIGN_MILESTONES.length; index += 1) {
    if (unlockedAreas.includes(CAMPAIGN_MILESTONES[index].id)) lastCompleted = index;
    else break;
  }
  if (lastCompleted < 0) return null;
  return CAMPAIGN_MILESTONES[lastCompleted + 1]?.objective
    ?? "SIGNÁL SA ODMLČAL. JEHO ZDROJ VŠAK STÁLE LEŽÍ V HLBOKOM LESE.";
}

export function getCampaignChapter(unlockedAreas) {
  if (!Array.isArray(unlockedAreas)) return null;
  let chapter = null;
  for (const milestone of CAMPAIGN_MILESTONES) {
    if (!unlockedAreas.includes(milestone.id)) break;
    chapter = milestone.chapter;
  }
  return chapter;
}
