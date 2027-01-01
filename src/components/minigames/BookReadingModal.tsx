import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { BookOpen, CheckCircle2, ChevronRight } from 'lucide-react';
import {
  BookCatalogItem,
  calculateBookIntelGain,
  getBookDisplayedPage,
  getBooksForAge,
} from '../../game/minigames';
import { playPageFlip, playSuccess, playUiClick } from '../../game/sound';

interface BookReadingModalProps {
  characterAge?: number;
  onComplete: (book: BookCatalogItem) => void;
  onClose: () => void;
}

const PAGE_LINES_LEFT = [92, 86, 95, 78, 90, 82, 94, 74, 88, 66];
const PAGE_LINES_RIGHT = [88, 94, 80, 92, 86, 95, 76, 89, 82, 70];
const PAGE_LINES_ALT = [84, 92, 79, 95, 88, 74, 90, 86, 80, 62];
const FLIP_DURATION_MS = 480;

// Escrita à mão ilegível: traços cursivos determinísticos que só simulam o
// texto da página, sem leitura (letra de mão, como Guilherme pediu).
const handwritingPath = (seed: number, widthPercent: number): string => {
  let state = (seed * 2654435761) % 4294967296;
  const next = () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
  const baseY = 7.2;
  let x = 0.6;
  let d = `M ${x.toFixed(2)} ${baseY.toFixed(2)}`;
  const limit = Math.max(18, widthPercent - 1.5);
  while (x < limit) {
    // palavra: sequência de humps/loops cursivos ligados, com respiro entre palavras
    const letters = 2 + Math.floor(next() * 5);
    for (let i = 0; i < letters && x < limit; i += 1) {
      const w = 1.7 + next() * 1.8;
      const tall = next() < 0.22;
      const h = tall ? 4.6 + next() * 1.6 : 2.1 + next() * 1.7;
      const dip = next() < 0.14 ? 1.5 : 0;
      d += ` q ${(w * 0.28).toFixed(2)} ${(-h).toFixed(2)} ${(w * 0.55).toFixed(2)} ${(-h * 0.32).toFixed(2)}`;
      d += ` q ${(w * 0.3).toFixed(2)} ${(h * 0.55 + dip).toFixed(2)} ${(w * 0.45).toFixed(2)} ${(h * 0.32 - dip).toFixed(2)}`;
      x += w;
    }
    const gap = 1.6 + next() * 1.8;
    x += gap;
    if (x < limit) d += ` m ${gap.toFixed(2)} 0`;
  }
  return d;
};
const GlyphPageLines: React.FC<{ widths: number[]; seedBase: number }> = ({ widths, seedBase }) => (
  <>
    {widths.map((w, idx) => (
      <svg
        key={`${seedBase}-${idx}`}
        aria-hidden="true"
        data-testid="book-handwriting-line"
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
        className="block h-[9px] select-none"
        style={{ width: '100%' }}
      >
        <path
          d={handwritingPath(seedBase + idx * 17, w)}
          fill="none"
          stroke="rgba(74,59,40,0.62)"
          strokeWidth="0.85"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    ))}
  </>
);


interface TurningLeaf {
  id: number;
  frontPage: number;
  backPage: number;
  turning: boolean;
}

export const BookReadingModal: React.FC<BookReadingModalProps> = ({
  characterAge = 24,
  onComplete,
  onClose,
}) => {
  const books = useMemo(() => getBooksForAge(characterAge), [characterAge]);
  const [selectedBook, setSelectedBook] = useState<BookCatalogItem | null>(null);
  const [pagesRead, setPagesRead] = useState(0);
  const pagesReadRef = useRef(0);
  const [turningLeaves, setTurningLeaves] = useState<TurningLeaf[]>([]);
  const leafIdRef = useRef(0);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    return () => {
      timersRef.current.forEach((t) => window.clearTimeout(t));
    };
  }, []);

  const isCompleted = selectedBook ? pagesRead >= selectedBook.readingClicks : false;
  const displayedPage = selectedBook ? getBookDisplayedPage(selectedBook, pagesRead) : 1;
  const progressPct = selectedBook
    ? Math.min(100, Math.round((pagesRead / selectedBook.readingClicks) * 100))
    : 0;
  const intelGain = selectedBook ? calculateBookIntelGain(selectedBook) : 0;

  // Dynamic thickness of stacked cream pages shifts naturally from right to left as user reads
  const leftThickness = selectedBook ? Math.max(3, Math.round(3 + (pagesRead / selectedBook.readingClicks) * 9)) : 3;
  const rightThickness = selectedBook
    ? Math.max(3, Math.round(12 - (pagesRead / selectedBook.readingClicks) * 9))
    : 12;

  const handleSelectBook = (book: BookCatalogItem) => {
    playUiClick();
    timersRef.current.forEach((t) => window.clearTimeout(t));
    timersRef.current = [];
    setTurningLeaves([]);
    setSelectedBook(book);
    pagesReadRef.current = 0;
    setPagesRead(0);
  };

  const handleTurnPage = () => {
    if (!selectedBook || pagesReadRef.current >= selectedBook.readingClicks) return;
    playPageFlip();

    const currentPage = getBookDisplayedPage(selectedBook, pagesReadRef.current);
    const nextPagesRead = pagesReadRef.current + 1;
    const nextDisplayed = getBookDisplayedPage(selectedBook, nextPagesRead);
    pagesReadRef.current = nextPagesRead;

    // Spawn a real 3D flipping leaf so rapid taps still produce smooth overlapping leaves
    const id = ++leafIdRef.current;
    setTurningLeaves((prev) => [
      ...prev.slice(-3),
      { id, frontPage: currentPage, backPage: nextDisplayed, turning: false },
    ]);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        setTurningLeaves((prev) =>
          prev.map((leaf) => (leaf.id === id ? { ...leaf, turning: true } : leaf))
        );
      });
    });

    const cleanupTimer = window.setTimeout(() => {
      setTurningLeaves((prev) => prev.filter((leaf) => leaf.id !== id));
    }, FLIP_DURATION_MS + 80);
    timersRef.current.push(cleanupTimer);

    setPagesRead(nextPagesRead);
    if (nextPagesRead >= selectedBook.readingClicks) {
      playSuccess();
    }
  };

  const coverColor = selectedBook?.spineColor || '#4A1D1F';
  const accentColor = selectedBook?.accentColor || '#D4AF37';

  return createPortal(
    <div
      data-testid="book-reading-modal"
      className="fixed inset-0 z-[90] bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl border border-[#D4AF37]/35 bg-[#101015] shadow-2xl">
        {/* Header sem botão X */}
        <div className="px-4 py-3 border-b border-white/10 bg-[#15151C] flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#D4AF37] shrink-0" />
          <div className="min-w-0">
            <h2 className="font-display text-sm font-bold text-[#F4F1EA] leading-tight break-words">
              {selectedBook ? selectedBook.title : 'Biblioteca de New Nort'}
            </h2>
            <p className="text-[11px] text-[#A6A199] leading-tight break-words">
              {selectedBook
                ? `${selectedBook.author} · ${selectedBook.category}`
                : 'Escolha um livro para ler página por página'}
            </p>
          </div>
        </div>

        {/* Seleção de livro */}
        {!selectedBook && (
          <div className="p-3.5" data-testid="book-shelf">
            <div className="grid grid-cols-3 gap-3">
              {books.map((book) => (
                <button
                  key={book.id}
                  type="button"
                  data-testid={`book-option-${book.id}`}
                  onClick={() => handleSelectBook(book)}
                  className="btn-tactile min-w-0 text-left cursor-pointer group"
                >
                  <span
                    className="relative flex aspect-[3/4] w-full flex-col overflow-hidden rounded-r-md rounded-l-sm border shadow-[0_10px_18px_rgba(0,0,0,0.45)] transition-transform group-hover:-translate-y-0.5"
                    style={{
                      background: `linear-gradient(150deg, ${book.spineColor || '#4A1D1F'} 0%, #14100E 135%)`,
                      borderColor: book.accentColor || '#D4AF37',
                    }}
                  >
                    <span aria-hidden="true" className="absolute inset-y-0 left-0 w-2 bg-black/45" />
                    <span aria-hidden="true" className="absolute inset-y-2 left-2.5 w-px" style={{ backgroundColor: book.accentColor || '#D4AF37' }} />
                    <span className="relative flex h-full flex-col px-3 py-3 pl-4">
                      <span className="text-[7px] font-bold uppercase tracking-[0.08em] leading-tight break-words" style={{ color: book.accentColor || '#D4AF37' }}>
                        {book.category}
                      </span>
                      <span
                        className="mt-1.5 font-display font-bold leading-[1.12] text-[#F7F0DD] break-words"
                        style={{
                          fontSize:
                            book.title.length > 24
                              ? 'clamp(0.52rem,2.6vw,0.68rem)'
                              : book.title.length > 18
                                ? 'clamp(0.58rem,2.9vw,0.76rem)'
                                : 'clamp(0.64rem,3.2vw,0.84rem)',
                        }}
                      >
                        {book.title}
                      </span>
                      <span aria-hidden="true" className="mt-auto mb-2 h-px w-8" style={{ backgroundColor: book.accentColor || '#D4AF37' }} />
                      <span className="text-[8px] leading-tight text-[#E8DFC9] break-words">{book.author}</span>
                    </span>
                  </span>
                  <span className="mt-1.5 block space-y-0.5 text-[10px] leading-tight text-[#A6A199]">
                    <span className="block">{book.pages} páginas</span>
                    <span className="block font-mono-num font-bold text-[#D4AF37]">+{book.intelGain} Inteligência</span>
                  </span>
                </button>
              ))}
            </div>
            <button
              type="button"
              data-testid="book-cancel-btn"
              onClick={onClose}
              className="btn-tactile mt-4 w-full min-h-11 py-2.5 rounded-xl border border-white/12 bg-[#1A1A22] hover:bg-[#23232D] text-xs font-semibold text-[#C5C0B8] cursor-pointer"
            >
              Voltar
            </button>
          </div>
        )}

        {/* Leitura em livro 3D modelado com folhas animadas; cada virada avança várias páginas */}
        {selectedBook && !isCompleted && (
          <div className="p-4 space-y-3.5" data-testid="book-reader-stage">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[#A6A199]">
                <span data-testid="book-page-counter" className="font-mono-num font-semibold text-[#E4E0D8]">
                  Página {displayedPage} / {selectedBook.pages}
                </span>
                <span className="font-mono-num text-[#D4AF37] font-semibold">{progressPct}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-[#D4AF37] transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>

            {/* Palco 3D com perspectiva e mesa escura */}
            <div
              className="relative py-5 px-2 rounded-xl overflow-hidden flex items-center justify-center"
              style={{
                background:
                  'radial-gradient(ellipse at 50% 42%, #2B2118 0%, #16110D 68%, #0C0A08 100%)',
                perspective: '1300px',
              }}
            >
              {/* Sombra difusa do livro sobre a mesa */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 bottom-2.5 -translate-x-1/2 w-[88%] h-7 rounded-full blur-md"
                style={{ backgroundColor: 'rgba(0,0,0,0.72)' }}
              />

              {/* Livro 3D interativo */}
              <button
                type="button"
                data-testid="book-open-spread-btn"
                onClick={handleTurnPage}
                aria-label={`Virar página (${displayedPage} de ${selectedBook.pages})`}
                className="relative w-full max-w-[360px] h-[228px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D4AF37] rounded-lg"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: 'rotateX(16deg) rotateZ(-0.5deg)',
                }}
              >
                {/* Capa dura traseira (couro + moldura dourada) */}
                <div
                  className="absolute inset-0 rounded-lg border-2 shadow-2xl"
                  style={{
                    background: `linear-gradient(135deg, ${coverColor} 0%, #18100E 50%, ${coverColor} 100%)`,
                    borderColor: accentColor,
                    transform: 'translateZ(-10px)',
                    boxShadow:
                      '0 20px 30px rgba(0,0,0,0.65), inset 0 1px 0 rgba(255,255,255,0.18)',
                  }}
                >
                  {/* Nervuras douradas da lombada */}
                  <div
                    className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-5"
                    style={{
                      background:
                        'linear-gradient(90deg, rgba(0,0,0,0.55), rgba(255,255,255,0.1) 50%, rgba(0,0,0,0.55))',
                    }}
                  />
                </div>

                {/* Pilha de folhas 3D esquerda (cresce conforme a leitura avança) */}
                <div
                  aria-hidden="true"
                  className="absolute top-2 bottom-2 left-2 rounded-l-md"
                  style={{
                    width: 'calc(50% - 10px)',
                    background:
                      'repeating-linear-gradient(90deg, #E8DAC0 0px, #CFC0A1 1.5px, #F2E7D0 3px)',
                    transform: `translateZ(${-leftThickness}px) translateX(-2px)`,
                    boxShadow: '-3px 5px 10px rgba(0,0,0,0.42)',
                    height: 'calc(100% - 12px)',
                    top: '8px',
                  }}
                />
                {/* Borda inferior visível das páginas esquerdas (profundidade 3D) */}
                <div
                  aria-hidden="true"
                  className="absolute bottom-[5px] left-[8px] rounded-bl-sm"
                  style={{
                    width: 'calc(50% - 8px)',
                    height: `${leftThickness}px`,
                    background:
                      'repeating-linear-gradient(180deg, #F0E3C8 0px, #C7B48E 1.2px, #EADBBF 2.4px)',
                    transformOrigin: 'top',
                    transform: 'rotateX(-82deg)',
                  }}
                />

                {/* Pilha de folhas 3D direita (diminui conforme a leitura avança) */}
                <div
                  aria-hidden="true"
                  className="absolute top-2 bottom-2 right-2 rounded-r-md"
                  style={{
                    width: 'calc(50% - 10px)',
                    background:
                      'repeating-linear-gradient(90deg, #F2E7D0 0px, #CFC0A1 1.5px, #E8DAC0 3px)',
                    transform: `translateZ(${-rightThickness}px) translateX(2px)`,
                    boxShadow: '3px 5px 10px rgba(0,0,0,0.42)',
                    height: 'calc(100% - 12px)',
                    top: '8px',
                  }}
                />
                {/* Borda inferior visível das páginas direitas (profundidade 3D) */}
                <div
                  aria-hidden="true"
                  className="absolute bottom-[5px] right-[8px] rounded-br-sm"
                  style={{
                    width: 'calc(50% - 8px)',
                    height: `${rightThickness}px`,
                    background:
                      'repeating-linear-gradient(180deg, #F0E3C8 0px, #C7B48E 1.2px, #EADBBF 2.4px)',
                    transformOrigin: 'top',
                    transform: 'rotateX(-82deg)',
                  }}
                />

                {/* Página esquerda base (fixa, com curvatura de lombada) */}
                <div
                  className="absolute top-[7px] bottom-[13px] left-[9px] rounded-l-md overflow-hidden p-3.5 pr-4 flex flex-col justify-between text-left"
                  style={{
                    width: 'calc(50% - 9px)',
                    background:
                      'linear-gradient(90deg, #EFE2C6 0%, #F7EFE0 68%, #DFCEAE 96%, #BDA882 100%)',
                    transform: 'rotateY(5deg) translateZ(1px)',
                    transformOrigin: 'right center',
                    boxShadow: 'inset -10px 0 18px rgba(70,48,22,0.18)',
                  }}
                >
                  <div className="space-y-2">
                    <div className="text-[8px] font-bold uppercase tracking-[0.06em] text-[#7D5E2A] break-words">
                      {selectedBook.category}
                    </div>
                    <div className="h-[1px] bg-[#9E8255]/30" />
                    <div className="space-y-1 pt-0.5">
                      <GlyphPageLines widths={PAGE_LINES_LEFT} seedBase={11} />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-1 pb-1 shrink-0" data-testid="book-page-footer-left">
                    <span className="font-mono-num text-[9px] text-[#7B6649]">
                      {displayedPage > 1 ? displayedPage - 1 : ''}
                    </span>
                    <span className="text-[7px] uppercase tracking-widest text-[#9C8461]">
                      New Nort
                    </span>
                  </div>
                </div>

                {/* Página direita base (próximo conteúdo visível por baixo da folha que vira) */}
                <div
                  className="absolute top-[7px] bottom-[13px] right-[9px] rounded-r-md overflow-hidden p-3.5 pl-4 flex flex-col justify-between text-left"
                  style={{
                    width: 'calc(50% - 9px)',
                    background:
                      'linear-gradient(270deg, #EFE2C6 0%, #F8F1E3 68%, #DFCEAE 96%, #BDA882 100%)',
                    transform: 'rotateY(-5deg) translateZ(1px)',
                    transformOrigin: 'left center',
                    boxShadow: 'inset 10px 0 18px rgba(70,48,22,0.18)',
                  }}
                >
                  <div className="space-y-2">
                    <div className="text-[8px] font-bold uppercase tracking-[0.12em] text-[#7D5E2A] break-words text-right">
                      {selectedBook.title}
                    </div>
                    <div className="h-[1px] bg-[#9E8255]/30" />
                    <div className="space-y-1 pt-0.5">
                      <GlyphPageLines widths={(displayedPage % 2 === 0 ? PAGE_LINES_RIGHT : PAGE_LINES_ALT)} seedBase={47} />
                    </div>
                  </div>
                  <div className="flex items-center justify-end pt-1 pb-1 shrink-0" data-testid="book-page-footer-right">
                    <span className="font-mono-num text-[9px] text-[#7B6649]">
                      {displayedPage}
                    </span>
                  </div>
                </div>

                {/* Marcador de fita vermelha saindo pela parte inferior da lombada */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-1/2 -translate-x-1/2 -bottom-2.5 w-2.5 h-6"
                  style={{
                    background: 'linear-gradient(90deg, #7F1D1D, #B91C1C, #7F1D1D)',
                    clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 78%, 0 100%)',
                    transform: 'translateZ(3px)',
                    boxShadow: '0 3px 6px rgba(0,0,0,0.45)',
                  }}
                />

                {/* Sulco central da lombada com sombra realista */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute top-[6px] bottom-[8px] left-1/2 -translate-x-1/2 w-6"
                  style={{
                    background:
                      'linear-gradient(90deg, rgba(0,0,0,0) 0%, rgba(45,30,12,0.28) 42%, rgba(25,15,6,0.45) 50%, rgba(45,30,12,0.28) 58%, rgba(0,0,0,0) 100%)',
                    transform: 'translateZ(3px)',
                  }}
                />

                {/* Folhas 3D virando da direita para a esquerda com frente e verso */}
                {turningLeaves.map((leaf, idx) => (
                  <div
                    key={leaf.id}
                    data-testid="book-turning-leaf"
                    className="pointer-events-none absolute top-[7px] bottom-[13px] right-[9px]"
                    style={{
                      width: 'calc(50% - 9px)',
                      transformOrigin: 'left center',
                      transformStyle: 'preserve-3d',
                      transition: `transform ${FLIP_DURATION_MS}ms cubic-bezier(0.38, 0.08, 0.22, 1)`,
                      transform: leaf.turning
                        ? `translateZ(${6 + idx * 0.5}px) rotateY(-174deg)`
                        : `translateZ(${4 + idx * 0.5}px) rotateY(-5deg)`,
                    }}
                  >
                    {/* Frente da folha */}
                    <div
                      className="absolute inset-0 rounded-r-md p-3.5 pl-4 flex flex-col justify-between text-left"
                      style={{
                        backfaceVisibility: 'hidden',
                        background: leaf.turning
                          ? 'linear-gradient(270deg, #E2D2B4 0%, #F4EAD6 55%, #C9B38C 100%)'
                          : 'linear-gradient(270deg, #EFE2C6 0%, #F8F1E3 68%, #D7C4A0 100%)',
                        boxShadow: leaf.turning
                          ? '8px 0 18px rgba(0,0,0,0.32)'
                          : '2px 0 6px rgba(0,0,0,0.16)',
                      }}
                    >
                      <div className="space-y-2">
                        <div className="text-[8px] font-bold uppercase tracking-[0.12em] text-[#7D5E2A] break-words text-right">
                          {selectedBook.title}
                        </div>
                        <div className="h-[1px] bg-[#9E8255]/30" />
                        <div className="space-y-1 pt-0.5">
                          <GlyphPageLines widths={PAGE_LINES_RIGHT} seedBase={83} />
                        </div>
                      </div>
                      <div className="flex justify-end font-mono-num text-[9px] leading-none text-[#7B6649] pb-1 shrink-0">
                        {leaf.frontPage}
                      </div>
                    </div>

                    {/* Verso da folha (aparece espelhado corretamente após passar de 90°) */}
                    <div
                      className="absolute inset-0 rounded-l-md p-3.5 pr-4 flex flex-col justify-between text-left"
                      style={{
                        backfaceVisibility: 'hidden',
                        transform: 'rotateY(180deg)',
                        background:
                          'linear-gradient(90deg, #E5D6B8 0%, #F5ECDA 62%, #C9B38C 100%)',
                        boxShadow: '-8px 0 18px rgba(0,0,0,0.28)',
                      }}
                    >
                      <div className="space-y-2">
                        <div className="text-[8px] font-bold uppercase tracking-[0.06em] text-[#7D5E2A] break-words">
                          {selectedBook.category}
                        </div>
                        <div className="h-[1px] bg-[#9E8255]/30" />
                        <div className="space-y-1 pt-0.5">
                          <GlyphPageLines widths={PAGE_LINES_LEFT} seedBase={131} />
                        </div>
                      </div>
                      <div className="font-mono-num text-[9px] text-[#7B6649]">
                        {leaf.backPage > 1 ? leaf.backPage - 1 : ''}
                      </div>
                    </div>
                  </div>
                ))}
              </button>
            </div>

            <p className="text-[11px] text-[#A6A199] text-center">
              Toque no livro ou no botão abaixo para virar 1 folha por vez
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onClose}
                className="btn-tactile w-full min-h-11 py-2.5 px-3 rounded-xl border border-white/12 bg-[#1A1A22] hover:bg-[#23232D] text-xs font-semibold text-[#C5C0B8] cursor-pointer"
              >
                Desistir
              </button>
              <button
                type="button"
                data-testid="book-turn-page-btn"
                onClick={handleTurnPage}
                className="btn-tactile w-full min-h-11 inline-flex items-center justify-center gap-1 py-2.5 px-3 rounded-xl bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-xs font-bold cursor-pointer"
              >
                <span>Virar Página</span>
                <ChevronRight className="w-4 h-4 shrink-0" />
              </button>
            </div>
          </div>
        )}

        {/* Conclusão */}
        {selectedBook && isCompleted && (
          <div className="p-5 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-full bg-emerald-950/70 border border-emerald-500/50 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6 text-emerald-400" />
            </div>
            <div className="space-y-1">
              <h3 className="font-display text-base font-bold text-[#F4F1EA]">
                Leitura Concluída
              </h3>
              <p className="text-xs text-[#C5C0B8] leading-relaxed">
                Você leu todas as {selectedBook.pages} páginas de <strong>{selectedBook.title}</strong>.
              </p>
            </div>
            <div className="rounded-lg border border-[#D4AF37]/30 bg-[#191610] py-2 px-3 text-xs font-mono-num text-[#D4AF37] font-bold">
              +{intelGain} Inteligência
            </div>
            <button
              type="button"
              data-testid="book-finish-btn"
              onClick={() => onComplete(selectedBook)}
              className="btn-tactile w-full min-h-11 py-2.5 px-4 rounded-xl bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-xs font-bold cursor-pointer"
            >
              Concluir Leitura
            </button>
          </div>
        )}
      </div>
    </div>,
    document.body
  );
};
