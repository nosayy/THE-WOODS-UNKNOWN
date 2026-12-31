// Keep the entrypoint-specific database name stable across upgrades.
import { createSaveRepository } from './save-core.js';
export { SAVE_SCHEMA_VERSION } from './save-core.js';
const DATABASE_NAME = "the-woods-unknown-predator-v4-test-saves";
export function createSaveSystem() { return createSaveRepository(DATABASE_NAME); }
