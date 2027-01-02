import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  EXTORTION_MAX_DEMAND,
  EXTORTION_MIN_DEMAND,
  EXTORTION_PERSONALITIES,
  EXTORTION_PRESSURE_STEPS,
  advanceExtortionProtections,
  classifyExtortionDemand,
  clampExtortionDemand,
  createExtortionSeededRng,
  createExtortionProtection,
  extortionAcceptanceChance,
  extortionBreakChance,
  extortionDenounceChance,
  extortionPoliceChance,
  generateExtortionTargets,
  resolveExtortionAttempt,
  sustainableMonthlyAmount,
} from './extortion';
import { ExtortionProtection } from './types';

/** Gerador determinístico simples para os testes. */
function seededRng(seed: number): () => number {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function makeProtection(overrides: Partial<ExtortionProtection> = {}): ExtortionProtection {
  return {
    id: 'protecao_teste',
    businessType: 'Padaria',
    businessName: 'Padaria do Bairro',
    ownerName: 'Maria Ferreira',
    monthlyAmount: 2000,
    fear: 60,
    resentment: 10,
    wealth: 50,
    personality: 'pragmatico',
    broken: false,
    monthsPaid: 0,
    ...overrides,
  };
}

describe('Extorsão: geração de comércios alvo', () => {
  it('mesma semente gera os mesmos alvos no cliente e no servidor', () => {
    const seed = 'life-123:round-7';
    const clientTargets = generateExtortionTargets(10, createExtortionSeededRng(seed));
    const serverTargets = generateExtortionTargets(10, createExtortionSeededRng(seed));
    assert.deepEqual(clientTargets, serverTargets);
  });

  it('gera comércios distintos com dono, medo, riqueza e personalidade válidos', () => {
    const targets = generateExtortionTargets(6, seededRng(42));
    assert.equal(targets.length, 6);
    const businessTypes = new Set(targets.map((target) => target.businessType));
    assert.equal(businessTypes.size, 6);
    for (const target of targets) {
      assert.ok(target.businessName.length > 0);
      assert.ok(target.ownerName.includes(' '));
      assert.ok(target.ownerAge >= 32 && target.ownerAge <= 65);
      assert.ok(target.fear >= 2 && target.fear <= 98);
      assert.ok(target.wealth >= 2 && target.wealth <= 98);
      assert.ok(EXTORTION_PERSONALITIES[target.personality]);
    }
  });

  it('dono medroso começa com mais medo que dono teimoso do mesmo comércio', () => {
    assert.ok(
      EXTORTION_PERSONALITIES.medroso.fearModifier >
        EXTORTION_PERSONALITIES.teimoso.fearModifier
    );
    assert.ok(
      EXTORTION_PERSONALITIES.medroso.acceptModifier >
        EXTORTION_PERSONALITIES.teimoso.acceptModifier
    );
  });
});

describe('Extorsão: valor exigido e sustentabilidade', () => {
  it('limita o valor exigido entre $1.000 e $10.000 em degraus de $500', () => {
    assert.equal(clampExtortionDemand(200), EXTORTION_MIN_DEMAND);
    assert.equal(clampExtortionDemand(99999), EXTORTION_MAX_DEMAND);
    assert.equal(clampExtortionDemand(2740), 2500);
    assert.equal(clampExtortionDemand(2760), 3000);
  });

  it('comércio mais rico sustenta valor mensal maior', () => {
    assert.ok(sustainableMonthlyAmount(90) > sustainableMonthlyAmount(50));
    assert.ok(sustainableMonthlyAmount(50) > sustainableMonthlyAmount(15));
    assert.ok(sustainableMonthlyAmount(15) >= EXTORTION_MIN_DEMAND);
    assert.ok(sustainableMonthlyAmount(100) <= EXTORTION_MAX_DEMAND);
  });

  it('classifica o valor conforme o peso sobre a riqueza do comércio', () => {
    // Riqueza 50 sustenta $5.000 por rodada.
    assert.equal(sustainableMonthlyAmount(50), 5000);
    assert.equal(classifyExtortionDemand(3000, 50), 'sustentavel');
    assert.equal(classifyExtortionDemand(5000, 50), 'pesado');
    assert.equal(classifyExtortionDemand(7000, 50), 'abusivo');
    assert.equal(classifyExtortionDemand(10000, 50), 'insustentavel');
    assert.equal(classifyExtortionDemand(10000, 15), 'insustentavel');
  });
});

describe('Extorsão: chance de aceitação', () => {
  const base = { fear: 50, wealth: 50, personality: 'pragmatico' as const, amount: 4000, pressureLevel: 0 };

  it('medo maior aumenta a aceitação', () => {
    const lowFear = extortionAcceptanceChance({ ...base, fear: 10 });
    const highFear = extortionAcceptanceChance({ ...base, fear: 90 });
    assert.ok(highFear > lowFear);
  });

  it('valor exigido maior reduz a aceitação', () => {
    const cheap = extortionAcceptanceChance({ ...base, amount: 1000 });
    const expensive = extortionAcceptanceChance({ ...base, amount: 10000 });
    assert.ok(cheap > expensive);
  });

  it('personalidade afeta a aceitação: medroso aceita mais que teimoso e protegido', () => {
    const fearful = extortionAcceptanceChance({ ...base, personality: 'medroso' });
    const stubborn = extortionAcceptanceChance({ ...base, personality: 'teimoso' });
    const protectedOwner = extortionAcceptanceChance({
      ...base,
      personality: 'protegido_por_outra_familia',
    });
    assert.ok(fearful > stubborn);
    assert.ok(fearful > protectedOwner);
  });

  it('subir a escada de pressão aumenta a aceitação', () => {
    const polite = extortionAcceptanceChance({ ...base, pressureLevel: 0 });
    const aggression = extortionAcceptanceChance({ ...base, pressureLevel: 3 });
    assert.ok(aggression > polite);
  });

  it('valor insustentável quase nunca é aceito, mesmo com medo máximo', () => {
    const chance = extortionAcceptanceChance({
      fear: 100,
      wealth: 10,
      personality: 'medroso',
      amount: 10000,
      pressureLevel: 3,
    });
    assert.ok(chance <= 0.12);
  });
});

describe('Extorsão: escada de pressão e polícia', () => {
  it('cada degrau sobe medo, rancor, calor policial e chance de polícia', () => {
    for (let level = 1; level < EXTORTION_PRESSURE_STEPS.length; level += 1) {
      const previous = EXTORTION_PRESSURE_STEPS[level - 1];
      const current = EXTORTION_PRESSURE_STEPS[level];
      assert.ok(current.fearGain > previous.fearGain);
      assert.ok(current.resentmentGain > previous.resentmentGain);
      assert.ok(current.suspicionMultiplier > previous.suspicionMultiplier);
      assert.ok(current.policeChance > previous.policeChance);
    }
    assert.deepEqual(
      EXTORTION_PRESSURE_STEPS.map((step) => step.label),
      ['Conversa educada', 'Ameaça velada', 'Quebrar a vitrine', 'Agressão ao dono']
    );
  });

  it('parente de policial chama a polícia com mais facilidade', () => {
    const relative = extortionPoliceChance({ personality: 'parente_de_policial', pressureLevel: 2 });
    const fearful = extortionPoliceChance({ personality: 'medroso', pressureLevel: 2 });
    assert.ok(relative > fearful);
  });

  it('quebrar a vitrine danifica a riqueza do comércio', () => {
    const result = resolveExtortionAttempt({
      target: { fear: 40, wealth: 60, personality: 'teimoso' },
      amount: 9000,
      pressureLevel: 2,
      rng: () => 0.99,
    });
    assert.equal(result.outcome, 'refused');
    assert.equal(result.wealthAfter, 54);
    assert.equal(result.fearAfter, 61);
    assert.ok(result.resentmentAfter > 0);
  });

  it('dono medroso com valor sustentável aceita já na conversa educada', () => {
    const result = resolveExtortionAttempt({
      target: { fear: 85, wealth: 60, personality: 'medroso' },
      amount: 2000,
      pressureLevel: 0,
      rng: () => 0.5,
    });
    assert.equal(result.outcome, 'accepted');
  });

  it('polícia pode aparecer e encerrar a tentativa em prisão', () => {
    const result = resolveExtortionAttempt({
      target: { fear: 30, wealth: 50, personality: 'parente_de_policial' },
      amount: 5000,
      pressureLevel: 3,
      rng: () => 0.01,
    });
    assert.equal(result.outcome, 'police');
    assert.equal(result.suspicionMultiplier, 1.4);
  });
});

describe('Extorsão: proteção recorrente', () => {
  it('cria a proteção com valor limitado e atributos dentro da faixa', () => {
    const [target] = generateExtortionTargets(1, seededRng(7));
    const protection = createExtortionProtection({
      target,
      amount: 12345,
      fear: 140,
      resentment: -5,
      wealth: 55,
      rng: seededRng(9),
    });
    assert.equal(protection.monthlyAmount, EXTORTION_MAX_DEMAND);
    assert.equal(protection.fear, 100);
    assert.equal(protection.resentment, 0);
    assert.equal(protection.broken, false);
    assert.equal(protection.businessName, target.businessName);
  });

  it('proteção sustentável paga todo mês e o medo arrefece aos poucos', () => {
    const protection = makeProtection({ monthlyAmount: 2000, wealth: 50, fear: 60, resentment: 20 });
    const result = advanceExtortionProtections([protection], () => 0.99);
    assert.equal(result.totalPaid, 2000);
    assert.equal(result.payments.length, 1);
    assert.equal(result.protections[0].fear, 57);
    assert.equal(result.protections[0].resentment, 16);
    assert.equal(result.protections[0].monthsPaid, 1);
    assert.equal(result.protections[0].broken, false);
  });

  it('valor abusivo sobe o rancor e desgasta a riqueza do comércio', () => {
    // Riqueza 30 sustenta $3.200; cobrar $8.000 sufoca o comércio.
    const protection = makeProtection({ monthlyAmount: 8000, wealth: 30, fear: 80, resentment: 10 });
    const result = advanceExtortionProtections([protection], () => 0.99);
    assert.ok(result.protections[0].resentment > 10);
    assert.equal(result.protections[0].wealth, 26);
  });

  it('comércio extorquido demais pode quebrar e para de pagar', () => {
    const protection = makeProtection({
      monthlyAmount: 10000,
      wealth: 12,
      fear: 90,
      resentment: 60,
    });
    assert.ok(extortionBreakChance(protection) > 0.3);
    const result = advanceExtortionProtections([protection], () => 0.01);
    assert.equal(result.totalPaid, 0);
    assert.equal(result.brokenNow.length, 1);
    assert.equal(result.protections[0].broken, true);

    // Depois de quebrado, continua sem pagar nas rodadas seguintes.
    const nextMonth = advanceExtortionProtections(result.protections, () => 0.99);
    assert.equal(nextMonth.totalPaid, 0);
    assert.equal(nextMonth.payments.length, 0);
  });

  it('dono com rancor alto e medo baixo pode denunciar à polícia', () => {
    const protection = makeProtection({
      monthlyAmount: 6000,
      wealth: 60,
      fear: 20,
      resentment: 95,
      personality: 'parente_de_policial',
    });
    assert.ok(extortionDenounceChance(protection) > 0.1);
    const result = advanceExtortionProtections([protection], () => 0.01);
    assert.equal(result.denouncedNow.length, 1);
    assert.equal(result.totalPaid, 0);
    assert.equal(result.protections[0].broken, true);
  });

  it('dono com medo alto não denuncia mesmo com rancor alto', () => {
    const protection = makeProtection({ fear: 80, resentment: 95 });
    assert.equal(extortionDenounceChance(protection), 0);
  });

  it('save antigo sem proteções avança sem pagamento e sem erro', () => {
    const result = advanceExtortionProtections(undefined, () => 0.5);
    assert.deepEqual(result.protections, []);
    assert.equal(result.totalPaid, 0);
  });

  it('soma os pagamentos de vários comércios protegidos', () => {
    const first = makeProtection({ id: 'protecao_um', monthlyAmount: 1500, wealth: 40 });
    const second = makeProtection({
      id: 'protecao_dois',
      businessName: 'Bar do Zé',
      monthlyAmount: 3000,
      wealth: 60,
    });
    const result = advanceExtortionProtections([first, second], () => 0.99);
    assert.equal(result.totalPaid, 4500);
    assert.equal(result.payments.length, 2);
  });
});
