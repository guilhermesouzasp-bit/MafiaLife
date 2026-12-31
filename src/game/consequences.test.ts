import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

test('sistema de repercussões não existe mais no jogo', () => {
  const engine = fs.readFileSync(path.join(process.cwd(), 'src/game/engine.ts'), 'utf8');
  assert.ok(!engine.includes('tickConsequences'));
  assert.ok(!engine.includes('scheduleFamilyMurderSuspicion'));
  // Arquivo morto esvaziado: trava a ausência de import/uso, sem exigir o arquivo.
  const walk = (dir: string): string[] =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
      const full = path.join(dir, entry.name);
      return entry.isDirectory() ? walk(full) : [full];
    });
  const sources = walk(path.join(process.cwd(), 'src')).filter(
    (file) =>
      /\.(ts|tsx)$/.test(file) &&
      !file.endsWith('.test.ts') &&
      !file.endsWith(path.join('game', 'consequences.ts')) &&
      !file.endsWith('RepercussionsPanel.tsx')
  );
  for (const file of sources) {
    const content = fs.readFileSync(file, 'utf8');
    assert.ok(!/from\s+['"][^'"]*consequences['"]/.test(content), file);
    assert.ok(!/from\s+['"][^'"]*RepercussionsPanel['"]/.test(content), file);
    assert.ok(!content.includes('PendingConsequence'), file);
    assert.ok(!content.includes('performConsequenceAction'), file);
  }
});
