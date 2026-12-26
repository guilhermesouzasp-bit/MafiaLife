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
 * New Nort é a única cidade oficial do jogo, dividida nos 5 distritos 3D:
 * - Orkle (verde)
 * - Nort Dange (amarelo)
 * - Corino (azul)
 * - Bronx (laranja)
 * - Atlantic (roxo/malva)
 */
export const EXCLUSIVE_GAME_MAPS: StateMapShape[] = [
  {
    key: 'new_nort',
    cityName: 'New Nort',
    stateName: 'Metrópole de New Nort',
    code: 'NN',
    tagline:
      'Metrópole insular dividida em cinco distritos estratégicos: Corino, Nort Dange, Orkle, Bronx e Atlantic.',
    outlinePath:
      'M 80 340 L 140 245 L 220 185 L 290 60 L 420 40 L 520 120 L 545 250 L 495 340 L 340 365 L 180 365 Z',
    capitalPoint: { x: 295, y: 175 },
    districts: [
      { id: 'corino', name: 'Corino', svgPath: 'M 250 80 L 315 65 L 300 210 L 235 205 Z', labelX: 276, labelY: 140 },
      { id: 'sabar', name: 'Nort Dange', svgPath: 'M 325 35 L 470 50 L 455 155 L 320 145 Z', labelX: 392, labelY: 96 },
      { id: 'orkle', name: 'Orkle', svgPath: 'M 315 155 L 540 165 L 510 300 L 330 280 Z', labelX: 430, labelY: 222 },
      { id: 'bronx', name: 'Bronx', svgPath: 'M 235 210 L 360 220 L 340 345 L 205 330 Z', labelX: 280, labelY: 278 },
      { id: 'atlantic', name: 'Atlantic', svgPath: 'M 60 270 L 190 250 L 175 355 L 50 360 Z', labelX: 118, labelY: 312 },
    ],
  },
];

export const STATE_MAP_SHAPES: Record<string, StateMapShape> = Object.fromEntries(
  EXCLUSIVE_GAME_MAPS.map((m) => [m.key, m])
);

export function getRandomGameMap(_rng: () => number = Math.random): StateMapShape {
  return EXCLUSIVE_GAME_MAPS[0];
}

export function getGameMapInfoByCity(_city?: string): StateMapShape {
  return EXCLUSIVE_GAME_MAPS[0];
}

export function getStateMapShape(_city?: string, _country?: string): StateMapShape {
  return EXCLUSIVE_GAME_MAPS[0];
}
