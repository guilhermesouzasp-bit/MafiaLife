import { assetPath } from '../game/assetPath';
import React, { useEffect, useMemo, useState } from 'react';
import houseCraftsmanImg from '../assets/images/us_20c_craftsman_bungalow_1797554033630.jpg';
import houseCapeCodImg from '../assets/images/us_20c_cape_cod_1797554034492.jpg';
import houseBrickTownhouseImg from '../assets/images/us_20c_brick_townhouse_1797554035678.jpg';
import houseSuburbanRanchImg from '../assets/images/us_20c_suburban_ranch_1797554037248.jpg';
import houseColonialSuburbanImg from '../assets/images/us_20c_colonial_suburban_1797554038113.jpg';
import houseModernistHillsideImg from '../assets/images/us_20c_modernist_hillside_1797554039001.jpg';

const CLASSIC_MIDCENTURY_BUNGALOW = assetPath('/assets/isometric/prop_bungalo_modernista_1964.png');
const CLASSIC_SUBURBAN_ESTATE = assetPath('/assets/isometric/prop_sobrado_condominio_2003.png');

// Casas editadas para remover os carros da garagem. O sufixo _sem_carro_v2 no
// nome do arquivo é proposital: URL nova não é servida pelo precache antigo
// do PWA, que ainda guardava as imagens com carro.
const HOUSE_SEM_CARRO: Record<string, string> = {
  us_veranda_masonry_home: assetPath('/assets/isometric/prop_alvenaria_varanda_1972_sem_carro_v2.svg'),
  us_porch_country_estate: assetPath('/assets/isometric/prop_chacara_alpendre_1984_sem_carro_v2.svg'),
  us_high_wall_fortress_villa: assetPath('/assets/isometric/prop_casa_muro_alto_1995_sem_carro_v2.svg'),
  casa_geminada_esquina_1968: assetPath('/assets/isometric/prop_casa_geminada_esquina_1968_sem_carro_v2.svg'),
  sobrado_colonial_sacada_1954: assetPath('/assets/isometric/prop_sobrado_colonial_sacada_1954_sem_carro_v2.svg'),
  residencia_pedra_torreao_1978: assetPath('/assets/isometric/prop_residencia_pedra_torreao_1978_sem_carro_v2.svg'),
  palacete_neoclassico_1992: assetPath('/assets/isometric/prop_palacete_neoclassico_1992_sem_carro_v2.svg'),
};

// Nomes antigos (com carro) que saves/telas antigas ainda podem referenciar.
const STALE_HOUSE_IMAGE_TO_SEM_CARRO: Record<string, string> = {
  prop_alvenaria_varanda_1972: HOUSE_SEM_CARRO.us_veranda_masonry_home,
  prop_chacara_alpendre_1984: HOUSE_SEM_CARRO.us_porch_country_estate,
  prop_casa_muro_alto_1995: HOUSE_SEM_CARRO.us_high_wall_fortress_villa,
  prop_casa_geminada_esquina_1968: HOUSE_SEM_CARRO.casa_geminada_esquina_1968,
  prop_sobrado_colonial_sacada_1954: HOUSE_SEM_CARRO.sobrado_colonial_sacada_1954,
  prop_residencia_pedra_torreao_1978: HOUSE_SEM_CARRO.residencia_pedra_torreao_1978,
  prop_palacete_neoclassico_1992: HOUSE_SEM_CARRO.palacete_neoclassico_1992,
};

interface HouseIllustrationProps {
  variantId?: string;
  image?: string;
  name?: string;
  condition?: number;
  className?: string;
}

const HOUSE_ASSET_BY_VARIANT: Record<string, { src: string; isJpg: boolean }> = {
  us_cape_cod_cottage: { src: houseCraftsmanImg, isJpg: true },
  us_suburban_ranch: { src: houseCapeCodImg, isJpg: true },
  us_brooklyn_brownstone: { src: houseBrickTownhouseImg, isJpg: true },
  us_american_craftsman: { src: houseSuburbanRanchImg, isJpg: true },
  us_colonial_revival: { src: CLASSIC_MIDCENTURY_BUNGALOW, isJpg: false },
  us_manhattan_penthouse: { src: houseColonialSuburbanImg, isJpg: true },
  us_hamptons_manor: { src: houseModernistHillsideImg, isJpg: true },
  us_beverly_hills_mansion: { src: CLASSIC_SUBURBAN_ESTATE, isJpg: false },
  // Legacy save variant aliases
  bungalo_modernista_1964: { src: CLASSIC_MIDCENTURY_BUNGALOW, isJpg: false },
  casa_alvenaria_varanda_1972: { src: houseCraftsmanImg, isJpg: true },
  loja_comercial_1976: { src: houseBrickTownhouseImg, isJpg: true },
  sobrado_tijolo_1979: { src: houseCapeCodImg, isJpg: true },
  chacara_alpendre_1984: { src: houseSuburbanRanchImg, isJpg: true },
  apto_pastilha_1989: { src: houseColonialSuburbanImg, isJpg: true },
  casa_muro_alto_1995: { src: houseModernistHillsideImg, isJpg: true },
  sobrado_condominio_2003: { src: CLASSIC_SUBURBAN_ESTATE, isJpg: false },
};

function resolveHouseAsset(variantId?: string, image?: string): { src: string; isJpg: boolean } {
  // Casa sem carro tem prioridade sobre qualquer caminho salvo antigo:
  // a tela da propriedade possuída nunca volta a mostrar carro na garagem.
  if (variantId && HOUSE_SEM_CARRO[variantId]) {
    return { src: HOUSE_SEM_CARRO[variantId], isJpg: false };
  }
  if (image) {
    for (const [staleName, semCarroSrc] of Object.entries(STALE_HOUSE_IMAGE_TO_SEM_CARRO)) {
      if (image.includes(staleName)) return { src: semCarroSrc, isJpg: false };
    }
  }
  if (variantId && HOUSE_ASSET_BY_VARIANT[variantId]) {
    return HOUSE_ASSET_BY_VARIANT[variantId];
  }
  if (image) {
    if (image.includes('craftsman_bungalow')) return { src: houseCraftsmanImg, isJpg: true };
    if (image.includes('cape_cod')) return { src: houseCapeCodImg, isJpg: true };
    if (image.includes('brick_townhouse') || image.includes('brownstone')) {
      return { src: houseBrickTownhouseImg, isJpg: true };
    }
    if (image.includes('suburban_ranch')) return { src: houseSuburbanRanchImg, isJpg: true };
    if (image.includes('bungalo_modernista')) return { src: CLASSIC_MIDCENTURY_BUNGALOW, isJpg: false };
    if (image.includes('colonial_suburban') || image.includes('colonial_revival')) {
      return { src: houseColonialSuburbanImg, isJpg: true };
    }
    if (image.includes('modernist_hillside') || image.includes('hamptons')) {
      return { src: houseModernistHillsideImg, isJpg: true };
    }
    if (image.includes('sobrado_condominio') || image.includes('mediterranean')) {
      return { src: CLASSIC_SUBURBAN_ESTATE, isJpg: false };
    }
    return { src: image, isJpg: image.endsWith('.jpg') || image.endsWith('.jpeg') };
  }
  return { src: houseCraftsmanImg, isJpg: true };
}

/**
 * Cache em memória para recortes transparentes das casas em JPEG,
 * evitando reprocessamento e mantendo paredes/janelas brancas internas intactas.
 */
const cutoutCache = new Map<string, string>();
const cutoutPending = new Map<string, Promise<string>>();

function removeOuterPaperBackdrop(src: string): Promise<string> {
  const cached = cutoutCache.get(src);
  if (cached) return Promise.resolve(cached);

  const pending = cutoutPending.get(src);
  if (pending) return pending;

  const task = new Promise<string>((resolve) => {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
      resolve(src);
      return;
    }

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const w = img.naturalWidth;
        const h = img.naturalHeight;
        if (!w || !h) {
          resolve(src);
          return;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          resolve(src);
          return;
        }
        ctx.drawImage(img, 0, 0);
        const imageData = ctx.getImageData(0, 0, w, h);
        const data = imageData.data;

        // Amostra a cor média dos 4 cantos para calibrar o papel claro de fundo
        const cornerOffsets = [
          0,
          (w - 1) * 4,
          (h - 1) * w * 4,
          ((h - 1) * w + (w - 1)) * 4,
        ];
        let bgR = 0;
        let bgG = 0;
        let bgB = 0;
        for (const off of cornerOffsets) {
          bgR += data[off];
          bgG += data[off + 1];
          bgB += data[off + 2];
        }
        bgR /= 4;
        bgG /= 4;
        bgB /= 4;

        const isOuterPaper = (idx: number): boolean => {
          const p = idx * 4;
          const r = data[p];
          const g = data[p + 1];
          const b = data[p + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;
          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC - minC;
          const distBg = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
          return (lum >= 216 && sat <= 34) || (lum >= 202 && distBg <= 42);
        };

        // Flood-fill a partir das 4 bordas da imagem: remove apenas o fundo externo
        const total = w * h;
        const mask = new Uint8Array(total); // 1 = fundo externo transparente
        const queue = new Int32Array(total);
        let head = 0;
        let tail = 0;

        const enqueueIfPaper = (x: number, y: number) => {
          const idx = y * w + x;
          if (mask[idx] === 0 && isOuterPaper(idx)) {
            mask[idx] = 1;
            queue[tail++] = idx;
          }
        };

        for (let x = 0; x < w; x++) {
          enqueueIfPaper(x, 0);
          enqueueIfPaper(x, h - 1);
        }
        for (let y = 1; y < h - 1; y++) {
          enqueueIfPaper(0, y);
          enqueueIfPaper(w - 1, y);
        }

        while (head < tail) {
          const idx = queue[head++];
          const x = idx % w;
          const y = (idx - x) / w;
          if (x > 0) enqueueIfPaper(x - 1, y);
          if (x + 1 < w) enqueueIfPaper(x + 1, y);
          if (y > 0) enqueueIfPaper(x, y - 1);
          if (y + 1 < h) enqueueIfPaper(x, y + 1);
        }

        // Aplica transparência no fundo externo e suaviza halo de 1 pixel no contorno
        for (let i = 0; i < total; i++) {
          if (mask[i] === 1) {
            data[i * 4 + 3] = 0;
          }
        }

        for (let y = 1; y < h - 1; y++) {
          for (let x = 1; x < w - 1; x++) {
            const idx = y * w + x;
            if (mask[idx] !== 0) continue;
            const touchesBg =
              mask[idx - 1] === 1 ||
              mask[idx + 1] === 1 ||
              mask[idx - w] === 1 ||
              mask[idx + w] === 1;
            if (!touchesBg) continue;
            const p = idx * 4;
            const lum = 0.299 * data[p] + 0.587 * data[p + 1] + 0.114 * data[p + 2];
            const sat = Math.max(data[p], data[p + 1], data[p + 2]) - Math.min(data[p], data[p + 1], data[p + 2]);
            if (lum >= 195 && sat <= 40) {
              data[p + 3] = Math.round(data[p + 3] * 0.35);
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const resultUrl = canvas.toDataURL('image/png');
        cutoutCache.set(src, resultUrl);
        resolve(resultUrl);
      } catch {
        resolve(src);
      }
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });

  cutoutPending.set(src, task);
  task.finally(() => cutoutPending.delete(src));
  return task;
}

/**
 * Ilustração arquitetônica isométrica 2D de residências com fundo escuro de estúdio
 * padronizado ao visual da garagem de veículos.
 */
export const HouseIllustration: React.FC<HouseIllustrationProps> = ({
  variantId,
  image,
  name,
  className = 'w-full h-36',
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const asset = useMemo(() => resolveHouseAsset(variantId, image), [variantId, image]);
  const [resolvedSrc, setResolvedSrc] = useState<string>(() =>
    asset.isJpg ? cutoutCache.get(asset.src) || asset.src : asset.src
  );

  useEffect(() => {
    setImgFailed(false);
    if (!asset.isJpg) {
      setResolvedSrc(asset.src);
      return;
    }
    const cached = cutoutCache.get(asset.src);
    if (cached) {
      setResolvedSrc(cached);
      return;
    }
    let cancelled = false;
    setResolvedSrc(asset.src);
    removeOuterPaperBackdrop(asset.src).then((processed) => {
      if (!cancelled) {
        setResolvedSrc(processed);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [asset.src, asset.isJpg]);

  return (
    <div
      data-testid={variantId ? `house-illustration-${variantId}` : 'house-illustration'}
      className={`relative overflow-hidden rounded-xl border border-[#D4AF37]/20 bg-[#23232C] flex items-center justify-center ${className}`}
    >
      {!imgFailed ? (
        <img
          src={resolvedSrc}
          alt={name || 'Residência isométrica'}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-contain select-none pointer-events-none py-1 px-0 drop-shadow-[0_10px_18px_rgba(0,0,0,0.65)] transition-transform duration-300"
        />
      ) : (
        <div className="text-[11px] text-[#A8A39A] text-center px-3">
          {name || 'Imóvel Residencial'}
        </div>
      )}
    </div>
  );
};
