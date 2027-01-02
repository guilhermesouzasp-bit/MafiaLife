import { randomUUID } from 'node:crypto';
import { createNewLife, type CreateCharacterInput } from '../src/game/engine';

export function createOnlineGameSave(character: CreateCharacterInput) {
  const state = createNewLife(character);
  const id = randomUUID();
  state.lifeId = id;
  return { id, state };
}
