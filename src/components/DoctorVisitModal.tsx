import React from 'react';
import { createPortal } from 'react-dom';
import {
  Biohazard,
  CheckCircle2,
  Heart,
  Lock,
  ShieldCheck,
  Stethoscope,
  X,
} from 'lucide-react';
import {
  MEDICAL_SPECIALISTS,
  getHealthPlan,
  getMedicalSpecialist,
} from '../game/constants';
import {
  MAX_ACTIVITY_USES_PER_MONTH,
  ensureHealthState,
  ensureLifestylePlans,
  formatCurrency,
  getActivityMonthlyCount,
  getDoctorConsultationCost,
  isMedicalSpecialtyUnlocked,
} from '../game/engine';
import { playUiClick } from '../game/sound';
import { GameState, MedicalSpecialtyId } from '../game/types';

interface DoctorVisitModalProps {
  state: GameState;
  onSelectDoctor: (specialtyId: MedicalSpecialtyId) => void;
  onClose: () => void;
}

const SEVERITY_STYLE = {
  leve: {
    label: 'Doença Leve',
    badgeClass: 'border-lime-500/45 bg-lime-950/50 text-lime-300',
  },
  mediana: {
    label: 'Doença Mediana',
    badgeClass: 'border-amber-500/50 bg-amber-950/55 text-amber-300',
  },
  grave: {
    label: 'Doença Grave',
    badgeClass: 'border-red-500/60 bg-red-950/60 text-red-300',
  },
} as const;

export const DoctorVisitModal: React.FC<DoctorVisitModalProps> = ({
  state,
  onSelectDoctor,
  onClose,
}) => {
  const plans = ensureLifestylePlans(state);
  const healthPlan = getHealthPlan(plans.healthPlanId);
  const health = ensureHealthState(state);
  const illness = health.activeIllness;
  const usedCount = getActivityMonthlyCount(state, 'medical_checkup');
  const limitReached = usedCount >= MAX_ACTIVITY_USES_PER_MONTH;
  const hasPlan = healthPlan.unlocksSpecialists;
  const idealSpecialist = illness ? getMedicalSpecialist(illness.specialty) : null;

  const modalContent = (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="doctor-modal-title"
      data-testid="doctor-visit-modal"
      onClick={onClose}
      className="animate-backdrop-in fixed inset-0 z-[80] bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="animate-modal-pop w-full max-w-[min(96vw,540px)] max-h-[88dvh] rounded-2xl border border-[#D4AF37]/40 noir-surface shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="shrink-0 flex items-start justify-between gap-2 border-b border-white/10 px-4 py-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#D4AF37]">
              <Stethoscope className="w-3.5 h-3.5 shrink-0" />
              <span>Atendimento Médico · {usedCount}/{MAX_ACTIVITY_USES_PER_MONTH} na rodada</span>
            </div>
            <h3
              id="doctor-modal-title"
              className="font-display text-base sm:text-lg font-bold text-[#F4F1EA] leading-tight mt-0.5"
            >
              Ir ao Médico
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar atendimento médico"
            className="p-1.5 rounded-lg text-[#9C978E] hover:text-[#F4F1EA] hover:bg-white/5 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto px-4 py-3 space-y-3">
          {/* Current Clinical Diagnosis */}
          {illness ? (
            <div
              data-testid="doctor-active-illness-banner"
              className="rounded-xl border border-lime-500/45 bg-lime-950/25 p-3 space-y-1.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-lime-300">
                  <Biohazard className="w-4 h-4 text-lime-400 shrink-0" />
                  <span>{illness.name}</span>
                </span>
                <span
                  className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-md border ${
                    SEVERITY_STYLE[illness.severity].badgeClass
                  }`}
                >
                  {SEVERITY_STYLE[illness.severity].label}
                </span>
              </div>
              <p className="text-[11px] text-[#D8D3CA] leading-snug">{illness.description}</p>
              {idealSpecialist && (
                <div className="text-[11px] text-[#F3D878] font-medium">
                  Especialista indicado: <strong>{idealSpecialist.name}</strong>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-[#16161D] p-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <Heart className="w-4 h-4 text-rose-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#F4F1EA]">Sem doenças ativas</div>
                  <div className="text-[11px] text-[#9C978E]">
                    Saúde atual: {state.character.attributes.saude}/100 · Consulta preventiva disponível
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Active Health Plan Info */}
          <div className="rounded-xl border border-white/10 bg-[#14141A] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="inline-flex items-center gap-1.5 text-[#C5C0B8]">
              <ShieldCheck
                className={`w-3.5 h-3.5 shrink-0 ${hasPlan ? 'text-emerald-400' : 'text-[#8E8A82]'}`}
              />
              <span>
                Plano atual: <strong className="text-[#F4F1EA]">{healthPlan.name}</strong>
              </span>
            </span>
            <span className="text-[#9C978E]">
              {hasPlan
                ? healthPlan.consultationDiscount >= 1
                  ? 'Consultas 100% cobertas'
                  : `${Math.round(healthPlan.consultationDiscount * 100)}% de desconto`
                : 'Contrate em Finanças > Estilo de Vida para liberar especialistas'}
            </span>
          </div>

          {/* Doctor Selection List */}
          <div className="space-y-2">
            {MEDICAL_SPECIALISTS.map((doc) => {
              const unlocked = isMedicalSpecialtyUnlocked(state, doc.id);
              const cost = getDoctorConsultationCost(state, doc.id);
              const isRecommended = Boolean(illness && illness.specialty === doc.id);
              const canConsult =
                unlocked && !limitReached && (Boolean(illness) || state.character.attributes.saude < 100);

              return (
                <button
                  key={doc.id}
                  type="button"
                  data-testid={`doctor-option-${doc.id}`}
                  disabled={!canConsult}
                  onClick={() => {
                    playUiClick();
                    onSelectDoctor(doc.id);
                    onClose();
                  }}
                  className={`w-full text-left rounded-xl border p-3 transition-colors ${
                    !unlocked
                      ? 'border-white/6 bg-[#131318] opacity-60 cursor-not-allowed'
                      : isRecommended
                      ? 'border-lime-400/60 bg-[#152014] hover:border-lime-300 cursor-pointer'
                      : canConsult
                      ? 'border-white/12 bg-[#181820] hover:border-[#D4AF37]/55 cursor-pointer'
                      : 'border-white/6 bg-[#141419] opacity-55 cursor-not-allowed'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {unlocked ? (
                          <Stethoscope
                            className={`w-3.5 h-3.5 shrink-0 ${
                              isRecommended ? 'text-lime-400' : 'text-[#D4AF37]'
                            }`}
                          />
                        ) : (
                          <Lock className="w-3.5 h-3.5 text-[#8E8A82] shrink-0" />
                        )}
                        <span className="text-xs sm:text-sm font-bold text-[#F4F1EA]">
                          {doc.name}
                        </span>
                        {isRecommended && unlocked && (
                          <span className="text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-lime-500/20 text-lime-300 border border-lime-400/40">
                            Indicado
                          </span>
                        )}
                        {!unlocked && (
                          <span className="text-[10px] font-semibold text-amber-300">
                            Exige Plano de Saúde
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-[#9C978E] mt-0.5">{doc.area}</div>
                      <p className="text-[11px] text-[#B8B3AB] mt-1 leading-snug">
                        {doc.description}
                      </p>
                    </div>

                    <div className="text-right shrink-0 font-mono-num">
                      {!unlocked ? (
                        <span className="text-[11px] text-[#8E8A82]">Bloqueado</span>
                      ) : cost === 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          {state.character.age < 18 ? 'Pais ($0)' : 'Coberto ($0)'}
                        </span>
                      ) : (
                        <span className="text-xs font-bold text-[#D4AF37]">
                          {formatCurrency(cost)}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return null;
  return createPortal(modalContent, document.body);
};
