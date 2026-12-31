import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('sistema de repercussões não existe mais no jogo', () => {
  const engine = fs.readFileSync(path.join(process.cwd(), 'src/game/engine.ts'), 'utf8');
  assert.ok(!engine.includes('tickConsequences'));
  assert.ok(!engine.includes('scheduleFamilyMurderSuspicion'));
  const consequences = fs.readFileSync(path.join(process.cwd(), 'src/game/consequences.ts'), 'utf8');
  assert.ok(!consequences.includes('PendingConsequence'));
  assert.ok(!consequences.includes('performConsequenceAction'));
});
