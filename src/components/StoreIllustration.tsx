import React from 'react';

export type StoreVisualId =
  | 'realty_popular'
  | 'realty_urbano'
  | 'realty_prime'
  | 'cars_popular'
  | 'cars_multimarcas'
  | 'cars_exclusiva'
  | 'motos'
  | 'clothing_economica'
  | 'clothing_executiva'
  | 'clothing_luxo';

interface StoreIllustrationProps {
  storeId: StoreVisualId;
  name: string;
  className?: string;
}

const StoreLogoSvg: React.FC<{ storeId: StoreVisualId; name: string }> = ({ storeId, name }) => {
  switch (storeId) {
    case 'realty_popular':
      // Liberty Home Realty — Brasão clássico verde-musgo e ouro com telhado e chave
      return (
        <svg viewBox="0 0 320 120" className="block w-full h-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={name}>
          <defs>
            <linearGradient id="bg-rp" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#12211C" />
              <stop offset="100%" stopColor="#1D362D" />
            </linearGradient>
            <linearGradient id="gold-rp" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5DE98" />
              <stop offset="100%" stopColor="#C99B3B" />
            </linearGradient>
          </defs>
          <rect width="320" height="120" fill="url(#bg-rp)" />
          <rect x="8" y="8" width="304" height="104" rx="6" fill="none" stroke="url(#gold-rp)" strokeOpacity="0.35" strokeWidth="1" />
          {/* Emblema circular com casa e chave */}
          <g transform="translate(56, 60)">
            <circle r="34" fill="#0D1915" stroke="url(#gold-rp)" strokeWidth="2" />
            <circle r="29" fill="none" stroke="url(#gold-rp)" strokeOpacity="0.35" strokeWidth="1" />
            <path d="M -18 2 L 0 -15 L 18 2" fill="none" stroke="url(#gold-rp)" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M -13 0 L -13 15 L 13 15 L 13 0" fill="none" stroke="#F4EFE0" strokeWidth="2" strokeLinejoin="round" />
            <rect x="-4" y="4" width="8" height="11" rx="1" fill="url(#gold-rp)" />
            <circle cx="0" cy="-21" r="2.2" fill="url(#gold-rp)" />
          </g>
          {/* Marca tipográfica */}
          <text x="108" y="52" fill="#F6EFE0" fontFamily="Georgia, serif" fontWeight="700" fontSize="19" letterSpacing="0.8">
            LIBERTY HOME
          </text>
          <line x1="108" y1="60" x2="288" y2="60" stroke="url(#gold-rp)" strokeWidth="1" strokeOpacity="0.65" />
          <text x="108" y="76" fill="#E6C975" fontFamily="Georgia, serif" fontWeight="600" fontSize="11" letterSpacing="3.4">
            REALTY
          </text>
          <text x="108" y="92" fill="#9EB9AC" fontFamily="system-ui, sans-serif" fontSize="9" letterSpacing="1.2">
            IMOBILIÁRIA RESIDENCIAL
          </text>
        </svg>
      );

    case 'realty_urbano':
      // Mid-Century Heritage Estates — Monograma arquitetônico azul-ardósia e cobre
      return (
        <svg viewBox="0 0 320 120" className="block w-full h-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={name}>
          <defs>
            <linearGradient id="bg-ru" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#121C29" />
              <stop offset="100%" stopColor="#1E3046" />
            </linearGradient>
            <linearGradient id="copper-ru" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F2C08A" />
              <stop offset="100%" stopColor="#B8733E" />
            </linearGradient>
          </defs>
          <rect width="320" height="120" fill="url(#bg-ru)" />
          <rect x="8" y="8" width="304" height="104" rx="6" fill="none" stroke="url(#copper-ru)" strokeOpacity="0.35" strokeWidth="1" />
          {/* Emblema geométrico modernista */}
          <g transform="translate(56, 60)">
            <rect x="-32" y="-32" width="64" height="64" rx="10" fill="#0C141E" stroke="url(#copper-ru)" strokeWidth="2" />
            <polygon points="-22,-4 22,-16 22,-9 -22,3" fill="url(#copper-ru)" />
            <rect x="-18" y="4" width="12" height="16" fill="#DCE8F5" opacity="0.9" />
            <rect x="-2" y="0" width="20" height="20" fill="none" stroke="#DCE8F5" strokeWidth="2" />
            <line x1="8" y1="0" x2="8" y2="20" stroke="#DCE8F5" strokeWidth="1.5" />
          </g>
          <text x="106" y="48" fill="#F4F6FA" fontFamily="Georgia, serif" fontWeight="700" fontSize="16" letterSpacing="1.1">
            MID-CENTURY
          </text>
          <text x="106" y="67" fill="#E8B47E" fontFamily="Georgia, serif" fontWeight="600" fontSize="13" letterSpacing="2">
            HERITAGE ESTATES
          </text>
          <line x1="106" y1="76" x2="292" y2="76" stroke="url(#copper-ru)" strokeOpacity="0.5" strokeWidth="1" />
          <text x="106" y="91" fill="#9BB3CC" fontFamily="system-ui, sans-serif" fontSize="9" letterSpacing="1.2">
            ARQUITETURA &amp; PATRIMÔNIO
          </text>
        </svg>
      );

    case 'realty_prime':
      // Bel Air & Colony Prime — Brasão heráldico preto-ônix e ouro champanhe
      return (
        <svg viewBox="0 0 320 120" className="block w-full h-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={name}>
          <defs>
            <linearGradient id="bg-rpr" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#14110B" />
              <stop offset="100%" stopColor="#261F13" />
            </linearGradient>
            <linearGradient id="gold-rpr" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF0B8" />
              <stop offset="50%" stopColor="#D4AF37" />
              <stop offset="100%" stopColor="#9B7720" />
            </linearGradient>
          </defs>
          <rect width="320" height="120" fill="url(#bg-rpr)" />
          <rect x="8" y="8" width="304" height="104" rx="6" fill="none" stroke="url(#gold-rpr)" strokeOpacity="0.48" strokeWidth="1.2" />
          {/* Brasão com coroa e colunas clássicas */}
          <g transform="translate(56, 60)">
            <path d="M 0 -34 L 28 -22 L 24 12 C 22 24 10 32 0 36 C -10 32 -22 24 -24 12 L -28 -22 Z" fill="#0D0B07" stroke="url(#gold-rpr)" strokeWidth="2" />
            <polygon points="-13,-14 -7,-22 0,-15 7,-22 13,-14 10,-9 -10,-9" fill="url(#gold-rpr)" />
            <line x1="-15" y1="-3" x2="15" y2="-3" stroke="url(#gold-rpr)" strokeWidth="2" />
            <rect x="-12" y="0" width="4" height="16" fill="#F5E5B0" />
            <rect x="-2" y="0" width="4" height="16" fill="#F5E5B0" />
            <rect x="8" y="0" width="4" height="16" fill="#F5E5B0" />
            <line x1="-16" y1="18" x2="16" y2="18" stroke="url(#gold-rpr)" strokeWidth="2" />
          </g>
          <text x="104" y="48" fill="#FAF2D8" fontFamily="Georgia, serif" fontWeight="700" fontSize="16" letterSpacing="1">
            BEL AIR &amp; COLONY
          </text>
          <line x1="104" y1="57" x2="292" y2="57" stroke="url(#gold-rpr)" strokeWidth="1" strokeOpacity="0.7" />
          <text x="104" y="75" fill="#E4C158" fontFamily="Georgia, serif" fontWeight="700" fontSize="13" letterSpacing="4">
            PRIME
          </text>
          <text x="104" y="92" fill="#B7A57B" fontFamily="system-ui, sans-serif" fontSize="9" letterSpacing="1.2">
            RESIDÊNCIAS DE ALTO PADRÃO
          </text>
        </svg>
      );

    case 'cars_popular':
      // Garagem Popular Motors — Escudo alado vintage vermelho-rubi e creme
      return (
        <svg viewBox="0 0 320 120" className="block w-full h-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={name}>
          <defs>
            <linearGradient id="bg-cp" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#261013" />
              <stop offset="100%" stopColor="#3B181D" />
            </linearGradient>
            <linearGradient id="cream-cp" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FFF7E4" />
              <stop offset="100%" stopColor="#E1C798" />
            </linearGradient>
          </defs>
          <rect width="320" height="120" fill="url(#bg-cp)" />
          <rect x="8" y="8" width="304" height="104" rx="6" fill="none" stroke="#E1C798" strokeOpacity="0.35" strokeWidth="1" />
          {/* Escudo com volante e asas */}
          <g transform="translate(58, 60)">
            <path d="M -38 -6 L -16 -10 L -16 4 L -34 6 Z" fill="url(#cream-cp)" opacity="0.85" />
            <path d="M 38 -6 L 16 -10 L 16 4 L 34 6 Z" fill="url(#cream-cp)" opacity="0.85" />
            <circle r="24" fill="#170A0C" stroke="url(#cream-cp)" strokeWidth="2.4" />
            <circle r="15" fill="none" stroke="#E05252" strokeWidth="2.4" />
            <circle r="4.5" fill="url(#cream-cp)" />
            <line x1="-15" y1="0" x2="-4" y2="0" stroke="url(#cream-cp)" strokeWidth="2.2" />
            <line x1="4" y1="0" x2="15" y2="0" stroke="url(#cream-cp)" strokeWidth="2.2" />
            <line x1="0" y1="4" x2="0" y2="15" stroke="url(#cream-cp)" strokeWidth="2.2" />
          </g>
          <text x="108" y="49" fill="#FFF5E1" fontFamily="Georgia, serif" fontWeight="700" fontSize="16" letterSpacing="0.8">
            GARAGEM POPULAR
          </text>
          <line x1="108" y1="58" x2="294" y2="58" stroke="#E05252" strokeWidth="1.4" />
          <text x="108" y="76" fill="#E8CFA0" fontFamily="Georgia, serif" fontWeight="700" fontSize="12" letterSpacing="3.2">
            MOTORS
          </text>
          <text x="108" y="92" fill="#C9A8AC" fontFamily="system-ui, sans-serif" fontSize="9" letterSpacing="1.1">
            AUTOMÓVEIS DE CONFIANÇA
          </text>
        </svg>
      );

    case 'cars_multimarcas':
      // Avenida Multimarcas — Emblema triplo chevron azul-petróleo e prata
      return (
        <svg viewBox="0 0 320 120" className="block w-full h-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={name}>
          <defs>
            <linearGradient id="bg-cm" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#101B27" />
              <stop offset="100%" stopColor="#1B3045" />
            </linearGradient>
            <linearGradient id="silver-cm" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F5F8FC" />
              <stop offset="100%" stopColor="#94A8BD" />
            </linearGradient>
          </defs>
          <rect width="320" height="120" fill="url(#bg-cm)" />
          <rect x="8" y="8" width="304" height="104" rx="6" fill="none" stroke="url(#silver-cm)" strokeOpacity="0.35" strokeWidth="1" />
          {/* Hexágono com chevrons de pista */}
          <g transform="translate(56, 60)">
            <polygon points="0,-34 30,-17 30,17 0,34 -30,17 -30,-17" fill="#0B131C" stroke="url(#silver-cm)" strokeWidth="2.2" />
            <polyline points="-14,12 0,-2 14,12" fill="none" stroke="url(#silver-cm)" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <polyline points="-14,0 0,-14 14,0" fill="none" stroke="#E2B94B" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="-14" y1="19" x2="14" y2="19" stroke="#E2B94B" strokeWidth="2" />
          </g>
          <text x="104" y="50" fill="#F2F6FA" fontFamily="Georgia, serif" fontWeight="700" fontSize="18" letterSpacing="1.4">
            AVENIDA
          </text>
          <text x="104" y="70" fill="#E4C158" fontFamily="Georgia, serif" fontWeight="700" fontSize="13.5" letterSpacing="2.2">
            MULTIMARCAS
          </text>
          <line x1="104" y1="78" x2="292" y2="78" stroke="url(#silver-cm)" strokeOpacity="0.45" strokeWidth="1" />
          <text x="104" y="93" fill="#9BB1C7" fontFamily="system-ui, sans-serif" fontSize="9" letterSpacing="1.2">
            SELECIONADOS &amp; EXECUTIVOS
          </text>
        </svg>
      );

    case 'cars_exclusiva':
      // Exclusiva Auto Luxo — Insígnia de capô em diamante preto e ouro maciço
      return (
        <svg viewBox="0 0 320 120" className="block w-full h-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={name}>
          <defs>
            <linearGradient id="bg-ce" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0E0E12" />
              <stop offset="100%" stopColor="#201C16" />
            </linearGradient>
            <linearGradient id="gold-ce" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF0B3" />
              <stop offset="50%" stopColor="#D4AF37" />
              <stop offset="100%" stopColor="#9A751C" />
            </linearGradient>
          </defs>
          <rect width="320" height="120" fill="url(#bg-ce)" />
          <rect x="8" y="8" width="304" height="104" rx="6" fill="none" stroke="url(#gold-ce)" strokeOpacity="0.5" strokeWidth="1.2" />
          {/* Diamante com grade frontal clássica */}
          <g transform="translate(56, 60)">
            <polygon points="0,-35 33,0 0,35 -33,0" fill="#09090C" stroke="url(#gold-ce)" strokeWidth="2.2" />
            <polygon points="0,-25 23,0 0,25 -23,0" fill="none" stroke="url(#gold-ce)" strokeOpacity="0.4" strokeWidth="1" />
            <rect x="-11" y="-12" width="22" height="24" rx="3" fill="none" stroke="url(#gold-ce)" strokeWidth="1.8" />
            <line x1="-5" y1="-11" x2="-5" y2="11" stroke="url(#gold-ce)" strokeWidth="1.5" />
            <line x1="0" y1="-11" x2="0" y2="11" stroke="url(#gold-ce)" strokeWidth="1.5" />
            <line x1="5" y1="-11" x2="5" y2="11" stroke="url(#gold-ce)" strokeWidth="1.5" />
          </g>
          <text x="104" y="49" fill="#FAF0CF" fontFamily="Georgia, serif" fontWeight="700" fontSize="18" letterSpacing="1.6">
            EXCLUSIVA
          </text>
          <line x1="104" y1="58" x2="290" y2="58" stroke="url(#gold-ce)" strokeWidth="1.2" />
          <text x="104" y="75" fill="#E6C35A" fontFamily="Georgia, serif" fontWeight="700" fontSize="12.5" letterSpacing="3">
            AUTO LUXO
          </text>
          <text x="104" y="92" fill="#ACA28B" fontFamily="system-ui, sans-serif" fontSize="9" letterSpacing="1.2">
            SALÃO DE PRESTÍGIO
          </text>
        </svg>
      );

    case 'motos':
      // Duas Rodas Clássicas Motos — Distintivo de moto clube com roda raiada e asas de latão
      return (
        <svg viewBox="0 0 360 120" className="block w-full h-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={name}>
          <defs>
            <linearGradient id="bg-mt" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#141418" />
              <stop offset="50%" stopColor="#231B16" />
              <stop offset="100%" stopColor="#141418" />
            </linearGradient>
            <linearGradient id="brass-mt" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FCE4A6" />
              <stop offset="55%" stopColor="#D4A143" />
              <stop offset="100%" stopColor="#8F631F" />
            </linearGradient>
          </defs>
          <rect width="360" height="120" fill="url(#bg-mt)" />
          <rect x="8" y="8" width="344" height="104" rx="6" fill="none" stroke="url(#brass-mt)" strokeOpacity="0.45" strokeWidth="1.2" />
          {/* Roda raiada com asas duplas */}
          <g transform="translate(76, 56)">
            <path d="M -52 -12 L -20 -12 L -24 -4 L -48 -4 Z" fill="url(#brass-mt)" />
            <path d="M -46 0 L -21 0 L -24 7 L -42 7 Z" fill="url(#brass-mt)" opacity="0.82" />
            <path d="M 52 -12 L 20 -12 L 24 -4 L 48 -4 Z" fill="url(#brass-mt)" />
            <path d="M 46 0 L 21 0 L 24 7 L 42 7 Z" fill="url(#brass-mt)" opacity="0.82" />
            <circle r="24" fill="#101014" stroke="url(#brass-mt)" strokeWidth="3.5" />
            <circle r="17" fill="none" stroke="#EAE4D8" strokeWidth="1.4" strokeDasharray="3 3" />
            <line x1="-17" y1="0" x2="17" y2="0" stroke="#D4A143" strokeWidth="1.2" />
            <line x1="0" y1="-17" x2="0" y2="17" stroke="#D4A143" strokeWidth="1.2" />
            <line x1="-12" y1="-12" x2="12" y2="12" stroke="#D4A143" strokeWidth="1.2" />
            <line x1="12" y1="-12" x2="-12" y2="12" stroke="#D4A143" strokeWidth="1.2" />
            <circle r="5" fill="url(#brass-mt)" />
          </g>
          <text x="142" y="48" fill="#FAF2DE" fontFamily="Georgia, serif" fontWeight="700" fontSize="18" letterSpacing="1.2">
            DUAS RODAS
          </text>
          <text x="142" y="68" fill="#E6B95C" fontFamily="Georgia, serif" fontWeight="700" fontSize="12.5" letterSpacing="2.4">
            CLÁSSICAS MOTOS
          </text>
          <line x1="142" y1="76" x2="334" y2="76" stroke="url(#brass-mt)" strokeOpacity="0.55" strokeWidth="1" />
          <text x="142" y="92" fill="#B5AA98" fontFamily="system-ui, sans-serif" fontSize="9.5" letterSpacing="1.4">
            CONCESSIONÁRIA DE MOTOCICLETAS
          </text>
        </svg>
      );

    case 'clothing_economica':
      // Magazzino Popular do Brás — Selo de alfaiate popular verde-esmeralda e pergaminho
      return (
        <svg viewBox="0 0 320 120" className="block w-full h-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={name}>
          <defs>
            <linearGradient id="bg-ceco" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#10241D" />
              <stop offset="100%" stopColor="#1C3D31" />
            </linearGradient>
          </defs>
          <rect width="320" height="120" fill="url(#bg-ceco)" />
          <rect x="8" y="8" width="304" height="104" rx="6" fill="none" stroke="#E8DEC6" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="4 3" />
          {/* Botão costurado com linha cruzada */}
          <g transform="translate(56, 60)">
            <circle r="31" fill="#0B1914" stroke="#E8DEC6" strokeWidth="2.2" />
            <circle r="24" fill="none" stroke="#34D399" strokeOpacity="0.5" strokeWidth="1.2" strokeDasharray="3 3" />
            <circle cx="-7" cy="-7" r="3" fill="#E8DEC6" />
            <circle cx="7" cy="-7" r="3" fill="#E8DEC6" />
            <circle cx="-7" cy="7" r="3" fill="#E8DEC6" />
            <circle cx="7" cy="7" r="3" fill="#E8DEC6" />
            <line x1="-7" y1="-7" x2="7" y2="7" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" />
            <line x1="7" y1="-7" x2="-7" y2="7" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" />
          </g>
          <text x="104" y="48" fill="#F5EEDB" fontFamily="Georgia, serif" fontWeight="700" fontSize="16" letterSpacing="1">
            MAGAZZINO
          </text>
          <text x="104" y="67" fill="#6EE7B7" fontFamily="Georgia, serif" fontWeight="700" fontSize="12.5" letterSpacing="1.6">
            POPULAR DO BRÁS
          </text>
          <line x1="104" y1="76" x2="294" y2="76" stroke="#E8DEC6" strokeOpacity="0.4" strokeWidth="1" />
          <text x="104" y="92" fill="#A7C4B9" fontFamily="system-ui, sans-serif" fontSize="9" letterSpacing="1.2">
            CONFECÇÕES &amp; VESTUÁRIO
          </text>
        </svg>
      );

    case 'clothing_executiva':
      // Alfaiataria Executiva Santoro — Emblema azul-marinho e ouro com lapela e gravata
      return (
        <svg viewBox="0 0 320 120" className="block w-full h-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={name}>
          <defs>
            <linearGradient id="bg-cex" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#0E1726" />
              <stop offset="100%" stopColor="#1B2B45" />
            </linearGradient>
            <linearGradient id="gold-cex" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F8E29D" />
              <stop offset="100%" stopColor="#C49A3A" />
            </linearGradient>
          </defs>
          <rect width="320" height="120" fill="url(#bg-cex)" />
          <rect x="8" y="8" width="304" height="104" rx="6" fill="none" stroke="url(#gold-cex)" strokeOpacity="0.42" strokeWidth="1" />
          {/* Selo com silhueta de colarinho e gravata */}
          <g transform="translate(56, 60)">
            <circle r="32" fill="#09101B" stroke="url(#gold-cex)" strokeWidth="2" />
            <polygon points="-16,-16 -4,-16 0,6 -12,-2" fill="#F1EFEA" opacity="0.92" />
            <polygon points="16,-16 4,-16 0,6 12,-2" fill="#F1EFEA" opacity="0.92" />
            <polygon points="-4,-13 4,-13 2,-7 5,12 0,18 -5,12 -2,-7" fill="url(#gold-cex)" />
          </g>
          <text x="104" y="46" fill="#E8C768" fontFamily="Georgia, serif" fontWeight="600" fontSize="11" letterSpacing="2.4">
            ALFAIATARIA EXECUTIVA
          </text>
          <text x="104" y="69" fill="#F7F5F0" fontFamily="Georgia, serif" fontWeight="700" fontSize="20" letterSpacing="2.4">
            SANTORO
          </text>
          <line x1="104" y1="77" x2="290" y2="77" stroke="url(#gold-cex)" strokeOpacity="0.5" strokeWidth="1" />
          <text x="104" y="92" fill="#9EB2CC" fontFamily="system-ui, sans-serif" fontSize="9" letterSpacing="1.2">
            TERNOS SOB MEDIDA
          </text>
        </svg>
      );

    case 'clothing_luxo':
    default:
      // Maison Bellini Alta Costura — Medalhão bordô-veludo e ouro italiano
      return (
        <svg viewBox="0 0 320 120" className="block w-full h-full" preserveAspectRatio="xMidYMid slice" role="img" aria-label={name}>
          <defs>
            <linearGradient id="bg-clx" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#1E0D12" />
              <stop offset="100%" stopColor="#35151E" />
            </linearGradient>
            <linearGradient id="gold-clx" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF1BA" />
              <stop offset="50%" stopColor="#D4AF37" />
              <stop offset="100%" stopColor="#9A741B" />
            </linearGradient>
          </defs>
          <rect width="320" height="120" fill="url(#bg-clx)" />
          <rect x="8" y="8" width="304" height="104" rx="6" fill="none" stroke="url(#gold-clx)" strokeOpacity="0.52" strokeWidth="1.2" />
          {/* Medalhão heráldico com monograma MB e coroa */}
          <g transform="translate(56, 60)">
            <circle r="33" fill="#13070A" stroke="url(#gold-clx)" strokeWidth="2.2" />
            <circle r="27" fill="none" stroke="url(#gold-clx)" strokeOpacity="0.45" strokeWidth="1" />
            <polygon points="-10,-16 -5,-22 0,-17 5,-22 10,-16 8,-12 -8,-12" fill="url(#gold-clx)" />
            <text
              x="0"
              y="10"
              textAnchor="middle"
              fill="url(#gold-clx)"
              fontFamily="Georgia, serif"
              fontWeight="700"
              fontSize="22"
              letterSpacing="1"
            >
              MB
            </text>
            <line x1="-14" y1="16" x2="14" y2="16" stroke="url(#gold-clx)" strokeWidth="1.2" />
          </g>
          <text x="104" y="50" fill="#FAF0D2" fontFamily="Georgia, serif" fontWeight="700" fontSize="18" letterSpacing="1.6">
            MAISON BELLINI
          </text>
          <line x1="104" y1="59" x2="294" y2="59" stroke="url(#gold-clx)" strokeWidth="1" strokeOpacity="0.7" />
          <text x="104" y="76" fill="#E6C35A" fontFamily="Georgia, serif" fontWeight="600" fontSize="12" letterSpacing="2.8">
            ALTA COSTURA
          </text>
          <text x="104" y="92" fill="#C9A2AC" fontFamily="system-ui, sans-serif" fontSize="9" letterSpacing="1.2">
            MILÃO · NÁPOLES
          </text>
        </svg>
      );
  }
};

export const StoreIllustration: React.FC<StoreIllustrationProps> = ({
  storeId,
  name,
  className = 'w-full h-24',
}) => {
  return (
    <div
      data-testid={`store-image-${storeId}`}
      className={`relative overflow-hidden rounded-lg border border-white/10 ${className}`}
    >
      <StoreLogoSvg storeId={storeId} name={name} />
    </div>
  );
};
