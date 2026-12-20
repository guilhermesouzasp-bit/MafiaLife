import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BookOpen, CheckCircle2, ChevronLeft, FileText, Sparkles, User, X } from 'lucide-react';
import {
  BookCatalogItem,
  getBookDisplayedPage,
  getBooksForAge,
} from '../../game/minigames';
import { playPageFlip, playSuccess, playUiClick } from '../../game/sound';

interface BookReadingModalProps {
  characterAge?: number;
  onComplete: (book: BookCatalogItem) => void;
  onClose: () => void;
}

/**
 * Pure 2D vector symbolic page content (calligraphic ink strokes + ornamental drop-cap + thematic motif)
 * symbolizing printed book text without literal prose.
 */
const SymbolicBookPageSvg: React.FC<{
  book: BookCatalogItem;
  pageNumber: number;
  side: 'left' | 'right';
}> = ({ book, pageNumber, side }) => {
  const seed = pageNumber * 17 + (side === 'left' ? 3 : 11);
  const widths = Array.from({ length: 10 }, (_, idx) => {
    if (idx === 4 || idx === 9) return 54 + ((seed + idx * 13) % 24);
    return 78 + ((seed + idx * 19) % 20);
  });

  return (
    <svg
      viewBox="0 0 200 250"
      className="w-full h-full select-none"
      aria-hidden="true"
    >
      {/* Subtle 2D paper grain lines & corner ornament */}
      <rect
        x="10"
        y="10"
        width="180"
        height="230"
        rx="3"
        fill="none"
        stroke="#B89B6A"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      <rect
        x="14"
        y="14"
        width="172"
        height="222"
        rx="2"
        fill="none"
        stroke="#B89B6A"
        strokeOpacity="0.22"
        strokeWidth="0.7"
      />

      {/* Running header rule */}
      <line x1="24" y1="27" x2="176" y2="27" stroke="#8C6E45" strokeOpacity="0.35" strokeWidth="0.9" />
      <rect
        x={side === 'left' ? 24 : 114}
        y="20"
        width="62"
        height="3.2"
        rx="1.6"
        fill="#7C5E3B"
        fillOpacity="0.45"
      />

      {/* Chapter emblem / drop-cap ornament */}
      {side === 'left' ? (
        <g>
          <rect
            x="24"
            y="38"
            width="28"
            height="28"
            rx="4"
            fill={book.accentColor}
            fillOpacity="0.16"
            stroke={book.accentColor}
            strokeOpacity="0.7"
            strokeWidth="1.2"
          />
          <path
            d="M32 58 L38 44 L44 58 M34.5 53.5 L41.5 53.5"
            stroke={book.accentColor}
            strokeWidth="1.9"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* 3 short lines next to drop-cap */}
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M60 ${43 + i * 9} Q ${92 + (i % 2) * 8} ${41.5 + i * 9} ${124 + (i % 3) * 10} ${43 + i * 9} T ${166 - i * 4} ${43 + i * 9}`}
              fill="none"
              stroke="#3B2B1C"
              strokeOpacity="0.72"
              strokeWidth="2.1"
              strokeLinecap="round"
            />
          ))}
        </g>
      ) : (
        <g>
          {/* Thematic 2D mini-illustration emblem on right page */}
          <rect
            x="66"
            y="36"
            width="68"
            height="36"
            rx="5"
            fill={book.accentColor}
            fillOpacity="0.1"
            stroke={book.accentColor}
            strokeOpacity="0.48"
            strokeWidth="1"
          />
          {book.coverKey === 'principe' && (
            <path
              d="M88 62 L92 47 L100 53 L108 47 L112 62 Z M86 64 L114 64"
              fill={book.accentColor}
              fillOpacity="0.78"
              stroke="#3B2B1C"
              strokeWidth="1"
            />
          )}
          {book.coverKey === 'arte_guerra' && (
            <g stroke={book.accentColor} strokeWidth="1.8" fill="none" strokeLinecap="round">
              <circle cx="100" cy="54" r="11" strokeOpacity="0.65" />
              <line x1="88" y1="54" x2="112" y2="54" />
              <line x1="100" y1="42" x2="100" y2="66" />
              <circle cx="100" cy="54" r="2.5" fill={book.accentColor} />
            </g>
          )}
          {book.coverKey === 'capital_sombra' && (
            <g stroke={book.accentColor} strokeWidth="1.7" fill="none" strokeLinecap="round">
              <line x1="84" y1="48" x2="116" y2="48" />
              <line x1="100" y1="43" x2="100" y2="64" />
              <path d="M84 48 L79 57 L89 57 Z" fill={book.accentColor} fillOpacity="0.3" />
              <path d="M116 48 L111 57 L121 57 Z" fill={book.accentColor} fillOpacity="0.3" />
              <line x1="92" y1="64" x2="108" y2="64" />
            </g>
          )}
          {book.coverKey === 'codigo_honra' && (
            <g>
              <circle cx="100" cy="54" r="11" fill={book.accentColor} fillOpacity="0.22" stroke={book.accentColor} strokeWidth="1.4" />
              <path d="M94 54 L99 59 L107 49" fill="none" stroke={book.accentColor} strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
            </g>
          )}
        </g>
      )}

      {/* Stylized 2D ink script lines symbolizing written paragraphs */}
      {widths.map((pct, i) => {
        const y = 82 + i * 13;
        const xEnd = 24 + (152 * pct) / 100;
        const midX = (24 + xEnd) / 2;
        const wave = i % 2 === 0 ? -1.4 : 1.4;
        return (
          <path
            key={i}
            d={`M24 ${y} Q ${(24 + midX) / 2} ${y + wave} ${midX} ${y} T ${xEnd} ${y}`}
            fill="none"
            stroke="#3B2B1C"
            strokeOpacity={i === 4 || i === 9 ? 0.56 : 0.72}
            strokeWidth="2"
            strokeLinecap="round"
          />
        );
      })}

      {/* Bottom page number footer */}
      <text
        x="100"
        y="228"
        textAnchor="middle"
        fill="#6B5335"
        fontSize="10"
        fontFamily="monospace"
        fontWeight="700"
      >
        — {pageNumber} —
      </text>
    </svg>
  );
};

export const BookReadingModal: React.FC<BookReadingModalProps> = ({
  characterAge = 18,
  onComplete,
  onClose,
}) => {
  const [selectedBook, setSelectedBook] = useState<BookCatalogItem | null>(null);
  const [pagesRead, setPagesRead] = useState(0);
  const [flipKey, setFlipKey] = useState(0);
  const [flippingFromPage, setFlippingFromPage] = useState<number | null>(null);
  const flipTimeoutRef = useRef<number | null>(null);
  const isChildReader = characterAge < 12;
  const availableBooks = getBooksForAge(characterAge);

  useEffect(() => {
    return () => {
      if (flipTimeoutRef.current) window.clearTimeout(flipTimeoutRef.current);
    };
  }, []);

  const finished = Boolean(selectedBook && pagesRead >= selectedBook.pages);

  const handleTurnOnePage = useCallback(() => {
    if (!selectedBook || pagesRead >= selectedBook.pages) return;
    const currentPage = getBookDisplayedPage(selectedBook, pagesRead);
    const nextRead = pagesRead + 1;

    setFlippingFromPage(currentPage);
    setFlipKey((k) => k + 1);
    setPagesRead(nextRead);

    if (nextRead >= selectedBook.pages) {
      playPageFlip();
      window.setTimeout(() => playSuccess(), 160);
    } else {
      playPageFlip();
    }

    if (flipTimeoutRef.current) window.clearTimeout(flipTimeoutRef.current);
    flipTimeoutRef.current = window.setTimeout(() => {
      setFlippingFromPage(null);
    }, 350);
  }, [pagesRead, selectedBook]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        onClose();
      } else if (selectedBook && !finished && (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight')) {
        e.preventDefault();
        handleTurnOnePage();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [finished, handleTurnOnePage, onClose, selectedBook]);

  const displayedPage = selectedBook ? getBookDisplayedPage(selectedBook, pagesRead) : 1;
  const leftPageNum = Math.max(1, displayedPage - 1);
  const progressPct = selectedBook ? Math.round((pagesRead / selectedBook.pages) * 100) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="book-minigame-title"
      data-testid="book-minigame-modal"
      className="fixed inset-0 z-50 bg-black/84 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
    >
      <div className="w-full max-w-3xl rounded-xl border border-[#D4AF37]/35 bg-[#121216] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between gap-3 bg-[#15151B]">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-[#D4AF37] shrink-0" />
            <div className="min-w-0">
              <h3
                id="book-minigame-title"
                className="font-display text-base sm:text-lg font-bold text-[#F4F1EA] leading-tight"
              >
                {selectedBook ? selectedBook.title : 'Biblioteca'}
              </h3>
              <p className="text-[11px] text-[#9C978E]">
                {selectedBook
                  ? `${selectedBook.author} · ${selectedBook.pages} páginas`
                  : 'Escolha uma obra para abrir o livro e ler página por página'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar mini-game de leitura"
            className="p-2 rounded-lg border border-white/10 bg-[#1B1B23] hover:bg-[#252530] text-[#D6D2CA] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-5">
          {!selectedBook ? (
            /* Step 1: Information-only Book Selection Grid (no cover images) */
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {availableBooks.map((book) => (
                <button
                  key={book.id}
                  type="button"
                  data-testid={`book-option-${book.id}`}
                  onClick={() => {
                    playUiClick();
                    setSelectedBook(book);
                    setPagesRead(0);
                    setFlippingFromPage(null);
                  }}
                  className="group text-left rounded-xl border border-white/12 bg-[#17171D] hover:border-[#D4AF37]/75 hover:bg-[#1C1B22] transition-all p-4 flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div className="space-y-2">
                    <span className="inline-block text-[10px] font-semibold uppercase tracking-wide text-[#D4AF37]">
                      {book.category}
                    </span>
                    <div className="font-display text-base font-bold text-[#F4F1EA] leading-snug">
                      {book.title}
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-[#B5B0A8]">
                      <User className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                      <span>{book.author}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-xs text-[#9C978E] font-mono-num">
                      <FileText className="w-3.5 h-3.5 text-[#9C978E] shrink-0" />
                      <span>{book.pages} páginas</span>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-white/8 flex items-center justify-end">
                    <span className="text-xs font-semibold text-[#D4AF37] group-hover:underline">
                      Abrir Livro →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            /* Step 2: 2D Illustrated Open Hardcover Book — Click Anywhere on Book to Turn 1 Page */
            <div className="space-y-4">
              {/* Top Reading Controls & Progress */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    playUiClick();
                    setSelectedBook(null);
                    setPagesRead(0);
                    setFlippingFromPage(null);
                  }}
                  className="inline-flex items-center gap-1 text-xs text-[#B5B0A8] hover:text-[#F4F1EA] cursor-pointer"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  Trocar livro
                </button>

                <div className="flex items-center gap-3 text-xs font-mono-num">
                  <span data-testid="book-page-indicator" className="text-[#F4F1EA] font-semibold">
                    Página {displayedPage} de {selectedBook.pages}
                  </span>
                  <span data-testid="book-read-count" className="text-[#D4AF37] font-bold">
                    {pagesRead}/{selectedBook.pages} lidas
                  </span>
                </div>
              </div>

              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#991B1B] to-[#D4AF37] transition-all duration-200"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              {/* Interactive 2D Open Book Stage (Clicking anywhere turns 1 page with animated 2D leaf flip) */}
              <button
                type="button"
                data-testid="book-spread-btn"
                onClick={handleTurnOnePage}
                disabled={finished}
                aria-label={
                  finished
                    ? `Leitura concluída de ${selectedBook.title}`
                    : `Clicar na tela do livro para virar e ler a página ${displayedPage} de ${selectedBook.pages}`
                }
                className={`group relative w-full rounded-2xl border border-[#D4AF37]/25 bg-gradient-to-b from-[#1B1612] via-[#13100E] to-[#0D0B0A] p-4 sm:p-7 text-left focus-visible:outline-2 focus-visible:outline-[#D4AF37] transition-colors ${
                  finished ? 'cursor-default' : 'cursor-pointer hover:border-[#D4AF37]/60'
                }`}
              >
                {/* Desk ambient vignette */}
                <div className="book-stage-3d relative mx-auto w-full max-w-[560px]">
                  {/* Hardcover Outer Binding Frame (2D flat illustrated book cover board) */}
                  <div
                    className="relative rounded-xl p-2 sm:p-2.5 shadow-[0_18px_40px_rgba(0,0,0,0.75)] border-2 border-[#D4AF37]/45"
                    style={{ backgroundColor: selectedBook.spineColor }}
                  >
                    {/* Stacked paper thickness edges (Left & Right 2D book blocks) */}
                    <div className="relative grid grid-cols-2 rounded-lg bg-[#E9DAC0] p-1 shadow-inner">
                      {/* Left Page Stack Rim */}
                      <div
                        className="pointer-events-none absolute inset-y-1 left-0 w-1.5 rounded-l-md"
                        style={{
                          background:
                            'repeating-linear-gradient(90deg, #D9C4A1 0px, #F4E8D1 1px, #C6AE87 2px)',
                        }}
                      />
                      {/* Right Page Stack Rim */}
                      <div
                        className="pointer-events-none absolute inset-y-1 right-0 w-1.5 rounded-r-md"
                        style={{
                          background:
                            'repeating-linear-gradient(90deg, #C6AE87 0px, #F4E8D1 1px, #D9C4A1 2px)',
                        }}
                      />

                      {/* LEFT OPEN 2D PAGE */}
                      <div className="relative aspect-[4/5] bg-gradient-to-r from-[#EFE1C6] via-[#F7ECDA] to-[#E6D3B1] rounded-l-md border-r border-[#8A6D43]/35 overflow-hidden">
                        {pagesRead === 0 ? (
                          /* Clean typographic frontispiece without cover image */
                          <div className="w-full h-full flex flex-col items-center justify-center p-4 sm:p-6 text-center gap-2.5">
                            <span className="text-[9px] sm:text-[10px] font-semibold uppercase tracking-widest text-[#8C6E45]">
                              {selectedBook.category}
                            </span>
                            <div className="w-10 h-px bg-[#8C6E45]/50" />
                            <div className="font-display text-xs sm:text-sm font-bold text-[#3B2B1C] leading-snug">
                              {selectedBook.title}
                            </div>
                            <div className="text-[10px] sm:text-xs text-[#6B5335]">
                              {selectedBook.author}
                            </div>
                            <div className="w-10 h-px bg-[#8C6E45]/50" />
                            <div className="font-mono-num text-[10px] text-[#7C5E3B]">
                              {selectedBook.pages} páginas
                            </div>
                          </div>
                        ) : (
                          <SymbolicBookPageSvg
                            book={selectedBook}
                            pageNumber={leftPageNum}
                            side="left"
                          />
                        )}
                        {/* Center gutter shadow */}
                        <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-[#3D2B18]/25 to-transparent" />
                      </div>

                      {/* RIGHT OPEN 2D PAGE (Current page to read) */}
                      <div className="relative aspect-[4/5] bg-gradient-to-l from-[#EFE1C6] via-[#F9F0DF] to-[#E9D7B7] rounded-r-md overflow-hidden">
                        {finished ? (
                          <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center gap-2">
                            <CheckCircle2 className="w-10 h-10 text-emerald-700" />
                            <div className="font-display text-sm sm:text-base font-bold text-[#3B2B1C]">
                              Fim da Obra
                            </div>
                            <div className="text-[11px] text-[#6B5335]">
                              Todas as {selectedBook.pages} páginas foram lidas.
                            </div>
                          </div>
                        ) : (
                          <SymbolicBookPageSvg
                            book={selectedBook}
                            pageNumber={displayedPage}
                            side="right"
                          />
                        )}

                        {/* Center gutter shadow */}
                        <div className="pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-[#3D2B18]/25 to-transparent" />

                        {/* Corner fold hover cue */}
                        {!finished && (
                          <div
                            className="pointer-events-none absolute bottom-0 right-0 w-7 h-7 transition-transform duration-150 group-hover:scale-110"
                            style={{
                              background:
                                'linear-gradient(135deg, transparent 50%, rgba(140,110,69,0.28) 50%, rgba(212,175,55,0.45) 100%)',
                            }}
                          />
                        )}
                      </div>

                      {/* ANIMATED TURNING PAGE LEAF (fires on every click!) */}
                      {flippingFromPage !== null && (
                        <div
                          key={flipKey}
                          data-testid="book-turning-leaf"
                          className="book-turning-leaf pointer-events-none absolute top-1 bottom-1 left-1/2 right-1 rounded-r-md bg-gradient-to-r from-[#E6D4B4] via-[#FAF1E0] to-[#EAD8B8] border border-[#9C7F52]/40 overflow-hidden z-20"
                        >
                          <SymbolicBookPageSvg
                            book={selectedBook}
                            pageNumber={flippingFromPage}
                            side="right"
                          />
                        </div>
                      )}

                      {/* Center Spine Crease & Red Silk Bookmark */}
                      <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-1 bg-gradient-to-r from-black/25 via-black/10 to-black/25 z-10" />
                      <div
                        className="pointer-events-none absolute -bottom-3.5 left-1/2 -translate-x-1/2 w-3.5 h-7 z-10 shadow"
                        style={{
                          backgroundColor: '#991B1B',
                          clipPath: 'polygon(0 0, 100% 0, 100% 100%, 50% 72%, 0 100%)',
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Clear Tap/Click Prompt Below the Open Book */}
                {!finished && (
                  <div className="mt-4 flex items-center justify-center">
                    <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#1C1A17] border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-semibold shadow">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      Clique na tela do livro para virar a página ({pagesRead}/{selectedBook.pages})
                    </span>
                  </div>
                )}
              </button>

              {/* Bottom Action Row */}
              {!finished ? (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    onClick={onClose}
                    className="py-2.5 rounded-lg border border-white/12 bg-[#1A1A22] hover:bg-[#23232D] text-xs font-semibold text-[#C5C0B8] cursor-pointer"
                  >
                    Fechar Livro
                  </button>
                  <button
                    type="button"
                    data-testid="book-next-page-btn"
                    onClick={handleTurnOnePage}
                    className="sm:col-span-2 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] text-sm font-bold cursor-pointer inline-flex items-center justify-center gap-2"
                  >
                    <BookOpen className="w-4 h-4 shrink-0" />
                    <span>
                      Virar Página ({displayedPage}/{selectedBook.pages})
                    </span>
                  </button>
                </div>
              ) : (
                <div className="rounded-xl border border-emerald-500/45 bg-[#101F17] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="text-sm font-bold text-[#F4F1EA]">Leitura Concluída!</div>
                      <div className="text-xs text-emerald-300">
                        Você leu todas as {selectedBook.pages} páginas de {selectedBook.title}.
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="book-finish-btn"
                    onClick={() => onComplete(selectedBook)}
                    className="px-5 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Concluir Leitura
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
