export interface DistrictPoly {
  id: string;
  name?: string;
  svgPath: string;
  labelX: number;
  labelY: number;
}

export interface StateMapShape {
  key: string;
  cityName: string;
  stateName: string;
  code: string;
  tagline: string;
  outlinePath: string;
  districts: DistrictPoly[];
  capitalPoint: { x: number; y: number };
}

/**
 * Mapas exclusivos e ficcionais do universo Mafia Life.
 * Cada cidade/mapa possui silhueta orgânica própria, 8 distritos estratégicos e ponto de capital.
 */
export const EXCLUSIVE_GAME_MAPS: StateMapShape[] = [
  {
    key: 'valdoro',
    cityName: 'Valdoro',
    stateName: 'Província de Valdoro',
    code: 'VD',
    tagline: 'Península portuária histórica, colinas muradas e avenidas de comércio antigo.',
    outlinePath:
      'M 86 78 L 166 50 L 260 40 L 352 46 L 444 64 L 520 96 L 552 146 L 542 206 L 502 260 L 444 308 L 368 342 L 284 358 L 200 344 L 128 308 L 76 254 L 54 192 L 62 128 Z',
    capitalPoint: { x: 306, y: 184 },
    districts: [
      { id: 'cais_norte', svgPath: 'M 40 20 L 210 20 L 218 158 L 40 166 Z', labelX: 138, labelY: 112 },
      { id: 'centro_financeiro', svgPath: 'M 210 20 L 392 20 L 386 154 L 218 158 Z', labelX: 304, labelY: 96 },
      { id: 'colina_real', svgPath: 'M 392 20 L 580 20 L 580 176 L 386 154 Z', labelX: 468, labelY: 114 },
      { id: 'porto_velho', svgPath: 'M 40 166 L 218 158 L 212 262 L 40 264 Z', labelX: 132, labelY: 214 },
      { id: 'bairro_dourado', svgPath: 'M 218 158 L 386 154 L 388 260 L 212 262 Z', labelX: 302, labelY: 208 },
      { id: 'vila_antiga', svgPath: 'M 386 154 L 580 176 L 580 282 L 388 260 Z', labelX: 458, labelY: 214 },
      { id: 'zona_industrial', svgPath: 'M 40 264 L 294 262 L 290 385 L 40 385 Z', labelX: 206, labelY: 306 },
      { id: 'distrito_sul', svgPath: 'M 294 262 L 580 282 L 580 385 L 290 385 Z', labelX: 374, labelY: 300 },
    ],
  },
  {
    key: 'porto_bruma',
    cityName: 'Porto Bruma',
    stateName: 'Baía de Porto Bruma',
    code: 'PB',
    tagline: 'Enseadas enevoadas, estaleiros navais e rotas marítimas de alto valor.',
    outlinePath:
      'M 64 148 L 128 96 L 216 64 L 314 54 L 418 48 L 516 74 L 558 128 L 548 198 L 512 248 L 434 282 L 352 316 L 268 352 L 178 342 L 106 296 L 62 232 Z',
    capitalPoint: { x: 294, y: 192 },
    districts: [
      { id: 'cais_norte', svgPath: 'M 40 30 L 214 30 L 216 174 L 40 174 Z', labelX: 146, labelY: 130 },
      { id: 'centro_financeiro', svgPath: 'M 214 30 L 396 30 L 390 168 L 216 174 Z', labelX: 306, labelY: 108 },
      { id: 'colina_real', svgPath: 'M 396 30 L 580 30 L 580 174 L 390 168 Z', labelX: 472, labelY: 112 },
      { id: 'porto_velho', svgPath: 'M 40 174 L 216 174 L 210 278 L 40 278 Z', labelX: 134, labelY: 224 },
      { id: 'bairro_dourado', svgPath: 'M 216 174 L 390 168 L 384 268 L 210 278 Z', labelX: 302, labelY: 220 },
      { id: 'vila_antiga', svgPath: 'M 390 168 L 580 174 L 580 280 L 384 268 Z', labelX: 462, labelY: 218 },
      { id: 'zona_industrial', svgPath: 'M 40 278 L 284 272 L 284 380 L 40 380 Z', labelX: 196, labelY: 312 },
      { id: 'distrito_sul', svgPath: 'M 284 272 L 580 280 L 580 380 L 284 380 Z', labelX: 360, labelY: 292 },
    ],
  },
  {
    key: 'san_bellini',
    cityName: 'San Bellini',
    stateName: 'Vale de San Bellini',
    code: 'SB',
    tagline: 'Vale fluvial cercado por pontes de arco, cantinas tradicionais e mansões serranas.',
    outlinePath:
      'M 108 54 L 222 36 L 348 42 L 468 62 L 538 118 L 552 192 L 516 268 L 448 326 L 348 358 L 236 354 L 138 318 L 72 252 L 58 168 L 76 102 Z',
    capitalPoint: { x: 308, y: 190 },
    districts: [
      { id: 'cais_norte', svgPath: 'M 40 20 L 216 20 L 214 156 L 40 162 Z', labelX: 146, labelY: 108 },
      { id: 'centro_financeiro', svgPath: 'M 216 20 L 392 20 L 390 156 L 214 156 Z', labelX: 306, labelY: 96 },
      { id: 'colina_real', svgPath: 'M 392 20 L 580 20 L 580 170 L 390 156 Z', labelX: 468, labelY: 112 },
      { id: 'porto_velho', svgPath: 'M 40 162 L 214 156 L 214 266 L 40 266 Z', labelX: 136, labelY: 214 },
      { id: 'bairro_dourado', svgPath: 'M 214 156 L 390 156 L 390 264 L 214 266 Z', labelX: 302, labelY: 210 },
      { id: 'vila_antiga', svgPath: 'M 390 156 L 580 170 L 580 278 L 390 264 Z', labelX: 466, labelY: 218 },
      { id: 'zona_industrial', svgPath: 'M 40 266 L 298 264 L 298 380 L 40 380 Z', labelX: 214, labelY: 312 },
      { id: 'distrito_sul', svgPath: 'M 298 264 L 580 278 L 580 380 L 298 380 Z', labelX: 386, labelY: 308 },
    ],
  },
  {
    key: 'costa_rubra',
    cityName: 'Costa Rubra',
    stateName: 'Litoral da Costa Rubra',
    code: 'CR',
    tagline: 'Falésias douradas, hotéis de cassino e estradas costeiras de luxo.',
    outlinePath:
      'M 52 178 L 96 108 L 184 56 L 298 40 L 424 52 L 516 94 L 558 158 L 538 232 L 474 294 L 386 336 L 284 352 L 178 338 L 94 288 L 54 234 Z',
    capitalPoint: { x: 318, y: 186 },
    districts: [
      { id: 'cais_norte', svgPath: 'M 30 20 L 212 20 L 212 162 L 30 162 Z', labelX: 146, labelY: 118 },
      { id: 'centro_financeiro', svgPath: 'M 212 20 L 396 20 L 396 162 L 212 162 Z', labelX: 304, labelY: 100 },
      { id: 'colina_real', svgPath: 'M 396 20 L 580 20 L 580 172 L 396 162 Z', labelX: 472, labelY: 118 },
      { id: 'porto_velho', svgPath: 'M 30 162 L 212 162 L 212 268 L 30 268 Z', labelX: 132, labelY: 216 },
      { id: 'bairro_dourado', svgPath: 'M 212 162 L 396 162 L 396 268 L 212 268 Z', labelX: 304, labelY: 214 },
      { id: 'vila_antiga', svgPath: 'M 396 162 L 580 172 L 580 278 L 396 268 Z', labelX: 468, labelY: 218 },
      { id: 'zona_industrial', svgPath: 'M 30 268 L 296 268 L 296 380 L 30 380 Z', labelX: 204, labelY: 308 },
      { id: 'distrito_sul', svgPath: 'M 296 268 L 580 278 L 580 380 L 296 380 Z', labelX: 382, labelY: 304 },
    ],
  },
  {
    key: 'montecarlo_sul',
    cityName: 'Montecarlo Sul',
    stateName: 'Planalto de Montecarlo Sul',
    code: 'MS',
    tagline: 'Planalto financeiro, pátios ferroviários e clubes privados da elite.',
    outlinePath:
      'M 84 68 L 198 44 L 324 38 L 456 54 L 542 108 L 548 188 L 520 262 L 454 316 L 352 350 L 238 358 L 144 326 L 82 272 L 58 198 L 62 124 Z',
    capitalPoint: { x: 296, y: 186 },
    districts: [
      { id: 'cais_norte', svgPath: 'M 40 20 L 214 20 L 214 156 L 40 160 Z', labelX: 142, labelY: 108 },
      { id: 'centro_financeiro', svgPath: 'M 214 20 L 394 20 L 394 156 L 214 156 Z', labelX: 304, labelY: 96 },
      { id: 'colina_real', svgPath: 'M 394 20 L 580 20 L 580 172 L 394 156 Z', labelX: 472, labelY: 112 },
      { id: 'porto_velho', svgPath: 'M 40 160 L 214 156 L 214 264 L 40 264 Z', labelX: 134, labelY: 212 },
      { id: 'bairro_dourado', svgPath: 'M 214 156 L 394 156 L 394 264 L 214 264 Z', labelX: 304, labelY: 210 },
      { id: 'vila_antiga', svgPath: 'M 394 156 L 580 172 L 580 278 L 394 264 Z', labelX: 468, labelY: 218 },
      { id: 'zona_industrial', svgPath: 'M 40 264 L 296 264 L 296 380 L 40 380 Z', labelX: 204, labelY: 310 },
      { id: 'distrito_sul', svgPath: 'M 296 264 L 580 278 L 580 380 L 296 380 Z', labelX: 382, labelY: 304 },
    ],
  },
  {
    key: 'vila_douro',
    cityName: "Vila d'Ouro",
    stateName: "Arquipélago de Vila d'Ouro",
    code: 'VO',
    tagline: 'Ilha comercial estratégica, faróis antigos e mercados noturnos de luxo.',
    outlinePath:
      'M 118 66 L 228 42 L 352 44 L 464 70 L 534 128 L 548 202 L 508 274 L 432 328 L 332 356 L 224 352 L 136 312 L 76 244 L 64 166 L 82 108 Z',
    capitalPoint: { x: 302, y: 192 },
    districts: [
      { id: 'cais_norte', svgPath: 'M 40 20 L 216 20 L 216 158 L 40 162 Z', labelX: 148, labelY: 112 },
      { id: 'centro_financeiro', svgPath: 'M 216 20 L 392 20 L 392 158 L 216 158 Z', labelX: 304, labelY: 100 },
      { id: 'colina_real', svgPath: 'M 392 20 L 580 20 L 580 172 L 392 158 Z', labelX: 468, labelY: 118 },
      { id: 'porto_velho', svgPath: 'M 40 162 L 216 158 L 216 266 L 40 266 Z', labelX: 138, labelY: 214 },
      { id: 'bairro_dourado', svgPath: 'M 216 158 L 392 158 L 392 266 L 216 266 Z', labelX: 304, labelY: 212 },
      { id: 'vila_antiga', svgPath: 'M 392 158 L 580 172 L 580 278 L 392 266 Z', labelX: 464, labelY: 220 },
      { id: 'zona_industrial', svgPath: 'M 40 266 L 298 266 L 298 380 L 40 380 Z', labelX: 212, labelY: 312 },
      { id: 'distrito_sul', svgPath: 'M 298 266 L 580 278 L 580 380 L 298 380 Z', labelX: 382, labelY: 308 },
    ],
  },
];

export const STATE_MAP_SHAPES: Record<string, StateMapShape> = Object.fromEntries(
  EXCLUSIVE_GAME_MAPS.map((m) => [m.key, m])
);

export function getRandomGameMap(rng: () => number = Math.random): StateMapShape {
  return EXCLUSIVE_GAME_MAPS[Math.floor(rng() * EXCLUSIVE_GAME_MAPS.length)] || EXCLUSIVE_GAME_MAPS[0];
}

export function getGameMapInfoByCity(city: string): StateMapShape {
  const norm = (city || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

  const exact = EXCLUSIVE_GAME_MAPS.find(
    (m) =>
      m.key === norm ||
      m.cityName
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '') === norm
  );
  if (exact) return exact;

  // Migração transparente de saves antigos que usavam mapas removidos
  if (norm.includes('rio')) return STATE_MAP_SHAPES.porto_bruma;
  return STATE_MAP_SHAPES.valdoro;
}

export function getStateMapShape(city: string, _country?: string): StateMapShape {
  return getGameMapInfoByCity(city);
}
