export const CAMPAIGN_MILESTONES = Object.freeze([
  Object.freeze({id:"story-cabin-record",chapter:"LES / SIGNÁL",location:"Podhorie",objective:"Preskúmať chatu v Podhorí",hint:"Záznam pri rádiu môže vysvetliť nezvyčajný signál."}),
  Object.freeze({id:"story-cave-record",chapter:"PODZEMIE / BRÁNA",location:"Jaskyňa tieňov",objective:"Preskúmať Jaskyňu tieňov",hint:"Mapa správcu ukazuje cestu cez západný most k starej banskej trase."}),
  Object.freeze({id:"story-bunker-record",chapter:"BUNKER / EVAKUÁCIA",location:"Podzemie",objective:"Preniknúť do bunkra",hint:"Ťažobný denník spomína bránu a koleso v jaskyni. V bunkri zostal evakuačný záznam."}),
  Object.freeze({id:"story-lab-access",chapter:"LABORATÓRIUM / LUMEN",location:"Bunker",objective:"Získať prístup do laboratória",hint:"Podľa záznamu vedúceho zostala prístupová karta na stole v kancelárii."}),
  Object.freeze({id:"story-lab-report",chapter:"LABORATÓRIUM / NAPÁJANIE",location:"LUMEN",objective:"Objasniť výskum projektu LUMEN",hint:"Správa z pozorovania vzorky je na laboratórnom stole."}),
  Object.freeze({id:"story-power-restored",chapter:"RIADIACA MIESTNOSŤ / ZÁZNAM",location:"LUMEN",objective:"Obnoviť núdzové napájanie",hint:"V zadnej časti laboratória je ručný rozvádzač."}),
  Object.freeze({id:"story-last-transmission",chapter:"LES / ODPOVEĎ",location:"LUMEN",objective:"Zrekonštruovať posledný prenos",hint:"Riadiaci terminál po obnovení okruhu sprístupnil archív."}),
  Object.freeze({id:"story-mast-return",chapter:"SIGNÁL / NÁVRAT",location:"Strážna veža",objective:"Overiť signál pri strážnej veži",hint:"Východ z LUMEN vedie späť do údolia. Prijímač je pri veži na východe."}),
  Object.freeze({id:"story-cabin-response",chapter:"CHATKA / ODPOVEĎ",location:"Podhorie",objective:"Preskúmať nový prenos v Podhorí",hint:"Rádio v chate by po kontrole prijímača malo zachytiť rovnaký signál."}),
  Object.freeze({id:"story-radio-decision",chapter:"CHATKA / ROZHODNUTIE",location:"Podhorie",objective:"Rozhodnúť o odpovedi na signál",hint:"Otvorený kanál čaká na odpoveď. V CO-OP rozhodujú obaja hráči."}),
]);
const CASE_CLOSED=Object.freeze({location:"Podhorie",objective:"Spojenie ukončené",hint:"Zdroj signálu zostáva v hlbokom lese."});

export function hasCampaignMilestone(unlockedAreas, milestoneId) {
  return Array.isArray(unlockedAreas) && unlockedAreas.includes(milestoneId);
}

export function getCampaignGuidance(unlockedAreas) {
  if (!Array.isArray(unlockedAreas)) return null;
  let lastCompleted = -1;
  for (let index = 0; index < CAMPAIGN_MILESTONES.length; index += 1) {
    if (unlockedAreas.includes(CAMPAIGN_MILESTONES[index].id)) lastCompleted = index;
    else break;
  }
  if (lastCompleted < 0) return null;
  return CAMPAIGN_MILESTONES[lastCompleted + 1]??CASE_CLOSED;
}

export function getCampaignObjective(unlockedAreas){return getCampaignGuidance(unlockedAreas)?.objective??null;}

export function getCampaignChapter(unlockedAreas) {
  if (!Array.isArray(unlockedAreas)) return null;
  let chapter = null;
  for (const milestone of CAMPAIGN_MILESTONES) {
    if (!unlockedAreas.includes(milestone.id)) break;
    chapter = milestone.chapter;
  }
  return chapter;
}
