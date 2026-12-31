import { UNDERGROUND_Z } from "./valley.js";
// Access to the campaign tunnels is subject to the same locks from both ends.
export function createPassageLinks({ sites,cave,bunker }) {
  const links = [
    ["shadow-cave", "Jaskyňa tieňov", -16, -35.7, () => true, ""],
    ["mine-cavern", "Banská jaskyňa", -42, -36, () => cave.getSnapshot().gateOpen, "Otvor jaskynnú bránu"],
    [
      "lumen-facility",
      "LUMEN",
      -72,
      -36,
      () => bunker.getSnapshot().powerRestored,
      "Obnov napájanie v laboratóriu",
    ],
  ];
  return links.flatMap(([id, name, x, z, unlocked, hint])=>{
    const site = sites.find((p) => p.id === id);
    const surface = { x: site.x, z: site.z - (site.kind === "cave" ? 9 : 3.8) };
    const tunnel = { x, z: z + UNDERGROUND_Z };
    return [{id,name,from:surface,to:tunnel,unlocked,hint,inbound:true},
      {id,name,from:tunnel,to:surface,unlocked,hint,inbound:false}];
  });
}
export function registerPassages({sites,interactionSystem,isBlocked,isOccupied=()=>false,move,cave,bunker,marker}){
  for(const {id,name,from,to,unlocked,hint,inbound} of createPassageLinks({sites,cave,bunker})){
      const actionLabel=inbound?"Vstúpiť do podzemia":"Vyjsť na povrch";
      marker(from.x, from.z);
      interactionSystem.register({
        id: id + (inbound ? "-in" : "-out"),
        priority: 2,
        radius: 1.75,
        getPosition: () => from,
        getPrompt: () => {
          const open=unlocked(),occupied=open&&(isBlocked(to.x,to.z)||isOccupied(to.x,to.z));
          return {description:name,actionLabel:!open?hint:occupied?"POČKAJ / VÝCHOD BLOKOVANÝ":actionLabel,ariaLabel:actionLabel,disabled:!open||occupied};
        },
        action: () => {
          if (!unlocked() || isBlocked(to.x, to.z)||isOccupied(to.x,to.z)) return false;
          move(to.x, to.z, inbound ? Math.PI / 2 : Math.PI);
          return true;
        },
      });
  }
}
