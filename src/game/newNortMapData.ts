export type NewNortDistrictId = 'orkle' | 'sabar' | 'corino' | 'bronx' | 'atlantic';

export interface NewNortDistrictDef {
  id: NewNortDistrictId;
  name: string;
  city: 'New Nort';
  ownerOrgId: 'belladonna' | 'ndrangheta' | 'camorra';
  ownerOrgName: string;
  color: string;
  emissive: string;
  tagline: string;
  economy: string;
  security: string;
  specialty: string;
  elevation: number;
  skylineHeight: number;
  center: [number, number];
  labelOffset: [number, number];
  /** Polígonos [x, z] extraídos diretamente do contorno oficial de New Nort */
  polygons: Array<Array<[number, number]>>;
}

export const NEW_NORT_CITY_NAME = 'New Nort' as const;

export const NEW_NORT_DISTRICTS: NewNortDistrictDef[] = [
  {
    id: 'corino',
    name: 'Corino',
    city: 'New Nort',
    ownerOrgId: 'camorra',
    ownerOrgName: 'Camorra',
    color: '#e5b626',
    emissive: '#574208',
    tagline: "O coração financeiro de arranha-céus, bancos centrais, cassinos e tribunais de New Nort.",
    economy: 'Muito Alta',
    security: 'Alta',
    specialty: "Finanças, bancos e clubes privados",
    elevation: 0.84,
    skylineHeight: 1.48,
    center: [0.199, -1.891],
    labelOffset: [-1.05, -0.25],
    polygons: [[[0.827, -4.045], [1.022, -4.458], [1.295, -4.34], [0.861, -3.364], [0.857, -2.684], [0.956, -2.354], [0.78, -2.151], [0.539, -1.555], [0.146, -0.996], [0.129, -0.518], [-0.023, -0.137], [-0.387, -0.082], [-0.604, 0.081], [-0.742, 0.094], [-0.78, -0.133], [-0.632, -0.746], [-0.624, -1.081], [-0.31, -1.757], [-0.109, -1.973], [-0.044, -2.252], [0.577, -3.382], [0.642, -3.774]]],
  },
  {
    id: 'sabar',
    name: 'Nort Dange',
    city: 'New Nort',
    ownerOrgId: 'camorra',
    ownerOrgName: 'Camorra',
    color: '#e5b626',
    emissive: '#574208',
    tagline: "Zona norte de depósitos, pátios ferroviários e disputas intensas de rua.",
    economy: 'Média',
    security: 'Baixa',
    specialty: "Pátios, oficinas e negócios de rua",
    elevation: 0.62,
    skylineHeight: 0.72,
    center: [2.367, -3.681],
    labelOffset: [0.55, -0.45],
    polygons: [[[2.404, -2.595], [2.265, -2.72], [2.036, -2.501], [1.593, -2.632], [1.018, -1.99], [0.871, -2.049], [1.038, -2.493], [0.933, -2.722], [0.937, -3.479], [1.385, -4.324], [1.36, -4.481], [1.165, -4.476], [1.089, -4.553], [1.288, -5.373], [1.343, -5.444], [2.192, -5.123], [2.328, -5.096], [2.459, -5.229], [2.607, -5.196], [2.773, -4.904], [3.508, -4.688], [3.769, -4.531], [3.807, -4.312], [3.512, -3.768], [3.415, -4.024], [3.169, -4.188], [3.11, -4.13], [3.207, -4.015], [3.22, -3.182], [3.537, -2.899], [3.499, -2.697], [3.182, -2.831], [2.925, -2.746], [2.835, -2.616], [2.693, -2.856], [2.545, -2.746], [2.551, -2.587]], [[1.808, -2.378], [2.083, -2.198], [2.094, -2.13], [1.998, -2.112], [1.822, -2.126], [1.724, -2.217], [1.736, -2.337]]],
  },
  {
    id: 'orkle',
    name: 'Orkle',
    city: 'New Nort',
    ownerOrgId: 'ndrangheta',
    ownerOrgName: "'Ndrangheta",
    color: '#2f6fd6',
    emissive: '#0e2854',
    tagline: "Bairros costeiros, cais sulista, ilhas da baía e rotas discretas de contrabando.",
    economy: 'Média-Alta',
    security: 'Moderada',
    specialty: "Docas, armazéns e comércio local",
    elevation: 0.56,
    skylineHeight: 0.65,
    center: [2.833, -0.703],
    labelOffset: [0.15, 0.0],
    polygons: [[[4.52, -1.98], [5.47, -1.245], [5.499, -0.819], [5.357, -0.581], [5.057, -0.5], [4.971, -0.395], [4.968, 1.084], [5.022, 1.376], [4.768, 1.495], [4.562, 1.707], [4.531, 1.829], [4.311, 1.951], [4.158, 2.133], [3.126, 1.479], [2.95, 1.436], [2.793, 1.575], [2.56, 1.587], [2.593, 1.402], [2.422, 1.272], [2.489, 0.823], [2.311, 0.239], [2.126, 0.223], [1.669, 0.492], [1.399, 0.01], [1.211, -0.26], [1.093, -0.598], [0.767, -0.881], [0.371, -1.009], [0.379, -1.228], [0.581, -1.511], [0.691, -1.518], [0.827, -1.647], [0.848, -1.854], [1.018, -1.875], [1.342, -2.197], [1.588, -2.121], [1.745, -1.746], [1.902, -1.904], [2.074, -1.952], [2.378, -1.769], [2.317, -1.555], [2.497, -1.394], [2.675, -1.503], [2.573, -1.698], [2.556, -1.947], [2.422, -2.04], [2.536, -2.298], [2.784, -2.357], [2.874, -2.159], [3.14, -2.447], [3.583, -2.327], [3.753, -2.193], [3.888, -2.202], [4.002, -2.327], [4.22, -1.784], [4.358, -1.664]], [[2.071, 3.708], [0.891, 4.049], [0.823, 4.011], [0.832, 3.877], [0.946, 3.8], [1.317, 3.677], [1.575, 3.707], [1.736, 3.601], [1.985, 3.584], [2.506, 3.229], [2.87, 3.212], [3.216, 3.064], [3.499, 2.777], [3.622, 2.784], [3.85, 2.632], [4.011, 2.498], [4.03, 2.708], [4.138, 2.73], [4.11, 2.426], [4.171, 2.384], [4.362, 2.489], [4.62, 2.46], [4.763, 2.659], [4.772, 2.831], [4.468, 2.984], [4.13, 2.958], [3.458, 3.115]], [[2.925, 1.792], [3.093, 1.788], [3.291, 2.036], [3.173, 2.793], [2.95, 2.873], [2.896, 2.848], [3.073, 2.73], [3.135, 2.573], [3.012, 2.393], [2.865, 2.437], [2.811, 2.366]], [[3.559, 2.417], [3.627, 2.218], [3.749, 2.159], [3.922, 2.35], [3.901, 2.416], [3.559, 2.644], [3.487, 2.573]], [[2.455, 2.568], [2.459, 2.421], [2.674, 2.396], [2.78, 2.465], [2.674, 2.666]], [[2.451, 2.261], [2.324, 2.288], [2.345, 2.155], [2.527, 2.032], [2.594, 2.02], [2.666, 2.141]]],
  },
  {
    id: 'bronx',
    name: 'Bronx',
    city: 'New Nort',
    ownerOrgId: 'belladonna',
    ownerOrgName: 'Cosa Nostra',
    color: '#c83232',
    emissive: '#4f0f0f',
    tagline: "Distrito populoso de oficinas, cantinas tradicionais e fortalezas de família.",
    economy: 'Alta',
    security: 'Moderada',
    specialty: "Cantinas, oficinas e proteção territorial",
    elevation: 0.66,
    skylineHeight: 0.88,
    center: [0.553, 1.812],
    labelOffset: [-0.08, 0.05],
    polygons: [[[-0.771, 0.676], [-0.506, 0.484], [-0.294, 0.048], [0.081, -0.033], [0.18, -0.124], [0.357, -0.518], [0.362, -0.886], [0.69, -0.843], [1.017, -0.56], [1.174, -0.146], [1.631, 0.576], [2.247, 0.303], [2.416, 0.895], [2.341, 1.238], [2.374, 1.537], [2.198, 1.589], [2.159, 1.778], [1.99, 1.838], [1.67, 2.24], [1.79, 2.501], [1.737, 2.603], [1.804, 2.649], [1.947, 2.849], [2.032, 3.144], [1.947, 3.279], [1.66, 3.326], [1.605, 3.115], [1.503, 3.065], [1.321, 3.236], [0.984, 3.154], [0.89, 3.364], [-0.096, 3.52], [-0.472, 3.517], [-0.599, 3.454], [-0.658, 3.369], [-0.614, 3.306], [-0.291, 3.25], [-0.394, 3.136], [-0.375, 2.925], [-0.717, 2.696], [-1.056, 2.616], [-1.236, 2.264], [-1.233, 1.964], [-1.11, 1.669], [-0.886, 1.436], [-0.827, 1.266], [-0.452, 1.072], [-0.467, 1.0], [-0.615, 0.987], [-0.789, 0.789]]],
  },
  {
    id: 'atlantic',
    name: 'Atlantic',
    city: 'New Nort',
    ownerOrgId: 'belladonna',
    ownerOrgName: 'Cosa Nostra',
    color: '#c83232',
    emissive: '#4f0f0f',
    tagline: "Ilha costeira reservada, cais de balsas, propriedades tranquilas e esconderijos seguros.",
    economy: 'Média-Alta',
    security: 'Alta',
    specialty: "Mansões, balsas e rotas de fuga",
    elevation: 0.54,
    skylineHeight: 0.55,
    center: [-3.814, 3.552],
    labelOffset: [0.0, 0.05],
    polygons: [[[-4.476, 3.25], [-4.459, 3.039], [-4.325, 2.794], [-4.43, 2.603], [-4.43, 2.04], [-4.193, 1.707], [-3.902, 1.618], [-3.479, 1.766], [-3.14, 1.694], [-2.874, 1.731], [-2.603, 1.584], [-2.269, 1.575], [-2.007, 1.483], [-1.822, 1.631], [-1.795, 2.061], [-1.47, 2.717], [-1.685, 3.111], [-2.417, 3.863], [-2.76, 4.243], [-2.921, 4.34], [-2.98, 4.198], [-3.126, 4.181], [-3.283, 4.481], [-3.724, 4.764], [-4.078, 4.867], [-4.292, 5.102], [-4.497, 5.056], [-4.744, 5.305], [-5.001, 5.314], [-5.209, 5.448], [-5.372, 5.448], [-5.492, 5.196], [-5.407, 4.984], [-5.238, 4.849], [-5.2, 4.553], [-5.305, 4.211], [-4.992, 3.953], [-4.743, 3.935], [-4.616, 3.834]]],
  },
];

export const NEW_NORT_BRIDGES: Array<{
  id: string;
  name: string;
  from: [number, number];
  to: [number, number];
  archHeight: number;
}> = [
  { id: 'corino_sabar', name: 'Ponte Norte', from: [0.85, -3.15], to: [1.35, -3.35], archHeight: 0.48 },
  { id: 'corino_orkle', name: 'Ponte Leste', from: [0.42, -1.6], to: [1.45, -1.35], archHeight: 0.56 },
  { id: 'corino_bronx', name: 'Ponte Central', from: [-0.25, -0.35], to: [0.15, 0.35], archHeight: 0.62 },
  { id: 'sabar_orkle', name: 'Viaduto Nort Dange-Orkle', from: [2.25, -2.18], to: [2.35, -1.85], archHeight: 0.42 },
  { id: 'atlantic_bronx', name: 'Ponte Atlantic', from: [-2.28, 2.95], to: [-0.95, 2.65], archHeight: 0.72 },
];

export function getNewNortDistrictById(id?: string): NewNortDistrictDef {
  const norm = (id || '').toLowerCase().trim();
  return (
    NEW_NORT_DISTRICTS.find((d) => d.id === norm || d.name.toLowerCase() === norm) ||
    NEW_NORT_DISTRICTS[0]
  );
}
