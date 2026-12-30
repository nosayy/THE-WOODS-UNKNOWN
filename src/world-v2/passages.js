import { UNDERGROUND_Z } from "./valley.js";
// Access to the campaign tunnels is subject to the same locks from both ends.
export function registerPassages({ sites, interactionSystem, isBlocked, move, cave, bunker, marker }) {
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
  for (const [id, name, x, z, unlocked, hint] of links) {
    const site = sites.find((p) => p.id === id);
    const surface = { x: site.x, z: site.z - (site.kind === "cave" ? 9 : 3.8) };
    const tunnel = { x, z: z + UNDERGROUND_Z };
    for (const [from, to, actionLabel] of [
      [surface, tunnel, "Vstúpiť do podzemia"],
      [tunnel, surface, "Vyjsť na povrch"],
    ]) {
      marker(from.x, from.z);
      interactionSystem.register({
        id: id + (from === surface ? "-in" : "-out"),
        priority: 2,
        radius: 1.75,
        getPosition: () => from,
        getPrompt: () => ({
          description: name,
          actionLabel: unlocked() ? actionLabel : hint,
          ariaLabel: actionLabel,
          disabled: !unlocked(),
        }),
        action: () => {
          if (!unlocked() || isBlocked(to.x, to.z)) return false;
          move(to.x, to.z, from === surface ? Math.PI / 2 : Math.PI);
          return true;
        },
      });
    }
  }
}
