// Player-owned inventory data. UI and world pickup behavior live in the composition root.
import { GAME_CONFIG } from "../core/game-config.js";
export const ITEM_DEFINITIONS = Object.freeze({
  "first-aid-kit": Object.freeze({
    id: "first-aid-kit",
    name: "Lekárnička",
    shortLabel: "LEKÁRNIČKA",
    category: "medical",
    description: "Po 3 sekundách ošetrovania obnoví 45 bodov zdravia. Počas ošetrovania sa nehýb.",
    stackable: true,
    maxStack: 2,
    droppable: false,
  }),
  "flashlight-battery": Object.freeze({
    restoreAmount: GAME_CONFIG.FLASHLIGHT_BATTERY_RESTORE,
    id: "flashlight-battery",
    name: "Náhradná batéria",
    shortLabel: "BATÉRIA",
    category: "survival",
    description: `Jednorazovo doplní ${GAME_CONFIG.FLASHLIGHT_BATTERY_RESTORE} % energie baterky.`,
    stackable: true,
    maxStack: GAME_CONFIG.FLASHLIGHT_BATTERY_STACK_MAX,
    droppable: true,
  }),
});

export function createInventory({ definitions = ITEM_DEFINITIONS, capacity = 8, onChange = () => {} } = {}) {
  const safeCapacity = Number.isInteger(capacity) && capacity > 0 ? capacity : 8;
  const slots = Array.from({ length: safeCapacity }, () => null);

  function getItemDefinition(itemId) {
    return definitions[itemId] ?? null;
  }

  function getSnapshot() {
    return {
      capacity: safeCapacity,
      usedSlots: slots.filter(Boolean).length,
      slots: slots.map((slot) => slot ? { itemId: slot.itemId, quantity: slot.quantity } : null),
    };
  }

  function notifyChange() {
    onChange(getSnapshot());
  }

  function canAddItem(itemId, quantity = 1) {
    const definition = getItemDefinition(itemId);
    if (!definition || !Number.isInteger(quantity) || quantity <= 0) return false;
    let remaining = quantity;
    const stackLimit = definition.stackable ? definition.maxStack : 1;
    for (const slot of slots) {
      if (slot?.itemId === itemId) remaining -= Math.max(0, stackLimit - slot.quantity);
    }
    for (const slot of slots) {
      if (!slot && remaining > 0) remaining -= stackLimit;
    }
    return remaining <= 0;
  }

  function addItem(itemId, quantity = 1) {
    const definition = getItemDefinition(itemId);
    if (!definition || !Number.isInteger(quantity) || quantity <= 0) {
      return { added: 0, remaining: Math.max(0, Number(quantity) || 0) };
    }
    let remaining = quantity;
    const stackLimit = definition.stackable ? definition.maxStack : 1;

    if (definition.stackable) {
      for (const slot of slots) {
        if (slot?.itemId !== itemId || remaining <= 0) continue;
        const amount = Math.min(remaining, stackLimit - slot.quantity);
        slot.quantity += amount;
        remaining -= amount;
      }
    }

    for (let index = 0; index < slots.length && remaining > 0; index += 1) {
      if (slots[index]) continue;
      const amount = Math.min(remaining, stackLimit);
      slots[index] = { itemId, quantity: amount };
      remaining -= amount;
    }

    const added = quantity - remaining;
    if (added > 0) notifyChange();
    return { added, remaining };
  }

  function removeFromSlot(index, quantity = 1) {
    if (!Number.isInteger(index) || index < 0 || index >= slots.length
      || !Number.isInteger(quantity) || quantity <= 0 || !slots[index]) return 0;
    const slot = slots[index];
    const removed = Math.min(quantity, slot.quantity);
    slot.quantity -= removed;
    if (slot.quantity === 0) slots[index] = null;
    if (removed > 0) notifyChange();
    return removed;
  }

  function removeItem(itemId, quantity = 1) {
    if (!getItemDefinition(itemId) || !Number.isInteger(quantity) || quantity <= 0) return 0;
    let remaining = quantity;
    for (let index = slots.length - 1; index >= 0 && remaining > 0; index -= 1) {
      if (slots[index]?.itemId !== itemId) continue;
      const removed = removeFromSlot(index, remaining);
      remaining -= removed;
    }
    return quantity - remaining;
  }

  function restore(snapshot) {
    if (!snapshot || !Array.isArray(snapshot.slots) || snapshot.slots.length > safeCapacity) return false;
    const restored = Array.from({ length: safeCapacity }, () => null);
    for (let index = 0; index < snapshot.slots.length; index += 1) {
      const entry = snapshot.slots[index];
      if (entry === null) continue;
      if (!entry || typeof entry.itemId !== "string" || !Number.isInteger(entry.quantity) || entry.quantity <= 0) return false;
      const definition = getItemDefinition(entry.itemId);
      if (!definition) return false;
      const stackLimit = definition.stackable ? definition.maxStack : 1;
      if (entry.quantity > stackLimit) return false;
      restored[index] = { itemId: entry.itemId, quantity: entry.quantity };
    }
    slots.splice(0, slots.length, ...restored);
    notifyChange();
    return true;
  }

  function getCount(itemId) {
    return slots.reduce((total, slot) => total + (slot?.itemId === itemId ? slot.quantity : 0), 0);
  }

  return Object.freeze({ getItemDefinition, getSnapshot, canAddItem, addItem, removeFromSlot, removeItem, getCount, restore });
}
