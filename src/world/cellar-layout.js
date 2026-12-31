import {seededUnit} from "../core/run-profile.js";
// A physically walkable, human-only shelter on a separate underground island.
// It has no navigation link to the campaign tunnels or to the predator.
export const CELLAR=Object.freeze({
 x:-94,z:485.8,halfX:2.6,halfZ:2.4,
 arrival:Object.freeze({x:-94,z:484.55}),
 ladder:Object.freeze({x:-94,z:483.91}),
 battery:Object.freeze({x:-95.55,z:487.10}),
 medkit:Object.freeze({x:-92.45,z:487.10})
});
// Two already-authored identical crate supports; IDs remain attached to items.
export function cellarSupplyPoints(seed=0){
 const swap=seed!==0&&seededUnit(seed,'cellar-supply-side')>=.5;
 return {battery:{...(swap?CELLAR.medkit:CELLAR.battery)},medkit:{...(swap?CELLAR.battery:CELLAR.medkit)}};
}
export function inCellar(x,z){
 return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x-CELLAR.x)<CELLAR.halfX-.38&&Math.abs(z-CELLAR.z)<CELLAR.halfZ-.38;
}

// Same isolated-level representation used for the ranger's timber attic.
// Real roof/floor and bounded walking area; a human-only ladder returns to hut.
export const ATTIC=Object.freeze({
 x:-105,z:485.8,halfX:2.45,halfZ:2.05,
 arrival:Object.freeze({x:-105,z:484.65}),
 ladder:Object.freeze({x:-105,z:484.20}),
 note:Object.freeze({x:-105,z:487.10})
});
export function inAttic(x,z){
 return Number.isFinite(x)&&Number.isFinite(z)&&Math.abs(x-ATTIC.x)<ATTIC.halfX-.38&&Math.abs(z-ATTIC.z)<ATTIC.halfZ-.38;
}
