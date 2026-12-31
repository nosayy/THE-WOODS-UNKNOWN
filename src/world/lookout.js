// The pad enclosed by the tower fence is reserved for the deck in XZ navigation.
export const DECK_Y = 12.225;
export const DECK_LIMIT = 2.48;
export function onDeck(tower, x, z) {
  return Math.max(Math.abs(x - tower.x), Math.abs(z - tower.z)) <= DECK_LIMIT;
}

export function registerLadder({ tower, interactionSystem, player, move, isBlocked, isOccupied=()=>false }) {
  const foot = { x: tower.x, z: tower.z + 4.1 };
  const landing = { x: tower.x, z: tower.z + 2.1 };
  const upstairs = () => onDeck(tower, player.x, player.z);
  interactionSystem.register({
    id: "watchtower-ladder",
    radius: 1.65,
    priority: 4,
    getPosition: () => (upstairs() ? landing : foot),
    getPrompt: () => {
      const down=upstairs(),blocked=down&&(isBlocked(foot.x,foot.z)||isOccupied(foot.x,foot.z));
      const actionLabel = blocked?"POČKAJ / VÝCHOD BLOKOVANÝ":down ? "ZOSTÚPIŤ" : "VYLIEZŤ NA OCHODZU";
      return { description: "STRÁŽNA VEŽA / REBRÍK", actionLabel, ariaLabel: actionLabel, disabled: blocked };
    },
    action: () => {
      const down = upstairs();
      const target = down ? foot : landing;
      if (down && (isBlocked(target.x, target.z)||isOccupied(target.x,target.z))) return false;
      move(target.x, target.z, down ? Math.PI : Math.PI / 2);
      return true;
    },
  });
}
