import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { Check, Delete, RotateCcw, X } from 'lucide-react';
import { formatCurrencyDigits } from '../game/interactions';

type KeyboardMode = 'text' | 'number' | 'currency';

interface ActiveField {
  id: string;
  label: string;
  mode: KeyboardMode;
  value: string;
  maxLength: number;
  onChange: (nextVal: string) => void;
}

interface VirtualKeyboardContextValue {
  openKeyboard: (field: ActiveField) => void;
  closeKeyboard: () => void;
  activeId: string | null;
}

const VirtualKeyboardContext = createContext<VirtualKeyboardContextValue>({
  openKeyboard: () => {},
  closeKeyboard: () => {},
  activeId: null,
});

export const useVirtualKeyboard = () => useContext(VirtualKeyboardContext);

const TEXT_ROWS_LOWER = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p'],
  ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', 'ç'],
  ['z', 'x', 'c', 'v', 'b', 'n', 'm', 'á', 'é', 'ã'],
];

const TEXT_ROWS_UPPER = [
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'],
  ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', 'Ç'],
  ['Z', 'X', 'C', 'V', 'B', 'N', 'M', 'Á', 'É', 'Ã'],
];

const NUM_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
  ['00', '0', '000'],
];

export const VirtualKeyboardProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [active, setActive] = useState<ActiveField | null>(null);
  const [shift, setShift] = useState(true);
  const activeRef = useRef<ActiveField | null>(null);
  activeRef.current = active;

  const openKeyboard = useCallback((field: ActiveField) => {
    setActive(field);
    setShift(field.value.length === 0);
  }, []);

  const closeKeyboard = useCallback(() => {
    setActive(null);
  }, []);

  const applyKey = useCallback((char: string) => {
    const cur = activeRef.current;
    if (!cur) return;
    if ((cur.mode === 'number' || cur.mode === 'currency') && !/^\d+$/.test(char)) return;
    let next = (cur.value + char).slice(0, cur.maxLength);
    if (cur.mode === 'currency') {
      next = next.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
    }
    cur.onChange(next);
    setActive((prev) => (prev ? { ...prev, value: next } : null));
    if (shift && cur.mode === 'text' && cur.value.length === 0) {
      setShift(false);
    }
  }, [shift]);

  const applyBackspace = useCallback(() => {
    const cur = activeRef.current;
    if (!cur) return;
    const next = cur.value.slice(0, -1);
    cur.onChange(next);
    setActive((prev) => (prev ? { ...prev, value: next } : null));
  }, []);

  const applyClear = useCallback(() => {
    const cur = activeRef.current;
    if (!cur) return;
    cur.onChange('');
    setActive((prev) => (prev ? { ...prev, value: '' } : null));
  }, []);

  // Support desktop physical keyboard while our custom virtual keyboard is open
  useEffect(() => {
    if (!active) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        closeKeyboard();
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        applyBackspace();
        return;
      }
      if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if ((activeRef.current?.mode === 'number' || activeRef.current?.mode === 'currency') && !/^\d$/.test(e.key)) return;
        e.preventDefault();
        applyKey(e.key);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [active, applyBackspace, applyKey, closeKeyboard]);

  const previewText = active
    ? active.mode === 'currency'
      ? `$ ${formatCurrencyDigits(active.value)}`
      : active.value
    : '';

  return (
    <VirtualKeyboardContext.Provider
      value={{ openKeyboard, closeKeyboard, activeId: active?.id ?? null }}
    >
      {children}

      {active && (
        <div
          role="dialog"
          aria-label="Teclado virtual do jogo"
          data-virtual-keyboard="true"
          className="fixed inset-x-0 bottom-0 z-[110] border-t-2 border-[#D4AF37]/50 bg-[#0D0D12]/98 px-2 sm:px-4 pt-2.5 pb-3 shadow-2xl"
        >
          <div className="max-w-xl mx-auto space-y-2">
            {/* Header & Live Preview */}
            <div className="flex items-center justify-between gap-2 px-1">
              <div className="min-w-0 flex-1">
                <div className="text-[10px] uppercase tracking-wider text-[#D4AF37] font-semibold">
                  Teclado Mafia Life · {active.label}
                </div>
                <div className="mt-0.5 rounded bg-[#181820] border border-white/10 px-2.5 py-1 text-sm text-[#F4F1EA] font-mono-num min-h-[28px] break-all">
                  {previewText || <span className="text-[#6E6A63]">Vazio...</span>}
                </div>
              </div>
              <button
                type="button"
                onClick={closeKeyboard}
                aria-label="Fechar teclado do jogo"
                className="p-2 rounded-lg bg-[#1A1A22] hover:bg-[#262630] text-[#C5C0B8] cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Keypad Layout */}
            {active.mode === 'number' || active.mode === 'currency' ? (
              <div className="grid grid-cols-3 gap-1.5">
                {NUM_ROWS.flat().map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => applyKey(k)}
                    className="h-10 rounded-lg bg-[#1A1A22] hover:bg-[#262632] active:bg-[#991B1B] border border-white/10 font-mono-num text-sm font-bold text-[#F4F1EA] cursor-pointer"
                  >
                    {k}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={applyClear}
                  className="h-10 rounded-lg bg-[#1F171A] hover:bg-[#2E1E22] border border-white/10 text-xs font-semibold text-red-200 inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Limpar
                </button>
                <button
                  type="button"
                  onClick={applyBackspace}
                  className="h-10 rounded-lg bg-[#1A1A22] hover:bg-[#262632] border border-white/10 text-xs font-semibold text-[#E4E0D8] inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Delete className="w-4 h-4" />
                  Apagar
                </button>
                <button
                  type="button"
                  onClick={closeKeyboard}
                  className="h-10 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-xs font-bold text-[#09090B] inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Confirmar
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                {(shift ? TEXT_ROWS_UPPER : TEXT_ROWS_LOWER).map((row, idx) => (
                  <div key={idx} className="grid grid-cols-10 gap-1">
                    {row.map((k) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => applyKey(k)}
                        className="h-9 rounded-md bg-[#1A1A22] hover:bg-[#262632] active:bg-[#991B1B] border border-white/10 text-xs sm:text-sm font-semibold text-[#F4F1EA] cursor-pointer"
                      >
                        {k}
                      </button>
                    ))}
                  </div>
                ))}

                <div className="grid grid-cols-12 gap-1 pt-0.5">
                  <button
                    type="button"
                    onClick={() => setShift((s) => !s)}
                    className={`col-span-2 h-9 rounded-md border text-xs font-semibold cursor-pointer ${
                      shift
                        ? 'bg-[#D4AF37] text-[#09090B] border-[#D4AF37]'
                        : 'bg-[#1A1A22] text-[#E4E0D8] border-white/10'
                    }`}
                  >
                    Aa
                  </button>
                  <button
                    type="button"
                    onClick={applyClear}
                    className="col-span-2 h-9 rounded-md bg-[#1F171A] hover:bg-[#2E1E22] border border-white/10 text-xs text-red-200 cursor-pointer"
                  >
                    Limpar
                  </button>
                  <button
                    type="button"
                    onClick={() => applyKey(' ')}
                    className="col-span-4 h-9 rounded-md bg-[#1A1A22] hover:bg-[#262632] border border-white/10 text-xs text-[#C5C0B8] cursor-pointer"
                  >
                    Espaço
                  </button>
                  <button
                    type="button"
                    onClick={applyBackspace}
                    aria-label="Apagar caractere"
                    className="col-span-2 h-9 rounded-md bg-[#1A1A22] hover:bg-[#262632] border border-white/10 text-xs text-[#E4E0D8] inline-flex items-center justify-center cursor-pointer"
                  >
                    <Delete className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={closeKeyboard}
                    className="col-span-2 h-9 rounded-md bg-[#991B1B] hover:bg-[#B91C1C] text-xs font-bold text-[#F4F1EA] inline-flex items-center justify-center cursor-pointer"
                  >
                    OK
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </VirtualKeyboardContext.Provider>
  );
};

interface GameInputProps {
  id?: string;
  label: string;
  mode?: KeyboardMode;
  value: string;
  onValueChange: (val: string) => void;
  placeholder?: string;
  maxLength?: number;
  className?: string;
  ariaLabel?: string;
  disabled?: boolean;
}

export const GameInput: React.FC<GameInputProps> = ({
  id,
  label,
  mode = 'text',
  value,
  onValueChange,
  placeholder,
  maxLength = 32,
  className = '',
  ariaLabel,
  disabled = false,
}) => {
  const { openKeyboard, activeId } = useVirtualKeyboard();
  const fieldId = id || `gi_${label.replace(/\s+/g, '_').toLowerCase()}`;
  const isOpen = activeId === fieldId;

  const triggerOpen = () => {
    if (disabled) return;
    openKeyboard({
      id: fieldId,
      label,
      mode,
      value,
      maxLength,
      onChange: onValueChange,
    });
  };

  const displayValue = mode === 'currency' ? formatCurrencyDigits(value) : value;

  return (
    <input
      id={id}
      type="text"
      readOnly
      inputMode="none"
      disabled={disabled}
      value={displayValue}
      placeholder={placeholder}
      aria-label={ariaLabel || label}
      onClick={triggerOpen}
      onFocus={triggerOpen}
      className={`cursor-pointer select-none ${
        isOpen ? 'ring-2 ring-[#D4AF37] border-[#D4AF37]' : ''
      } ${className}`}
    />
  );
};
