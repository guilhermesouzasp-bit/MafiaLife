import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { buildConversation } from './conversation';
import {
  BLUES_REAL_MUSIC_DATA_URI,
  JAZZ_REAL_MUSIC_DATA_URI,
  RAGTIME_REAL_MUSIC_DATA_URI,
  TANGO_REAL_MUSIC_DATA_URI,
} from './realMusic';
import {
  BOXING_BELL_VOLUME,
  LISTENING_MUSIC_STYLES,
  POLICE_SIREN_VOLUME,
  playVinylMusic,
} from './sound';

const read = (relative: string) => fs.readFileSync(path.join(process.cwd(), relative), 'utf8');

/** RNG determinístico que devolve os valores na ordem, repetindo o último. */
function seqRng(values: number[]): () => number {
  let index = 0;
  return () => values[Math.min(index++, values.length - 1)];
}

test('voz16b: sirene e sino de boxe com metade do volume', () => {
  assert.equal(POLICE_SIREN_VOLUME, 0.225);
  assert.equal(BOXING_BELL_VOLUME, 0.475);
  const sound = read('src/game/sound.ts');
  assert.ok(sound.includes('playRealSound(POLICE_SIREN_REAL_DATA_URI, POLICE_SIREN_VOLUME)'));
  assert.ok(sound.includes('playRealSound(BOXING_BELL_REAL_DATA_URI, BOXING_BELL_VOLUME)'));
});

test('voz16b: Ouvir Música toca gravação real em domínio público, sem síntese', () => {
  const tracks = [
    JAZZ_REAL_MUSIC_DATA_URI,
    BLUES_REAL_MUSIC_DATA_URI,
    RAGTIME_REAL_MUSIC_DATA_URI,
    TANGO_REAL_MUSIC_DATA_URI,
  ];
  for (const track of tracks) {
    assert.ok(track.startsWith('data:audio/mpeg;base64,'));
    // Trecho curto embutido: nada de arquivo gigante no pacote.
    assert.ok(track.length < 120_000, `trecho grande demais: ${track.length}`);
  }
  assert.equal(new Set(tracks).size, 4, 'cada estilo tem a sua gravação');

  const realMusic = read('src/game/realMusic.ts');
  for (const fonte of [
    'loc-jukebox-186254-livery-stable-blues',
    'loc-jukebox-275361-the-memphis-blues',
    'loc-jukebox-646587-alexander-s-ragtime-band',
    'loc-jukebox-17295-el-choclo',
    'creativecommons.org/publicdomain/mark/1.0',
    'Public domain. Sound recording first published',
  ]) {
    assert.ok(realMusic.includes(fonte), fonte);
  }

  const sound = read('src/game/sound.ts');
  assert.ok(sound.includes('playRealSound(REAL_MUSIC_BY_STYLE[chosen.id], LISTENING_MUSIC_VOLUME)'));
  assert.ok(!sound.includes('MUSIC_ARRANGEMENTS'), 'sem arranjo sintetizado');
  assert.ok(!sound.includes('midiToFrequency'), 'sem instrumento eletrônico');

  assert.deepEqual(
    LISTENING_MUSIC_STYLES.map((style) => style.id),
    ['jazz', 'blues', 'ragtime', 'tango']
  );
  const labels = LISTENING_MUSIC_STYLES.map((style) => style.label);
  const first = playVinylMusic();
  const second = playVinylMusic();
  assert.ok(labels.includes(first as (typeof labels)[number]), first);
  assert.ok(labels.includes(second as (typeof labels)[number]), second);
  assert.notEqual(first, second, 'não repete o estilo anterior');
});

test('voz16b: romance e amizade casuais sem chamar de amor quem acabou de conhecer', () => {
  const initiators = new Set<string>();
  const themes = new Set<string>();
  for (const gender of ['F', 'M'] as const) {
    for (const context of ['romance', 'friendship'] as const) {
      for (let venue = 0; venue < 6; venue += 1) {
        for (const initiatorRoll of [0, 0.9]) {
          for (let theme = 0; theme < 6; theme += 1) {
            const script = buildConversation(
              { name: 'Marina Costa', gender, role: 'Aliado' },
              context,
              seqRng([venue / 6, initiatorRoll, theme / 6, 0])
            );
            assert.ok(script.sceneIntro, 'cena casual ambientada');
            initiators.add(script.initiator!);
            themes.add(script.theme!);
            const texts = [
              script.sceneIntro!,
              script.playerOpeningLine ?? '',
              script.firstStep.line,
              ...script.firstStep.choices.flatMap((choice) => [
                choice.label,
                choice.next!.line,
                ...choice.next!.choices.flatMap((closing) => [closing.label, closing.reply]),
              ]),
            ].join(' ');
            assert.ok(!/\bamor\b/i.test(texts), texts);
            assert.ok(!/te amo/i.test(texts), texts);
          }
        }
      }
    }
  }
  assert.equal(initiators.size, 2, 'a pessoa ou o jogador puxa a conversa');
  assert.equal(themes.size, 6, 'seis temas casuais');
  const atividades = read('src/components/tabs/AtividadesTab.tsx');
  assert.equal(atividades.split("role: 'Aliado', subtitle: candidate.profession").length - 1, 2);
});

test('voz16b: cada pergunta da conversa casual é respondida na fala seguinte', () => {
  const person = { name: 'Marina Costa', gender: 'F' as const, role: 'Aliado' as const };
  // rng da cena: lugar, quem inicia (0 = pessoa, 0.9 = jogador) e tema.
  const bebidaPessoa = buildConversation(person, 'romance', seqRng([0, 0, 0.2, 0]));
  assert.ok(bebidaPessoa.firstStep.line.includes('Você quer uma bebida?'));
  assert.ok(bebidaPessoa.firstStep.choices[1].label.includes('O que você costuma pedir aqui?'));
  assert.ok(
    bebidaPessoa.firstStep.choices[1].next!.line.includes('Costumo pedir o de sempre da casa')
  );

  const bebidaJogador = buildConversation(person, 'romance', seqRng([0, 0.9, 0.2, 0]));
  assert.equal(bebidaJogador.playerOpeningLine, 'Boa noite. Você quer uma bebida? Pago a primeira.');
  assert.ok(bebidaJogador.firstStep.line.includes('Aceito'));
  assert.ok(bebidaJogador.firstStep.line.includes('O que você recomenda daqui?'));
  assert.ok(bebidaJogador.firstStep.choices[0].label.includes('de sempre da casa é ótimo'));
  assert.ok(bebidaJogador.firstStep.choices[0].next!.line.includes('Combinado'));

  const comoEstaJogador = buildConversation(person, 'friendship', seqRng([0, 0.9, 0, 0]));
  assert.equal(comoEstaJogador.playerOpeningLine, 'Oi, como você está? Posso sentar aqui um pouco?');
  assert.ok(comoEstaJogador.firstStep.line.includes('Estou bem'));
  assert.ok(comoEstaJogador.firstStep.line.includes('Pode sentar'));
  assert.ok(comoEstaJogador.firstStep.line.includes('E você, como está?'));
  assert.ok(comoEstaJogador.firstStep.choices[0].label.includes('Estou bem também'));

  const negocios = buildConversation(person, 'friendship', seqRng([0, 0, 0.4, 0]));
  assert.ok(negocios.firstStep.choices[1].label.includes('o que faz da vida?'));
  assert.ok(negocios.firstStep.choices[1].next!.line.includes('Trabalho aqui na região também'));

  const cidade = buildConversation(person, 'romance', seqRng([0, 0, 0.55, 0]));
  assert.ok(cidade.firstStep.choices[1].label.includes('mora em que parte da cidade?'));
  assert.ok(cidade.firstStep.choices[1].next!.line.includes('Moro aqui perto mesmo'));

  const musica = buildConversation(person, 'romance', seqRng([0, 0, 0.7, 0]));
  assert.ok(musica.firstStep.choices[1].label.includes('Que tipo de música você costuma ouvir?'));
  assert.ok(musica.firstStep.choices[1].next!.line.includes('esse estilo aqui é o meu favorito'));

  const fimDeSemana = buildConversation(person, 'friendship', seqRng([0, 0, 0.9, 0]));
  assert.ok(fimDeSemana.firstStep.choices[1].label.includes('Você tem algum lugar favorito?'));
  assert.ok(fimDeSemana.firstStep.choices[1].next!.line.includes('Tenho sim, um lugar tranquilo'));
});

test('voz16b: refeitório e oficina em primeira pessoa, sem título dentro da cena', () => {
  const cafeteria = read('src/components/minigames/PrisonCafeteriaModal.tsx');
  assert.ok(cafeteria.includes('data-first-person-scene="cafeteria"'));
  assert.ok(cafeteria.includes('Primeira pessoa no refeitório prisional'));
  assert.ok(!cafeteria.includes('<h2'), 'sem título dentro do layout');
  assert.ok(!cafeteria.includes('prison-cafeteria-title'));
  for (const testid of [
    'prison-cafeteria-modal',
    'cafeteria-pot-btn',
    'cafeteria-plate-btn',
    'cafeteria-summary-box',
    'cafeteria-confirm-btn',
  ]) {
    assert.ok(cafeteria.includes(testid), testid);
  }

  const workshop = read('src/components/minigames/PrisonWorkshopModal.tsx');
  assert.ok(workshop.includes('data-first-person-scene="workshop"'));
  assert.ok(workshop.includes('Primeira pessoa na oficina prisional'));
  assert.ok(!workshop.includes('<h2'), 'sem título dentro do layout');
  assert.ok(!workshop.includes('prison-workshop-title'));
  for (const testid of [
    'prison-workshop-modal',
    'workshop-rock-hit-btn',
    'workshop-summary-box',
    'workshop-confirm-btn',
  ]) {
    assert.ok(workshop.includes(testid), testid);
  }
});
