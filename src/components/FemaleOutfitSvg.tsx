import React from 'react';
import { AvatarConfig } from '../game/types';

interface FemaleOutfitSvgProps {
  uid: string;
  outfit: AvatarConfig['outfit'];
}

/**
 * Renderiza 15 modelos adicionais de vestimentas femininas (somados aos 7 clássicos
 * no AvatarPortrait, totalizando 22 roupas femininas visualmente distintas).
 * Coordenadas compatíveis com o retrato viewBox="0 0 160 160" (ombros y: 127..162).
 */
export const FemaleOutfitSvg: React.FC<FemaleOutfitSvgProps> = ({ uid, outfit }) => {
  switch (outfit) {
    case 'vestido_preto_veludo':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="vestido_preto_veludo">
          <defs>
            <linearGradient id={`${uid}-velvetBlack`} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#3F3F46" />
              <stop offset="45%" stopColor="#18181B" />
              <stop offset="100%" stopColor="#09090B" />
            </linearGradient>
          </defs>
          <path
            d="M 19 162 C 22 142, 40 133, 60 129 L 100 129 C 120 133, 138 142, 141 162 Z"
            fill={`url(#${uid}-neck3d)`}
          />
          {/* Decote coração em veludo preto com gargantilha dourada */}
          <path
            d="M 22 162 C 25 144, 41 136, 56 135 C 66 135, 74 143, 80 146 C 86 143, 94 135, 104 135 C 119 136, 135 144, 138 162 Z"
            fill={`url(#${uid}-velvetBlack)`}
            stroke="#52525B"
            strokeWidth="0.9"
          />
          <path d="M 63 130 Q 80 135, 97 130" fill="none" stroke="#18181B" strokeWidth="2.4" />
          <circle cx="80" cy="133.5" r="2.2" fill="#EAB308" stroke="#FEF08A" strokeWidth="0.5" />
        </g>
      );

    case 'blusa_seda_rosa':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="blusa_seda_rosa">
          <defs>
            <linearGradient id={`${uid}-silkRose`} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#FBCFE8" />
              <stop offset="50%" stopColor="#F472B6" />
              <stop offset="100%" stopColor="#BE185D" />
            </linearGradient>
          </defs>
          <path
            d="M 18 162 C 21 141, 39 131, 59 128 L 80 145 L 101 128 C 121 131, 139 141, 142 162 Z"
            fill={`url(#${uid}-silkRose)`}
            stroke="#9D174D"
            strokeWidth="0.85"
          />
          {/* Gola laço de seda */}
          <path d="M 75 143 L 65 153 L 76 151 Z M 85 143 L 95 153 L 84 151 Z" fill="#FDF2F8" opacity="0.92" />
          <circle cx="80" cy="144" r="2.6" fill="#F9A8D4" stroke="#BE185D" strokeWidth="0.5" />
          <path d="M 80 147 L 80 162" stroke="#9D174D" strokeOpacity="0.35" strokeWidth="1" />
        </g>
      );

    case 'sueter_gola_alta_creme':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="sueter_gola_alta_creme">
          <defs>
            <linearGradient id={`${uid}-knitCream`} x1="10%" y1="0%" x2="90%" y2="100%">
              <stop offset="0%" stopColor="#FFFBEB" />
              <stop offset="52%" stopColor="#E7DCC6" />
              <stop offset="100%" stopColor="#C4B093" />
            </linearGradient>
          </defs>
          <path
            d="M 17 162 C 20 140, 38 130, 58 127 L 102 127 C 122 130, 140 140, 143 162 Z"
            fill={`url(#${uid}-knitCream)`}
            stroke="#A69074"
            strokeWidth="0.9"
          />
          {/* Gola alta canelada */}
          <path
            d="M 60 120 Q 80 124, 100 120 L 103 134 Q 80 138, 57 134 Z"
            fill="#F5EFE2"
            stroke="#B8A386"
            strokeWidth="0.85"
          />
          {[66, 73, 80, 87, 94].map((x) => (
            <line key={x} x1={x} y1="122" x2={x} y2="135" stroke="#CBB79B" strokeWidth="0.9" />
          ))}
          {/* Corrente delicada sobre a malha */}
          <path d="M 65 135 Q 80 152, 95 135" fill="none" stroke="#D4AF37" strokeWidth="1.1" />
          <circle cx="80" cy="145" r="2" fill="#D4AF37" />
        </g>
      );

    case 'jaqueta_couro_bordo':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="jaqueta_couro_bordo">
          <defs>
            <linearGradient id={`${uid}-leatherBurg`} x1="10%" y1="0%" x2="90%" y2="100%">
              <stop offset="0%" stopColor="#881337" />
              <stop offset="50%" stopColor="#581024" />
              <stop offset="100%" stopColor="#2B0712" />
            </linearGradient>
          </defs>
          <path
            d="M 16 162 C 19 140, 37 130, 58 127 L 102 127 C 123 130, 141 140, 144 162 Z"
            fill={`url(#${uid}-leatherBurg)`}
            stroke="#3B0817"
            strokeWidth="0.95"
          />
          {/* Blusa preta interna */}
          <path d="M 62 128 Q 80 139, 98 128 L 89 162 L 71 162 Z" fill="#18181B" />
          {/* Lapelas assimétricas de jaqueta de couro com zíper prateado */}
          <path
            d="M 58 127 L 44 138 L 69 162 L 62 128 Z M 102 127 L 116 138 L 91 162 L 98 128 Z"
            fill="#6E112D"
            stroke="#9F1239"
            strokeWidth="0.8"
          />
          <line x1="65" y1="138" x2="72" y2="160" stroke="#CBD5E1" strokeWidth="1.2" strokeDasharray="2 1.2" />
          <circle cx="52" cy="138" r="1.4" fill="#E2E8F0" />
          <circle cx="108" cy="138" r="1.4" fill="#E2E8F0" />
        </g>
      );

    case 'vestido_floral_azul':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="vestido_floral_azul">
          <defs>
            <linearGradient id={`${uid}-floralBlue`} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#60A5FA" />
              <stop offset="55%" stopColor="#2563EB" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
          </defs>
          <path
            d="M 19 162 C 22 142, 40 133, 60 129 L 100 129 C 120 133, 138 142, 141 162 Z"
            fill={`url(#${uid}-neck3d)`}
          />
          {/* Vestido azul celeste com decote quadrado e pequenos motivos florais */}
          <path
            d="M 20 162 C 23 142, 39 133, 55 131 L 60 131 L 62 142 L 98 142 L 100 131 L 105 131 C 121 133, 137 142, 140 162 Z"
            fill={`url(#${uid}-floralBlue)`}
            stroke="#1D4ED8"
            strokeWidth="0.85"
          />
          {/* Flores estilizadas discretas */}
          {[
            [44, 150],
            [62, 153],
            [80, 151],
            [98, 154],
            [115, 149],
          ].map(([fx, fy]) => (
            <g key={`${fx}-${fy}`}>
              <circle cx={fx} cy={fy} r="2.2" fill="#EFF6FF" fillOpacity="0.82" />
              <circle cx={fx} cy={fy} r="0.9" fill="#FDE047" />
            </g>
          ))}
        </g>
      );

    case 'camisa_linho_oliva':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="camisa_linho_oliva">
          <defs>
            <linearGradient id={`${uid}-linenOlive`} x1="10%" y1="0%" x2="90%" y2="100%">
              <stop offset="0%" stopColor="#84A98C" />
              <stop offset="55%" stopColor="#52796F" />
              <stop offset="100%" stopColor="#354F52" />
            </linearGradient>
          </defs>
          <path
            d="M 18 162 C 21 141, 38 131, 58 128 L 80 147 L 102 128 C 122 131, 139 141, 142 162 Z"
            fill={`url(#${uid}-linenOlive)`}
            stroke="#2F3E46"
            strokeWidth="0.9"
          />
          {/* Gola social de linho aberta */}
          <path
            d="M 58 127 L 48 138 L 76 147 L 62 129 Z M 102 127 L 112 138 L 84 147 L 98 129 Z"
            fill="#A3BFA8"
            stroke="#354F52"
            strokeWidth="0.7"
          />
          <line x1="80" y1="147" x2="80" y2="162" stroke="#2F3E46" strokeWidth="1" />
          <circle cx="80" cy="153" r="1.5" fill="#F5F5DC" />
        </g>
      );

    case 'blazer_offwhite':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="blazer_offwhite">
          <defs>
            <linearGradient id={`${uid}-blazerIvory`} x1="12%" y1="0%" x2="88%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#EAE6DF" />
              <stop offset="100%" stopColor="#CFC9BE" />
            </linearGradient>
          </defs>
          <path
            d="M 17 162 C 20 140, 38 130, 58 127 L 102 127 C 122 130, 140 140, 143 162 Z"
            fill={`url(#${uid}-blazerIvory)`}
            stroke="#A8A29E"
            strokeWidth="0.9"
          />
          {/* Regata de seda preta por baixo */}
          <path d="M 61 128 Q 80 141, 99 128 L 90 162 L 70 162 Z" fill="#27272A" />
          {/* Lapelas elegantes com costura sutil */}
          <path
            d="M 58 127 L 47 140 L 70 162 L 62 129 Z M 102 127 L 113 140 L 90 162 L 98 129 Z"
            fill="#F8F6F2"
            stroke="#B5AFA6"
            strokeWidth="0.75"
          />
          <path d="M 65 131 Q 80 139, 95 131" fill="none" stroke="#D4AF37" strokeWidth="1.1" />
        </g>
      );

    case 'vestido_terracota':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="vestido_terracota">
          <defs>
            <linearGradient id={`${uid}-dressTerra`} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#EA8C55" />
              <stop offset="50%" stopColor="#C8553D" />
              <stop offset="100%" stopColor="#7C2D12" />
            </linearGradient>
          </defs>
          <path
            d="M 19 162 C 22 142, 40 133, 60 129 L 100 129 C 120 133, 138 142, 141 162 Z"
            fill={`url(#${uid}-neck3d)`}
          />
          {/* Vestido transpassado (wrap dress) terracota */}
          <path
            d="M 20 162 C 23 142, 40 133, 59 130 L 84 152 L 101 130 C 120 133, 137 142, 140 162 Z"
            fill={`url(#${uid}-dressTerra)`}
            stroke="#7C2D12"
            strokeWidth="0.9"
          />
          <path d="M 59 130 L 89 162" stroke="#FED7AA" strokeOpacity="0.45" strokeWidth="1.3" />
          <path d="M 101 130 L 78 152" stroke="#7C2D12" strokeWidth="1.1" />
        </g>
      );

    case 'casaco_trench_caramelo':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="casaco_trench_caramelo">
          <defs>
            <linearGradient id={`${uid}-trenchCamel`} x1="10%" y1="0%" x2="90%" y2="100%">
              <stop offset="0%" stopColor="#D6A972" />
              <stop offset="50%" stopColor="#B07D48" />
              <stop offset="100%" stopColor="#784E24" />
            </linearGradient>
          </defs>
          <path
            d="M 16 162 C 19 140, 36 130, 57 127 L 103 127 C 124 130, 141 140, 144 162 Z"
            fill={`url(#${uid}-trenchCamel)`}
            stroke="#6B421D"
            strokeWidth="0.95"
          />
          {/* Cachecol xadrez suave interno */}
          <path d="M 60 127 Q 80 143, 100 127 L 91 162 L 69 162 Z" fill="#F5E6D3" />
          <path d="M 65 133 L 94 133 M 67 143 L 92 143 M 74 131 L 74 161 M 86 131 L 86 161" stroke="#991B1B" strokeOpacity="0.4" strokeWidth="1" />
          {/* Gola larga de trench coat com botões duplos */}
          <path
            d="M 57 127 L 43 141 L 69 162 L 61 128 Z M 103 127 L 117 141 L 91 162 L 99 128 Z"
            fill="#C7965C"
            stroke="#784E24"
            strokeWidth="0.8"
          />
          <circle cx="67" cy="151" r="2" fill="#451A03" />
          <circle cx="93" cy="151" r="2" fill="#451A03" />
        </g>
      );

    case 'blusa_ombro_coral':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="blusa_ombro_coral">
          <defs>
            <linearGradient id={`${uid}-coralOff`} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#FB7185" />
              <stop offset="52%" stopColor="#F43F5E" />
              <stop offset="100%" stopColor="#BE123C" />
            </linearGradient>
          </defs>
          <path
            d="M 19 162 C 22 142, 40 133, 60 129 L 100 129 C 120 133, 138 142, 141 162 Z"
            fill={`url(#${uid}-neck3d)`}
          />
          {/* Blusa ciganinha / ombro a ombro coral com babado */}
          <path
            d="M 19 162 C 21 147, 36 142, 54 141 Q 80 146, 106 141 C 124 142, 139 147, 141 162 Z"
            fill={`url(#${uid}-coralOff)`}
            stroke="#9F1239"
            strokeWidth="0.85"
          />
          <path
            d="M 32 149 Q 46 155, 62 151 Q 80 156, 98 151 Q 114 155, 128 149"
            fill="none"
            stroke="#FFE4E6"
            strokeOpacity="0.6"
            strokeWidth="1.3"
          />
        </g>
      );

    case 'vestido_ameixa':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="vestido_ameixa">
          <defs>
            <linearGradient id={`${uid}-dressPlum`} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#9333EA" />
              <stop offset="50%" stopColor="#581C87" />
              <stop offset="100%" stopColor="#2E1065" />
            </linearGradient>
          </defs>
          <path
            d="M 19 162 C 22 142, 40 133, 60 129 L 100 129 C 120 133, 138 142, 141 162 Z"
            fill={`url(#${uid}-neck3d)`}
          />
          {/* Vestido ameixa decote canoa com broche de prata */}
          <path
            d="M 19 162 C 22 141, 39 133, 56 132 Q 80 139, 104 132 C 121 133, 138 141, 141 162 Z"
            fill={`url(#${uid}-dressPlum)`}
            stroke="#3B0764"
            strokeWidth="0.9"
          />
          <path d="M 56 132 Q 80 139, 104 132" fill="none" stroke="#E9D5FF" strokeOpacity="0.55" strokeWidth="1.2" />
          <circle cx="80" cy="141" r="2.6" fill="#E2E8F0" stroke="#A855F7" strokeWidth="0.7" />
        </g>
      );

    case 'camisa_xadrez_elegante':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="camisa_xadrez_elegante">
          <defs>
            <linearGradient id={`${uid}-plaidRed`} x1="10%" y1="0%" x2="90%" y2="100%">
              <stop offset="0%" stopColor="#B91C1C" />
              <stop offset="55%" stopColor="#7F1D1D" />
              <stop offset="100%" stopColor="#450A0A" />
            </linearGradient>
          </defs>
          <path
            d="M 18 162 C 21 141, 38 131, 58 128 L 80 146 L 102 128 C 122 131, 139 141, 142 162 Z"
            fill={`url(#${uid}-plaidRed)`}
            stroke="#450A0A"
            strokeWidth="0.9"
          />
          {/* Linhas xadrez clássicas */}
          <path
            d="M 35 142 L 125 142 M 26 153 L 134 153 M 48 132 L 48 162 M 66 136 L 66 162 M 94 136 L 94 162 M 112 132 L 112 162"
            stroke="#18181B"
            strokeOpacity="0.48"
            strokeWidth="1.6"
          />
          <path
            d="M 35 142 L 125 142 M 26 153 L 134 153"
            stroke="#FDE68A"
            strokeOpacity="0.35"
            strokeWidth="0.6"
          />
          {/* Gola dobrada */}
          <path
            d="M 58 128 L 49 138 L 76 146 L 62 129 Z M 102 128 L 111 138 L 84 146 L 98 129 Z"
            fill="#991B1B"
            stroke="#450A0A"
            strokeWidth="0.7"
          />
        </g>
      );

    case 'vestido_turquesa':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="vestido_turquesa">
          <defs>
            <linearGradient id={`${uid}-dressTurq`} x1="15%" y1="0%" x2="85%" y2="100%">
              <stop offset="0%" stopColor="#2DD4BF" />
              <stop offset="50%" stopColor="#0D9488" />
              <stop offset="100%" stopColor="#115E59" />
            </linearGradient>
          </defs>
          <path
            d="M 19 162 C 22 142, 40 133, 60 129 L 100 129 C 120 133, 138 142, 141 162 Z"
            fill={`url(#${uid}-neck3d)`}
          />
          {/* Vestido frente-única / halter turquesa */}
          <path
            d="M 28 162 C 33 147, 46 139, 64 130 L 68 129 L 80 139 L 92 129 L 96 130 C 114 139, 127 147, 132 162 Z"
            fill={`url(#${uid}-dressTurq)`}
            stroke="#0F766E"
            strokeWidth="0.9"
          />
          <path d="M 65 130 Q 80 136, 95 130" fill="none" stroke="#CCFBF1" strokeWidth="1.2" />
          <circle cx="80" cy="137" r="1.9" fill="#FEF08A" />
        </g>
      );

    case 'colete_alfaiataria_areia':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="colete_alfaiataria_areia">
          <defs>
            <linearGradient id={`${uid}-vestSand`} x1="12%" y1="0%" x2="88%" y2="100%">
              <stop offset="0%" stopColor="#E6D5B8" />
              <stop offset="55%" stopColor="#C8B08A" />
              <stop offset="100%" stopColor="#9C825B" />
            </linearGradient>
          </defs>
          {/* Camisa branca de mangas sob o colete */}
          <path
            d="M 18 162 C 21 141, 38 131, 58 128 L 102 128 C 122 131, 139 141, 142 162 Z"
            fill="#F8FAFC"
            stroke="#CBD5E1"
            strokeWidth="0.8"
          />
          {/* Colete feminino acinturado areia */}
          <path
            d="M 40 162 C 42 145, 50 134, 59 129 L 80 147 L 101 129 C 110 134, 118 145, 120 162 Z"
            fill={`url(#${uid}-vestSand)`}
            stroke="#856B45"
            strokeWidth="0.9"
          />
          <line x1="80" y1="147" x2="80" y2="162" stroke="#785E3A" strokeWidth="1" />
          <circle cx="80" cy="152" r="1.6" fill="#451A03" />
          <circle cx="80" cy="158" r="1.6" fill="#451A03" />
        </g>
      );

    case 'sueter_marinho_lenco':
      return (
        <g data-testid="avatar-female-outfit" data-outfit-id="sueter_marinho_lenco">
          <defs>
            <linearGradient id={`${uid}-navyKnit`} x1="10%" y1="0%" x2="90%" y2="100%">
              <stop offset="0%" stopColor="#1E3A8A" />
              <stop offset="55%" stopColor="#172554" />
              <stop offset="100%" stopColor="#0F172A" />
            </linearGradient>
          </defs>
          <path
            d="M 17 162 C 20 140, 38 130, 58 127 L 102 127 C 122 130, 140 140, 143 162 Z"
            fill={`url(#${uid}-navyKnit)`}
            stroke="#0F172A"
            strokeWidth="0.9"
          />
          {/* Lenço de seda estampado caramelo e dourado no pescoço */}
          <path
            d="M 58 127 Q 80 140, 102 127 L 96 140 Q 80 149, 64 140 Z"
            fill="#D97706"
            stroke="#92400E"
            strokeWidth="0.75"
          />
          <path d="M 85 139 L 97 158 L 87 158 L 79 143 Z" fill="#F59E0B" stroke="#92400E" strokeWidth="0.6" />
          <path d="M 66 135 Q 80 143, 94 135" fill="none" stroke="#FEF3C7" strokeOpacity="0.65" strokeWidth="1" />
        </g>
      );

    default:
      return null;
  }
};
