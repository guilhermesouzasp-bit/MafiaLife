import assert from 'node:assert/strict';
import test from 'node:test';
import { DEFAULT_AVATAR } from '../src/game/constants';
import { createOnlineGameSave } from './gameSaves';

test('ID do save online é UUID válido e corresponde ao lifeId persistido', () => {
  const save = createOnlineGameSave({
    firstName: 'Teste',
    lastName: 'Online',
    birthCity: 'New Nort',
    country: 'New Nort',
    avatar: DEFAULT_AVATAR,
    startingOrigin: 'associado',
    startingAge: 24,
  });

  assert.match(save.id, /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i);
  assert.equal(save.state.lifeId, save.id);
});
