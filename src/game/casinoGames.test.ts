import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  CASINO_MINIMUM_STAKE,
  ROULETTE_POCKET_ANGLE_RADIANS,
  ROULETTE_POCKET_COUNT,
  ROULETTE_RED_NUMBERS,
  ROULETTE_WHEEL_ORDER,
  SLOT_PAIR_MULTIPLIER,
  SLOT_SYMBOLS,
  describeRouletteBet,
  evaluateSlotSymbols,
  getRouletteColor,
  getRouletteColorAtAngle,
  getRouletteNumberAtAngle,
  getRouletteParity,
  getRoulettePayoutMultiplier,
  getRoulettePocketCenterAngleRadians,
  getRoulettePocketIndex,
  getSlotPaylineHalfHeight,
  getSlotReelFaceAngleRadians,
  getSlotReelFaceIndexAtRotation,
  isValidCasinoStake,
  normalizeAngleRadians,
  planRouletteSpin,
  planSlotReelRotation,
  resolveRouletteBet,
  resolveSlotMachineBet,
} from './casinoGames';

describe('Roleta europeia: casas, cores e paridade', () => {
  it('a roda contém cada número de zero a trinta e seis exatamente uma vez', () => {
    assert.equal(ROULETTE_WHEEL_ORDER.length, 37);
    assert.deepEqual(
      [...ROULETTE_WHEEL_ORDER].sort((a, b) => a - b),
      Array.from({ length: 37 }, (_, index) => index)
    );
    assert.equal(ROULETTE_WHEEL_ORDER[0], 0);
  });

  it('o zero é verde e não conta como par nem como ímpar', () => {
    assert.equal(getRouletteColor(0), 'verde');
    assert.equal(getRouletteParity(0), null);
  });

  it('os dezoito números vermelhos oficiais são vermelhos e os demais são pretos', () => {
    assert.equal(ROULETTE_RED_NUMBERS.length, 18);
    let redCount = 0;
    let blackCount = 0;
    for (let drawnNumber = 1; drawnNumber <= 36; drawnNumber += 1) {
      if (ROULETTE_RED_NUMBERS.includes(drawnNumber)) {
        assert.equal(getRouletteColor(drawnNumber), 'vermelho');
        redCount += 1;
      } else {
        assert.equal(getRouletteColor(drawnNumber), 'preto');
        blackCount += 1;
      }
    }
    assert.equal(redCount, 18);
    assert.equal(blackCount, 18);
  });

  it('cores conhecidas da roleta europeia estão corretas', () => {
    assert.equal(getRouletteColor(1), 'vermelho');
    assert.equal(getRouletteColor(2), 'preto');
    assert.equal(getRouletteColor(10), 'preto');
    assert.equal(getRouletteColor(11), 'preto');
    assert.equal(getRouletteColor(18), 'vermelho');
    assert.equal(getRouletteColor(19), 'vermelho');
    assert.equal(getRouletteColor(28), 'preto');
    assert.equal(getRouletteColor(29), 'preto');
    assert.equal(getRouletteColor(36), 'vermelho');
  });

  it('a paridade segue o número sorteado', () => {
    assert.equal(getRouletteParity(2), 'par');
    assert.equal(getRouletteParity(7), 'impar');
    assert.equal(getRouletteParity(36), 'par');
    assert.equal(getRouletteParity(35), 'impar');
  });

  it('rejeita números fora do intervalo da roleta', () => {
    assert.throws(() => getRouletteColor(37), RangeError);
    assert.throws(() => getRouletteColor(-1), RangeError);
    assert.throws(() => getRouletteParity(1.5), RangeError);
  });
});

describe('Roleta europeia: resolução das apostas', () => {
  it('aposta em vermelho vence no vermelho e retorna duas vezes o valor apostado', () => {
    const result = resolveRouletteBet(250, { kind: 'cor', color: 'vermelho' }, 7);
    assert.equal(result.won, true);
    assert.equal(result.drawnNumber, 7);
    assert.equal(result.drawnColor, 'vermelho');
    assert.equal(result.payoutMultiplier, 2);
    assert.equal(result.totalReturn, 500);
    assert.equal(result.netDelta, 250);
  });

  it('aposta em vermelho perde no preto', () => {
    const result = resolveRouletteBet(250, { kind: 'cor', color: 'vermelho' }, 8);
    assert.equal(result.won, false);
    assert.equal(result.totalReturn, 0);
    assert.equal(result.netDelta, -250);
  });

  it('aposta em preto vence no preto e perde no vermelho', () => {
    assert.equal(resolveRouletteBet(100, { kind: 'cor', color: 'preto' }, 8).won, true);
    assert.equal(resolveRouletteBet(100, { kind: 'cor', color: 'preto' }, 9).won, false);
  });

  it('aposta em par vence no par e perde no ímpar', () => {
    const win = resolveRouletteBet(500, { kind: 'paridade', parity: 'par' }, 12);
    assert.equal(win.won, true);
    assert.equal(win.totalReturn, 1000);
    assert.equal(win.netDelta, 500);
    const loss = resolveRouletteBet(500, { kind: 'paridade', parity: 'par' }, 13);
    assert.equal(loss.won, false);
    assert.equal(loss.netDelta, -500);
  });

  it('aposta em ímpar vence no ímpar e perde no par', () => {
    assert.equal(resolveRouletteBet(100, { kind: 'paridade', parity: 'impar' }, 13).won, true);
    assert.equal(resolveRouletteBet(100, { kind: 'paridade', parity: 'impar' }, 12).won, false);
  });

  it('o zero verde faz cor e paridade perderem', () => {
    const colorBet = resolveRouletteBet(1000, { kind: 'cor', color: 'vermelho' }, 0);
    assert.equal(colorBet.won, false);
    assert.equal(colorBet.drawnColor, 'verde');
    assert.equal(colorBet.netDelta, -1000);

    const blackBet = resolveRouletteBet(1000, { kind: 'cor', color: 'preto' }, 0);
    assert.equal(blackBet.won, false);

    const evenBet = resolveRouletteBet(1000, { kind: 'paridade', parity: 'par' }, 0);
    assert.equal(evenBet.won, false);
    assert.equal(evenBet.drawnParity, null);

    const oddBet = resolveRouletteBet(1000, { kind: 'paridade', parity: 'impar' }, 0);
    assert.equal(oddBet.won, false);
  });

  it('aposta em número exato retorna trinta e seis vezes o valor apostado', () => {
    const result = resolveRouletteBet(100, { kind: 'numero', number: 17 }, 17);
    assert.equal(result.won, true);
    assert.equal(result.payoutMultiplier, 36);
    assert.equal(result.totalReturn, 3600);
    assert.equal(result.netDelta, 3500);
  });

  it('aposta em número exato perde quando cai outro número da mesma cor', () => {
    const result = resolveRouletteBet(100, { kind: 'numero', number: 17 }, 19);
    assert.equal(result.won, false);
    assert.equal(result.totalReturn, 0);
    assert.equal(result.netDelta, -100);
  });

  it('aposta no zero exato vence quando a bolinha para no zero verde', () => {
    const result = resolveRouletteBet(100, { kind: 'numero', number: 0 }, 0);
    assert.equal(result.won, true);
    assert.equal(result.totalReturn, 3600);
  });

  it('o gerador injetável cobre os extremos zero e trinta e seis', () => {
    const lowest = resolveRouletteBet(100, { kind: 'numero', number: 0 }, () => 0);
    assert.equal(lowest.drawnNumber, 0);
    assert.equal(lowest.won, true);

    const highest = resolveRouletteBet(100, { kind: 'numero', number: 36 }, () => 0.999999);
    assert.equal(highest.drawnNumber, 36);
    assert.equal(highest.won, true);

    const middle = resolveRouletteBet(100, { kind: 'cor', color: 'preto' }, () => 18.5 / 37);
    assert.equal(middle.drawnNumber, 18);
    assert.equal(middle.drawnColor, 'vermelho');
    assert.equal(middle.won, false);
  });

  it('descreve as apostas sem abreviações e informa o multiplicador correto', () => {
    assert.equal(describeRouletteBet({ kind: 'cor', color: 'vermelho' }), 'Vermelho');
    assert.equal(describeRouletteBet({ kind: 'cor', color: 'preto' }), 'Preto');
    assert.equal(describeRouletteBet({ kind: 'paridade', parity: 'par' }), 'Par');
    assert.equal(describeRouletteBet({ kind: 'paridade', parity: 'impar' }), 'Ímpar');
    assert.equal(describeRouletteBet({ kind: 'numero', number: 7 }), 'Número 7');
    assert.equal(getRoulettePayoutMultiplier({ kind: 'cor', color: 'preto' }), 2);
    assert.equal(getRoulettePayoutMultiplier({ kind: 'paridade', parity: 'par' }), 2);
    assert.equal(getRoulettePayoutMultiplier({ kind: 'numero', number: 7 }), 36);
  });

  it('rejeita aposta abaixo do mínimo e número exato inválido', () => {
    assert.equal(CASINO_MINIMUM_STAKE, 100);
    assert.equal(isValidCasinoStake(99), false);
    assert.equal(isValidCasinoStake(100), true);
    assert.throws(
      () => resolveRouletteBet(99, { kind: 'cor', color: 'vermelho' }, 7),
      RangeError
    );
    assert.throws(
      () => resolveRouletteBet(100, { kind: 'numero', number: 37 }, 7),
      RangeError
    );
    assert.throws(
      () => resolveRouletteBet(100, { kind: 'cor', color: 'vermelho' }, 40),
      RangeError
    );
  });
});

describe('Roleta europeia: coerência entre ângulo final e casa indicada', () => {
  const rotorAngles = [0, 0.37, Math.PI / 3, Math.PI, -2.9, 25.4, -100.75];

  it('todas as trinta e sete casas: centro da casa devolve o próprio número e a própria cor', () => {
    assert.equal(ROULETTE_POCKET_COUNT, 37);
    for (let drawnNumber = 0; drawnNumber <= 36; drawnNumber += 1) {
      for (const rotorAngle of rotorAngles) {
        const ballAngle = getRoulettePocketCenterAngleRadians(drawnNumber, rotorAngle);
        assert.equal(
          getRouletteNumberAtAngle(ballAngle, rotorAngle),
          drawnNumber,
          `número ${drawnNumber} com rotor em ${rotorAngle}`
        );
        assert.equal(
          getRouletteColorAtAngle(ballAngle, rotorAngle),
          getRouletteColor(drawnNumber),
          `cor do número ${drawnNumber} com rotor em ${rotorAngle}`
        );
      }
    }
  });

  it('o índice da casa segue a ordem europeia da roda', () => {
    ROULETTE_WHEEL_ORDER.forEach((drawnNumber, pocketIndex) => {
      assert.equal(getRoulettePocketIndex(drawnNumber), pocketIndex);
    });
    assert.equal(getRoulettePocketIndex(0), 0);
    assert.equal(getRoulettePocketIndex(32), 1);
    assert.equal(getRoulettePocketIndex(26), 36);
  });

  it('dentro da casa, perto das bordas, o número continua sendo o da casa', () => {
    const halfPocket = ROULETTE_POCKET_ANGLE_RADIANS / 2;
    for (let drawnNumber = 0; drawnNumber <= 36; drawnNumber += 1) {
      const rotorAngle = 1.234;
      const center = getRoulettePocketCenterAngleRadians(drawnNumber, rotorAngle);
      for (const offset of [-halfPocket + 1e-9, -halfPocket / 2, 0, halfPocket / 2, halfPocket - 1e-9]) {
        assert.equal(getRouletteNumberAtAngle(center + offset, rotorAngle), drawnNumber);
        assert.equal(
          getRouletteColorAtAngle(center + offset, rotorAngle),
          getRouletteColor(drawnNumber)
        );
      }
    }
  });

  it('logo além da borda, o número passa a ser o da casa vizinha na ordem da roda', () => {
    const halfPocket = ROULETTE_POCKET_ANGLE_RADIANS / 2;
    for (let pocketIndex = 0; pocketIndex < ROULETTE_POCKET_COUNT; pocketIndex += 1) {
      const drawnNumber = ROULETTE_WHEEL_ORDER[pocketIndex];
      const rotorAngle = -0.87;
      const center = getRoulettePocketCenterAngleRadians(drawnNumber, rotorAngle);
      const nextNumber = ROULETTE_WHEEL_ORDER[(pocketIndex + 1) % ROULETTE_POCKET_COUNT];
      const previousNumber =
        ROULETTE_WHEEL_ORDER[(pocketIndex + ROULETTE_POCKET_COUNT - 1) % ROULETTE_POCKET_COUNT];
      assert.equal(
        getRouletteNumberAtAngle(center + halfPocket + 1e-6, rotorAngle),
        nextNumber
      );
      assert.equal(
        getRouletteNumberAtAngle(center - halfPocket - 1e-6, rotorAngle),
        previousNumber
      );
    }
  });

  it('o plano de giro termina exatamente na casa sorteada, para todas as casas', () => {
    const startPairs: Array<[number, number]> = [
      [0, 0],
      [2.5, -7.25],
      [-40.2, 130.9],
      [1000.5, -999.25],
    ];
    const extras = [0, 0.01, 1.7, Math.PI, 6.28];
    for (let drawnNumber = 0; drawnNumber <= 36; drawnNumber += 1) {
      for (const [rotorStart, ballStart] of startPairs) {
        for (const rotorExtraAngleRadians of extras) {
          const plan = planRouletteSpin({
            drawnNumber,
            currentRotorAngleRadians: rotorStart,
            currentBallAngleRadians: ballStart,
            rotorTurns: 3,
            ballTurns: 5,
            rotorExtraAngleRadians,
          });
          // A bolinha para sobre o centro da casa sorteada: o ângulo relativo
          // final é o índice da casa multiplicado pelo passo angular.
          const relativeEnd = normalizeAngleRadians(
            plan.ballEndAngleRadians - plan.rotorEndAngleRadians
          );
          const expectedRelative = normalizeAngleRadians(
            plan.pocketIndex * ROULETTE_POCKET_ANGLE_RADIANS
          );
          assert.ok(
            Math.abs(normalizeAngleRadians(relativeEnd - expectedRelative + Math.PI) - Math.PI) < 1e-9,
            `casa ${drawnNumber}: ângulo relativo final ${relativeEnd} diferente de ${expectedRelative}`
          );
          // E a leitura ângulo → casa devolve número e cor sorteados.
          assert.equal(
            getRouletteNumberAtAngle(plan.ballEndAngleRadians, plan.rotorEndAngleRadians),
            drawnNumber
          );
          assert.equal(
            getRouletteColorAtAngle(plan.ballEndAngleRadians, plan.rotorEndAngleRadians),
            getRouletteColor(drawnNumber)
          );
          // Rotor avança pelo menos três voltas; bolinha orbita ao contrário
          // pelo menos cinco voltas.
          assert.ok(plan.rotorEndAngleRadians - plan.rotorStartAngleRadians >= 3 * Math.PI * 2);
          assert.ok(plan.ballStartAngleRadians - plan.ballEndAngleRadians >= 5 * Math.PI * 2);
          assert.ok(plan.ballStartAngleRadians - plan.ballEndAngleRadians < 6 * Math.PI * 2);
        }
      }
    }
  });

  it('giros consecutivos encadeados continuam coerentes casa a casa', () => {
    let rotorAngle = 0;
    let ballAngle = 0;
    for (let spin = 0; spin < 74; spin += 1) {
      const drawnNumber = ROULETTE_WHEEL_ORDER[spin % ROULETTE_POCKET_COUNT];
      const plan = planRouletteSpin({
        drawnNumber,
        currentRotorAngleRadians: rotorAngle,
        currentBallAngleRadians: ballAngle,
        rotorExtraAngleRadians: (spin * 0.61803398875) % (Math.PI * 2),
      });
      assert.equal(
        getRouletteNumberAtAngle(plan.ballEndAngleRadians, plan.rotorEndAngleRadians),
        drawnNumber
      );
      assert.equal(
        getRouletteColorAtAngle(plan.ballEndAngleRadians, plan.rotorEndAngleRadians),
        getRouletteColor(drawnNumber)
      );
      rotorAngle = plan.rotorEndAngleRadians;
      ballAngle = plan.ballEndAngleRadians;
    }
  });
});

describe('Caça-níquel: geometria dos cilindros e da linha de pagamento', () => {
  it('toda face para exatamente de frente ao fim da rotação planejada', () => {
    const facesPerReel = 12;
    for (let faceIndex = 0; faceIndex < facesPerReel; faceIndex += 1) {
      for (const currentRotation of [0, 1.3, -8.9, 250.75]) {
        const endRotation = planSlotReelRotation({
          faceIndex,
          facesPerReel,
          currentRotationRadians: currentRotation,
          fullTurns: 4,
        });
        assert.equal(getSlotReelFaceIndexAtRotation(endRotation, facesPerReel), faceIndex);
        assert.ok(endRotation - currentRotation >= 4 * Math.PI * 2);
        assert.ok(endRotation - currentRotation < 5 * Math.PI * 2);
        const targetAngle = getSlotReelFaceAngleRadians(faceIndex, facesPerReel);
        assert.ok(
          Math.abs(normalizeAngleRadians(endRotation - targetAngle + Math.PI) - Math.PI) < 1e-9,
          `face ${faceIndex}: rotação final fora do centro`
        );
      }
    }
  });

  it('a meia-altura da linha de pagamento é o raio vezes o seno de meio passo', () => {
    assert.ok(Math.abs(getSlotPaylineHalfHeight(1, 12) - Math.sin(Math.PI / 12)) < 1e-12);
    assert.ok(Math.abs(getSlotPaylineHalfHeight(0.95, 12) - 0.95 * Math.sin(Math.PI / 12)) < 1e-12);
    // Com doze faces, a faixa central ocupa exatamente um doze avos da volta:
    // a linha dourada encosta na borda entre a face central e a vizinha.
    const halfHeight = getSlotPaylineHalfHeight(2, 12);
    assert.ok(Math.abs(Math.asin(halfHeight / 2) - Math.PI / 12) < 1e-12);
    assert.throws(() => getSlotPaylineHalfHeight(0, 12), RangeError);
    assert.throws(() => getSlotPaylineHalfHeight(1, 0), RangeError);
  });
});

describe('Caça-níquel: tabela de prêmios e resolução', () => {
  it('a tabela define seis símbolos com pesos e prêmios de trinca decrescentes', () => {
    assert.equal(SLOT_SYMBOLS.length, 6);
    assert.deepEqual(
      SLOT_SYMBOLS.map((symbol) => symbol.id),
      ['sete', 'diamante', 'coroa', 'sino', 'cerejas', 'limao']
    );
    for (let index = 1; index < SLOT_SYMBOLS.length; index += 1) {
      assert.ok(SLOT_SYMBOLS[index].weight >= SLOT_SYMBOLS[index - 1].weight);
      assert.ok(
        SLOT_SYMBOLS[index].tripleMultiplier < SLOT_SYMBOLS[index - 1].tripleMultiplier
      );
    }
  });

  it('trinca do Sete da Sorte retorna cinquenta vezes o valor apostado', () => {
    const result = resolveSlotMachineBet(100, ['sete', 'sete', 'sete']);
    assert.equal(result.outcomeKind, 'trinca');
    assert.equal(result.winningSymbol, 'sete');
    assert.equal(result.won, true);
    assert.equal(result.refunded, false);
    assert.equal(result.payoutMultiplier, 50);
    assert.equal(result.totalReturn, 5000);
    assert.equal(result.netDelta, 4900);
  });

  it('cada trinca paga exatamente o valor da tabela de prêmios', () => {
    for (const symbol of SLOT_SYMBOLS) {
      const result = resolveSlotMachineBet(200, [symbol.id, symbol.id, symbol.id]);
      assert.equal(result.outcomeKind, 'trinca');
      assert.equal(result.payoutMultiplier, symbol.tripleMultiplier);
      assert.equal(result.totalReturn, 200 * symbol.tripleMultiplier);
      assert.equal(result.netDelta, 200 * symbol.tripleMultiplier - 200);
    }
  });

  it('qualquer par devolve exatamente o valor apostado, em qualquer posição', () => {
    const pairs: Array<Parameters<typeof resolveSlotMachineBet>[1]> = [
      ['cerejas', 'cerejas', 'limao'],
      ['cerejas', 'limao', 'cerejas'],
      ['limao', 'cerejas', 'cerejas'],
    ];
    for (const symbols of pairs) {
      const result = resolveSlotMachineBet(250, symbols);
      assert.equal(result.outcomeKind, 'par');
      assert.equal(result.winningSymbol, 'cerejas');
      assert.equal(result.won, false);
      assert.equal(result.refunded, true);
      assert.equal(result.payoutMultiplier, SLOT_PAIR_MULTIPLIER);
      assert.equal(result.totalReturn, 250);
      assert.equal(result.netDelta, 0);
    }
  });

  it('três símbolos diferentes perdem a aposta inteira', () => {
    const result = resolveSlotMachineBet(500, ['sete', 'diamante', 'coroa']);
    assert.equal(result.outcomeKind, 'semPremio');
    assert.equal(result.winningSymbol, null);
    assert.equal(result.won, false);
    assert.equal(result.refunded, false);
    assert.equal(result.payoutMultiplier, 0);
    assert.equal(result.totalReturn, 0);
    assert.equal(result.netDelta, -500);
    assert.deepEqual(result.symbolLabels, ['Sete da Sorte', 'Diamante', 'Coroa']);
  });

  it('a avaliação pura distingue trinca, par e rodada sem prêmio', () => {
    assert.deepEqual(evaluateSlotSymbols(['sino', 'sino', 'sino']), {
      outcomeKind: 'trinca',
      winningSymbol: 'sino',
      payoutMultiplier: 12,
    });
    assert.deepEqual(evaluateSlotSymbols(['sino', 'limao', 'sino']), {
      outcomeKind: 'par',
      winningSymbol: 'sino',
      payoutMultiplier: 1,
    });
    assert.deepEqual(evaluateSlotSymbols(['sino', 'limao', 'coroa']), {
      outcomeKind: 'semPremio',
      winningSymbol: null,
      payoutMultiplier: 0,
    });
  });

  it('o gerador injetável sorteia um símbolo por cilindro conforme os pesos', () => {
    const rolls = [0, 0.45, 0.999999];
    let callIndex = 0;
    const result = resolveSlotMachineBet(100, () => rolls[callIndex++]);
    // Peso total vinte: zero cai no Sete da Sorte, metade cai no Sino Dourado
    // e o extremo superior cai no Limão.
    assert.deepEqual(result.symbols, ['sete', 'sino', 'limao']);
    assert.equal(callIndex, 3);
  });

  it('rejeita aposta abaixo do mínimo do cassino', () => {
    assert.throws(() => resolveSlotMachineBet(50, ['sete', 'sete', 'sete']), RangeError);
    assert.throws(() => resolveSlotMachineBet(Number.NaN, () => 0), RangeError);
  });
});
