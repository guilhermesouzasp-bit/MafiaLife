import assert from 'node:assert/strict';
import test from 'node:test';
import {
  benchPressStartsFromRight,
  evaluateBenchPressHit,
  getBenchPressBarPosition,
} from './minigames';

test('supino: ritmo alterna o lado inicial a cada acionamento', () => {
  assert.equal(benchPressStartsFromRight(0), false);
  assert.equal(benchPressStartsFromRight(1), true);
  assert.equal(benchPressStartsFromRight(2), false);
  assert.equal(benchPressStartsFromRight(3), true);

  const cycleMs = 1000;
  // Início do ciclo: esquerda numa repetição, direita na seguinte.
  assert.equal(getBenchPressBarPosition(0, cycleMs, benchPressStartsFromRight(0)), 2);
  assert.equal(getBenchPressBarPosition(0, cycleMs, benchPressStartsFromRight(1)), 98);
  assert.equal(getBenchPressBarPosition(0, cycleMs, benchPressStartsFromRight(2)), 2);
  // Meio do ciclo: lado oposto ao inicial.
  assert.equal(getBenchPressBarPosition(500, cycleMs, false), 98);
  assert.equal(getBenchPressBarPosition(500, cycleMs, true), 2);
  // Centro dourado é o mesmo dos dois lados.
  assert.equal(getBenchPressBarPosition(250, cycleMs, false), 50);
  assert.equal(getBenchPressBarPosition(250, cycleMs, true), 50);
  assert.equal(evaluateBenchPressHit(getBenchPressBarPosition(250, cycleMs, true)).quality, 'perfect');
});
