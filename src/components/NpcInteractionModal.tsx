import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronDown,
  ChevronUp,
  Coins,
  Flame,
  Gift,
  HandCoins,
  Heart,
  Lock,
  MessageCircle,
  MessageSquareQuote,
  Shield,
  Skull,
  Sparkles,
  Swords,
  UserMinus,
  X,
} from 'lucide-react';
import { GIFT_CATALOG, MAX_RELATIONSHIP_MONEY } from '../game/constants';
import { formatCurrency, getRelationshipWealth } from '../game/engine';
import {
  AssaultMethodId,
  BodyPartId,
  GameState,
  KillMethodId,
  NpcInteractionAction,
  NpcInteractionFeedback,
  RelationshipPerson,
} from '../game/types';
import { formatLifeStatus, formatRelativeName, formatRoleForGender } from '../game/grammar';
import { conversationContextForPerson, ConversationOutcome } from '../game/conversation';
import { AssaultMethodModal } from './AssaultMethodModal';
import { ConversationModal } from './ConversationModal';
import { AvatarPortrait } from './AvatarPortrait';
import { KillMethodModal } from './KillMethodModal';

interface NpcInteractionModalProps {
  person: RelationshipPerson;
  state: GameState;
  feedback: NpcInteractionFeedback | null;
  onInteract: (
    action: NpcInteractionAction,
    opts?: {
      giftId?: string;
      killMethod?: KillMethodId;
      assaultMethod?: AssaultMethodId;
      bodyPart?: BodyPartId;
      amount?: number;
      conversation?: ConversationOutcome;
    }
  ) => void;
  onProposeMarriage?: () => void;
  onBreakUp?: () => void;
  onClose: () => void;
}

const MONEY_PRESETS = [100, 500, 1000, 2500, 5000, 10000];

export const NpcInteractionModal: React.FC<NpcInteractionModalProps> = ({
  person,
  state,
  feedback,
  onInteract,
  onProposeMarriage,
  onBreakUp,
  onClose,
}) => {
  const [confirmKill, setConfirmKill] = useState(false);
  const [confirmAssault, setConfirmAssault] = useState(false);
  const [showGiftCatalog, setShowGiftCatalog] = useState(false);
  const [moneyMode, setMoneyMode] = useState<'ask_money' | 'give_money' | null>(null);
  const [selectedAmount, setSelectedAmount] = useState<number>(500);
  const [showConversation, setShowConversation] = useState<'talk' | 'compliment' | null>(null);

  const { character, police, finances } = state;

  // Jogador morto (ex.: executado por afrontar a cúpula): nenhum diálogo de
  // conversa aparece por cima; a tela de morte assume direto, com o motivo.
  if (!character.alive) return null;
  const interactionsLockedByAge = character.age <= 3;
  const isActionUsed = (act: NpcInteractionAction | 'propose_marriage') =>
    person.lastActionSteps?.[act] === state.fortnightsElapsed;
  const totalAvailableFunds = finances.cash + finances.bankBalance;

  const talkUsed = isActionUsed('talk');
  const complimentUsed = isActionUsed('compliment');
  const giftUsed = isActionUsed('gift');
  const askMoneyUsed = isActionUsed('ask_money');
  const giveMoneyUsed = isActionUsed('give_money');
  const intimateUsed = isActionUsed('intimate');
  const intimidateUsed = isActionUsed('intimidate');
  const fightUsed = isActionUsed('fight');
  const killUsed = isActionUsed('kill');
  const proposeUsed = isActionUsed('propose_marriage');

  const canAskMoney = person.age >= 12 && !askMoneyUsed;
  const canGiveMoney = !police.imprisoned && !giveMoneyUsed;
  const isRomanticPartner = person.role === 'Namorada' || person.role === 'Esposa';
  const canIntimate =
    isRomanticPartner && character.age >= 18 && person.age >= 18 && !police.imprisoned;
  const canFight = character.age >= 10;
  const canIntimidate = character.age >= 18;
  const canKill = character.age >= 12;
  const hasConflictActions = canFight || canIntimidate || canKill;
  const canPropose =
    person.alive && person.role === 'Namorada' && character.age >= 18 && !police.imprisoned;
  const canBreakUp =
    person.alive &&
    (person.role === 'Namorada' || person.role === 'Amigo(a)' || person.role === 'Rival');

  const availableGifts = GIFT_CATALOG.filter(
    (item) => !item.minAge || character.age >= item.minAge
  );

  // Fim de conversa (Conversar/Elogiar) não fica na ficha: vira a
  // notificação temporária padrão com a última frase e relação/confiança.
  const activeFeedback =
    feedback &&
    feedback.personId === person.id &&
    feedback.action !== 'talk' &&
    feedback.action !== 'compliment'
      ? feedback
      : null;
  const roleLabel = formatRoleForGender(person.role, person.gender);
  const killLabel = person.gender === 'F' ? 'Apagá-la' : 'Apagá-lo';
  const assaultLabel = person.gender === 'F' ? 'Agredi-la' : 'Agredi-lo';
  const isCloseFamily =
    person.role === 'Pai' ||
    person.role === 'Mãe' ||
    person.role === 'Irmão' ||
    person.role === 'Avô' ||
    person.role === 'Avó' ||
    person.role === 'Filho(a)' ||
    person.role === 'Namorada' ||
    person.role === 'Esposa';

  const closeSubPanels = () => {
    setConfirmKill(false);
    setConfirmAssault(false);
    setShowGiftCatalog(false);
    setMoneyMode(null);
  };

  const maxGiveNow = Math.min(MAX_RELATIONSHIP_MONEY, Math.max(0, Math.floor(totalAvailableFunds)));
  const clampMoneyInput = (val: number) => {
    if (!Number.isFinite(val)) return 10;
    return Math.min(MAX_RELATIONSHIP_MONEY, Math.max(10, Math.round(val)));
  };

  const confirmAmountDisabled =
    moneyMode === 'give_money'
      ? selectedAmount <= 0 || selectedAmount > totalAvailableFunds || selectedAmount > MAX_RELATIONSHIP_MONEY
      : selectedAmount <= 0 || selectedAmount > MAX_RELATIONSHIP_MONEY;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="npc-interaction-title"
      data-testid="npc-interaction-modal"
      className="fixed inset-0 z-[80] bg-black/80 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-hidden"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-xl border border-[#D4AF37]/40 bg-[#121216] p-3.5 sm:p-5 shadow-2xl max-h-[calc(100dvh-20px)] sm:max-h-[90dvh] flex flex-col overflow-hidden min-w-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header: imagem, nome e vínculo */}
        <div className="shrink-0 pb-3 border-b border-white/10 flex items-center justify-between gap-2.5">
          <div className="flex items-center gap-3.5 min-w-0">
            <AvatarPortrait
              avatar={person.avatar}
              age={person.age}
              gender={person.gender}
              alive={person.alive}
              size={64}
              className="shrink-0 ring-1 ring-[#D4AF37]/40"
            />
            <div className="min-w-0">
              <div className="text-[11px] font-semibold text-[#D4AF37] uppercase tracking-wide">
                {roleLabel}
              </div>
              <h2
                id="npc-interaction-title"
                className="font-display text-[clamp(0.95rem,4.6vw,1.25rem)] font-bold text-[#F4F1EA] leading-tight whitespace-nowrap"
              >
                {person.name.replace(/\s*\([^)]*\)\s*$/, '')}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela de interação"
            className="p-2 rounded-lg text-[#A6A199] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 min-w-0 overflow-y-auto overflow-x-hidden pr-0.5 pt-3 space-y-3.5 overscroll-contain">
          {/* Atributos de Vínculo */}
          <div className="space-y-2 text-xs">
            <div className="rounded-lg border border-white/8 bg-[#17171D] p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#9C978E] inline-flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5 text-[#B91C1C]" />
                  Relação
                </span>
                <span className="font-mono-num font-bold text-[#F4F1EA]">{person.relation}/100</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                <div
                  className="h-full bg-[#991B1B] rounded-full transition-all"
                  style={{ width: `${person.relation}%` }}
                />
              </div>
            </div>
            <div className="rounded-lg border border-white/8 bg-[#17171D] p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#9C978E] inline-flex items-center gap-1">
                  <Shield className="w-3.5 h-3.5 text-[#D4AF37]" />
                  Confiança
                </span>
                <span className="font-mono-num font-bold text-[#D4AF37]">{person.trust}/100</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                <div
                  className="h-full bg-[#D4AF37] rounded-full transition-all"
                  style={{ width: `${person.trust}%` }}
                />
              </div>
            </div>
            <div className="rounded-lg border border-white/8 bg-[#17171D] p-3 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[#9C978E] inline-flex items-center gap-1">
                  <Coins className="w-3.5 h-3.5 text-emerald-400" />
                  Riqueza
                </span>
                <span className="font-mono-num font-bold text-emerald-400">{getRelationshipWealth(person)}/100</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/8 overflow-hidden">
                <div
                  className="h-full bg-emerald-500 rounded-full transition-all"
                  style={{ width: `${getRelationshipWealth(person)}%` }}
                />
              </div>
            </div>
          </div>

          {/* Resultado da interação */}
          {activeFeedback && (
            <div
              data-testid="npc-dialogue-panel"
              className={`rounded-xl border p-3.5 space-y-2 ${
                activeFeedback.tone === 'positive'
                  ? 'border-[#D4AF37]/45 bg-[#191610]'
                  : activeFeedback.tone === 'neutral'
                  ? 'border-white/20 bg-[#17171F]'
                  : 'border-[#991B1B]/60 bg-[#1F1215]'
              }`}
            >
              <div className="flex items-start gap-2.5">
                <MessageSquareQuote className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <p className="text-xs sm:text-sm text-[#F4F1EA] italic leading-relaxed">
                  {activeFeedback.dialogue}
                </p>
              </div>
              <div className="pt-2 border-t border-white/8 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-[#C5C0B8] leading-snug">{activeFeedback.outcomeText}</span>
                <div className="font-mono-num flex items-center gap-2 shrink-0">
                  {activeFeedback.relationDelta !== 0 && (
                    <span
                      className={
                        activeFeedback.relationDelta > 0
                          ? 'text-emerald-400 font-semibold'
                          : 'text-red-400 font-semibold'
                      }
                    >
                      Relação {activeFeedback.relationDelta > 0 ? '+' : ''}
                      {activeFeedback.relationDelta}
                    </span>
                  )}
                  {activeFeedback.trustDelta !== 0 && (
                    <span
                      className={
                        activeFeedback.trustDelta > 0
                          ? 'text-emerald-400 font-semibold'
                          : 'text-red-400 font-semibold'
                      }
                    >
                      Confiança {activeFeedback.trustDelta > 0 ? '+' : ''}
                      {activeFeedback.trustDelta}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Opções de interação */}
          {interactionsLockedByAge ? (
            <div className="rounded-lg border border-amber-700/40 bg-[#1B1710] p-4 text-center space-y-1.5">
              <div className="text-sm font-bold text-amber-200 inline-flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#D4AF37]" />
                <span>Interações indisponíveis nesta fase da vida</span>
              </div>
            </div>
          ) : !person.alive ? (
            <div className="rounded-lg border border-red-800/50 bg-[#201114] p-4 text-center space-y-1.5">
              <div className="text-sm font-bold text-red-300">
                Personagem {formatLifeStatus(false, person.gender)}
              </div>
              <p className="text-xs text-[#C5C0B8]">
                Não é mais possível interagir com {formatRelativeName(person)}.
              </p>
            </div>
          ) : (
            <div className="space-y-3.5">
              {/* Interações Sociais */}
              <div className="space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#9C978E]">
                  Interações Sociais
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    data-testid="npc-action-talk"
                    disabled={talkUsed}
                    onClick={() => {
                      closeSubPanels();
                      setShowConversation('talk');
                    }}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-lg border border-white/12 bg-[#18181F] hover:border-[#D4AF37]/50 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-[#F4F1EA] cursor-pointer text-center"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span>Conversar</span>
                  </button>

                  <button
                    type="button"
                    data-testid="npc-action-compliment"
                    disabled={complimentUsed}
                    onClick={() => {
                      closeSubPanels();
                      setShowConversation('compliment');
                    }}
                    className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-lg border border-white/12 bg-[#18181F] hover:border-[#D4AF37]/50 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-[#F4F1EA] cursor-pointer text-center"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span>Elogiar</span>
                  </button>

                  <button
                    type="button"
                    data-testid="npc-action-gift"
                    disabled={police.imprisoned || giftUsed}
                    onClick={() => {
                      setConfirmKill(false);
                      setMoneyMode(null);
                      setShowGiftCatalog((prev) => !prev);
                    }}
                    className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-lg border text-xs font-semibold cursor-pointer text-center disabled:opacity-45 disabled:cursor-not-allowed transition-colors ${
                      showGiftCatalog
                        ? 'border-[#D4AF37] bg-[#241E12] text-[#F5D77A]'
                        : 'border-white/12 bg-[#18181F] hover:border-[#D4AF37]/50 text-[#F4F1EA]'
                    }`}
                  >
                    <Gift className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span>Presentear</span>
                    {showGiftCatalog ? (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </button>

                  <button
                    type="button"
                    data-testid="npc-action-ask_money"
                    disabled={!canAskMoney}
                    onClick={() => {
                      setConfirmKill(false);
                      setShowGiftCatalog(false);
                      setSelectedAmount(500);
                      setMoneyMode((prev) => (prev === 'ask_money' ? null : 'ask_money'));
                    }}
                    className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-lg border text-xs font-semibold cursor-pointer text-center disabled:opacity-45 disabled:cursor-not-allowed transition-colors ${
                      moneyMode === 'ask_money'
                        ? 'border-emerald-400 bg-[#15281F] text-emerald-100'
                        : 'border-emerald-600/35 bg-[#121D18] hover:border-emerald-400/60 text-emerald-100'
                    }`}
                  >
                    <Coins className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>Pedir Dinheiro</span>
                  </button>

                  <button
                    type="button"
                    data-testid="npc-action-give_money"
                    disabled={!canGiveMoney}
                    onClick={() => {
                      setConfirmKill(false);
                      setShowGiftCatalog(false);
                      setSelectedAmount(Math.min(500, Math.max(10, maxGiveNow || 100)));
                      setMoneyMode((prev) => (prev === 'give_money' ? null : 'give_money'));
                    }}
                    className={`min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-lg border text-xs font-semibold cursor-pointer text-center disabled:opacity-45 disabled:cursor-not-allowed transition-colors ${
                      moneyMode === 'give_money'
                        ? 'border-[#D4AF37] bg-[#241E12] text-[#F5D77A]'
                        : 'border-[#D4AF37]/35 bg-[#1B1810] hover:border-[#D4AF37]/70 text-[#F4F1EA]'
                    }`}
                  >
                    <HandCoins className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span>Dar Dinheiro</span>
                  </button>

                  {canPropose && onProposeMarriage && (
                    <button
                      type="button"
                      data-testid="npc-action-propose"
                      disabled={proposeUsed}
                      onClick={() => {
                        closeSubPanels();
                        onProposeMarriage();
                      }}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1 px-1.5 py-2.5 rounded-lg border border-rose-500/45 bg-[#23121A] hover:border-rose-400 disabled:opacity-45 disabled:cursor-not-allowed text-[clamp(0.65rem,3vw,0.75rem)] font-semibold text-rose-100 cursor-pointer text-center whitespace-nowrap"
                    >
                      <Heart className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span className="whitespace-nowrap">Pedir em Casamento</span>
                    </button>
                  )}

                  {canIntimate && (
                    <button
                      type="button"
                      data-testid="npc-action-intimate"
                      disabled={intimateUsed}
                      onClick={() => {
                        closeSubPanels();
                        onInteract('intimate');
                      }}
                      className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-lg border border-rose-500/45 bg-[#23121A] hover:border-rose-400 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-rose-100 cursor-pointer text-center"
                    >
                      <Heart className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                      <span>Transar</span>
                    </button>
                  )}
                </div>

                {/* Seletor de Valor para Pedir ou Dar Dinheiro (máximo $10.000) */}
                {moneyMode && !(moneyMode === 'ask_money' ? askMoneyUsed : giveMoneyUsed) && (
                  <div
                    data-testid="money-amount-panel"
                    className="rounded-xl border border-[#D4AF37]/40 bg-[#15141A] p-3.5 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#F4F1EA]">
                        {moneyMode === 'ask_money'
                          ? `Quanto deseja pedir para ${formatRelativeName(person)}?`
                          : `Quanto deseja dar para ${formatRelativeName(person)}?`}
                      </span>
                      <span className="font-mono-num text-[11px] text-[#D4AF37]">
                        Limite: {formatCurrency(MAX_RELATIONSHIP_MONEY)}
                      </span>
                    </div>

                    {moneyMode === 'give_money' && (
                      <div className="text-[11px] text-[#C5C0B8] font-mono-num">
                        Disponível (mãos e banco): {formatCurrency(totalAvailableFunds)}
                      </div>
                    )}

                    <div className="flex items-center gap-2.5">
                      <input
                        type="range"
                        min={10}
                        max={MAX_RELATIONSHIP_MONEY}
                        step={10}
                        value={selectedAmount}
                        aria-label="Selecionar valor em dinheiro"
                        onChange={(e) => setSelectedAmount(clampMoneyInput(Number(e.target.value)))}
                        className="flex-1 accent-[#D4AF37] cursor-pointer"
                      />
                      <input
                        type="number"
                        min={1}
                        max={MAX_RELATIONSHIP_MONEY}
                        value={selectedAmount}
                        aria-label="Valor em dinheiro"
                        onChange={(e) => setSelectedAmount(clampMoneyInput(Number(e.target.value)))}
                        className="w-24 rounded-lg border border-white/15 bg-[#0F0F13] px-2.5 py-1.5 text-right font-mono-num text-xs font-bold text-[#F4F1EA]"
                      />
                    </div>

                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                      {MONEY_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setSelectedAmount(preset)}
                          className={`px-2 py-1.5 rounded-lg border text-[11px] font-mono-num font-semibold cursor-pointer transition-colors ${
                            selectedAmount === preset
                              ? 'border-[#D4AF37] bg-[#241E12] text-[#F5D77A]'
                              : 'border-white/10 bg-[#1B1A22] text-[#C5C0B8] hover:border-[#D4AF37]/40'
                          }`}
                        >
                          {formatCurrency(preset)}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        data-testid="confirm-money-action"
                        disabled={confirmAmountDisabled}
                        onClick={() => {
                          const mode = moneyMode;
                          const amount = Math.min(MAX_RELATIONSHIP_MONEY, Math.max(1, selectedAmount));
                          setMoneyMode(null);
                          onInteract(mode, { amount });
                        }}
                        className="flex-1 min-h-[38px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-bold text-[#09090B] cursor-pointer"
                      >
                        {moneyMode === 'ask_money'
                          ? `Pedir ${formatCurrency(selectedAmount)}`
                          : `Dar ${formatCurrency(selectedAmount)}`}
                      </button>
                      <button
                        type="button"
                        onClick={() => setMoneyMode(null)}
                        className="min-h-[38px] px-3 py-2 rounded-lg border border-white/12 bg-[#1B1A22] text-xs font-semibold text-[#C5C0B8] hover:text-[#F4F1EA] cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                {/* Catálogo de Objetos para Presentear */}
                {showGiftCatalog && !police.imprisoned && !giftUsed && (
                  <div
                    data-testid="gift-catalog-panel"
                    className="rounded-xl border border-[#D4AF37]/35 bg-[#15141A] p-3 space-y-2.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#F4F1EA] inline-flex items-center gap-1.5">
                        <Gift className="w-3.5 h-3.5 text-[#D4AF37]" />
                        Escolha o presente para {formatRelativeName(person)}
                      </span>
                      <span className="font-mono-num text-[11px] text-[#D4AF37]">
                        Em mãos: {formatCurrency(finances.cash)}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
                      {availableGifts.map((item) => {
                        const canAfford = finances.cash >= item.price;
                        const tierLabel =
                          item.category === 'luxo'
                            ? 'Luxo'
                            : item.category === 'classico'
                            ? 'Clássico'
                            : 'Simples';
                        return (
                          <button
                            key={item.id}
                            type="button"
                            data-testid={`gift-item-${item.id}`}
                            disabled={!canAfford}
                            onClick={() => {
                              setShowGiftCatalog(false);
                              onInteract('gift', { giftId: item.id });
                            }}
                            className={`text-left p-2.5 rounded-lg border transition-colors ${
                              canAfford
                                ? 'border-white/10 bg-[#1B1A22] hover:border-[#D4AF37]/60 cursor-pointer'
                                : 'border-white/5 bg-[#131318] opacity-45 cursor-not-allowed'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-xs font-semibold text-[#F4F1EA] leading-snug">
                                {item.name}
                              </span>
                              <span className="font-mono-num text-xs font-bold text-emerald-400 shrink-0">
                                {formatCurrency(item.price)}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center justify-between gap-1.5 mt-0.5 text-[11px]">
                              <span className="text-[#9C978E] leading-snug">{item.description}</span>
                              <span className="font-mono-num text-emerald-400 shrink-0">
                                +{item.relationBonus} Relação · +{item.trustBonus} Confiança · {tierLabel}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* Conflito e Risco */}
              {hasConflictActions && (
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-red-400/90">
                    Conflito e Risco
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {canIntimidate && (
                      <button
                        type="button"
                        data-testid="npc-action-intimidate"
                        disabled={police.imprisoned || intimidateUsed}
                        onClick={() => {
                          closeSubPanels();
                          onInteract('intimidate');
                        }}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-lg border border-amber-700/45 bg-[#1E1610] hover:border-amber-500 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-amber-100 cursor-pointer text-center"
                      >
                        <Flame className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                        <span>Intimidar</span>
                      </button>
                    )}

                    {canFight && (
                      <button
                        type="button"
                        data-testid="npc-action-fight"
                        disabled={police.imprisoned || fightUsed}
                        onClick={() => {
                          setShowGiftCatalog(false);
                          setMoneyMode(null);
                          setConfirmKill(false);
                          setConfirmAssault(true);
                        }}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-lg border border-red-800/55 bg-[#221215] hover:border-red-500 disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-red-100 cursor-pointer text-center"
                      >
                        <Swords className="w-3.5 h-3.5 text-red-400 shrink-0" />
                        <span>{assaultLabel}</span>
                      </button>
                    )}

                    {canKill && (
                      <button
                        type="button"
                        data-testid="npc-action-kill"
                        disabled={police.imprisoned || killUsed}
                        title={`Tentar ${killLabel.toLowerCase()}`}
                        onClick={() => {
                          setShowGiftCatalog(false);
                          setMoneyMode(null);
                          setConfirmKill(true);
                        }}
                        className="min-h-[42px] inline-flex items-center justify-center gap-1.5 px-2.5 py-2.5 rounded-lg bg-[#7F1D1D] hover:bg-[#991B1B] disabled:opacity-45 disabled:cursor-not-allowed text-xs font-semibold text-[#F4F1EA] cursor-pointer text-center"
                      >
                        <Skull className="w-3.5 h-3.5 shrink-0" />
                        <span>{killLabel}</span>
                      </button>
                    )}
                  </div>

                  {confirmAssault && canFight && !police.imprisoned && !fightUsed && (
                    <AssaultMethodModal
                      targetName={formatRelativeName(person)}
                      targetSubtitle={roleLabel}
                      targetGender={person.gender}
                      isCloseFamily={isCloseFamily}
                      onClose={() => setConfirmAssault(false)}
                      onConfirm={(assaultMethod) => {
                        setConfirmAssault(false);
                        onInteract('fight', { assaultMethod });
                      }}
                    />
                  )}

                  {confirmKill && canKill && !police.imprisoned && !killUsed && (
                    <KillMethodModal
                      targetName={formatRelativeName(person)}
                      targetSubtitle={roleLabel}
                      isFamilyMember={person.role === 'Membro da Organização' || Boolean(person.orgId)}
                      availableFunds={totalAvailableFunds}
                      onClose={() => setConfirmKill(false)}
                      onConfirm={(killMethod) => {
                        setConfirmKill(false);
                        onInteract('kill', { killMethod });
                      }}
                    />
                  )}
                </div>
              )}

              {/* Romper Vínculo (mantém largura total, afastado das outras categorias) */}
              {canBreakUp && onBreakUp && (
                <div className="mt-4 pt-4 border-t border-white/10">
                  <button
                    type="button"
                    data-testid="npc-action-breakup"
                    onClick={() => {
                      closeSubPanels();
                      onBreakUp();
                      onClose();
                    }}
                    className="w-full min-h-[42px] inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-red-900/50 bg-red-950/25 hover:bg-red-900/40 text-xs font-semibold text-red-200 cursor-pointer"
                  >
                    <UserMinus className="w-3.5 h-3.5 shrink-0" />
                    <span>Romper Vínculo</span>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <>
      {typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent}
      {showConversation && (
        <ConversationModal
          person={{
            name: person.name,
            age: person.age,
            gender: person.gender,
            role: person.role,
            mafiaRank: person.mafiaRank,
            orgId: person.orgId,
            avatar: person.avatar,
            subtitle: roleLabel,
          }}
          context={showConversation === 'compliment' ? 'compliment' : conversationContextForPerson(person)}
          onClose={() => setShowConversation(null)}
          onFinish={(outcome) => {
            const mode = showConversation === 'compliment' ? 'compliment' : 'talk';
            setShowConversation(null);
            onInteract(mode, { conversation: outcome });
          }}
        />
      )}
    </>
  );
};
