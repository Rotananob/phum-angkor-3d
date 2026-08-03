/**
 * Barrel for the Monster creatures.
 *
 * Each creature owns its own module so they can be sculpted and reviewed
 * independently; this file is the single import site for the rest of the game.
 */
import { buildBulbasaur } from './monster/Bulbasaur';
import { buildCharmander } from './monster/Charmander';
import { buildSquirtle } from './monster/Squirtle';
import { buildPidgey } from './monster/Pidgey';
import { buildRattata } from './monster/Rattata';
import type { Creature, SpeciesId, StarterId } from './monster/shared';

export { buildBulbasaur } from './monster/Bulbasaur';
export { buildCharmander } from './monster/Charmander';
export { buildSquirtle } from './monster/Squirtle';
export { buildPidgey } from './monster/Pidgey';
export { buildRattata } from './monster/Rattata';
export { buildSpiritBall, type SpiritBall } from './monster/SpiritBall';
export { STARTERS, SPECIES, type Creature, type StarterId, type SpeciesId } from './monster/shared';

/** Builds any species by id. */
export function buildCreature(id: SpeciesId): Creature {
  switch (id) {
    case 'bulbasaur': return buildBulbasaur();
    case 'charmander': return buildCharmander();
    case 'squirtle': return buildSquirtle();
    case 'pidgey': return buildPidgey();
    case 'rattata': return buildRattata();
    case 'ap':
    case 'shadow': return buildRattata(); // Fallback for ghosts
  }
}

/** Builds a starter by id. */
export function buildStarter(id: StarterId): Creature {
  return buildCreature(id);
}
