import React, { useEffect, useRef, useState } from 'react';
import { Flame, Handshake, Home, Lock, Map as MapIcon, MapPin, Shield, Crosshair, Swords, TrendingUp } from 'lucide-react';
import { TERRITORY_MIN_RANK, getOrgRankLabel } from '../../game/constants';
import { canPerformTerritoryActions, formatCurrency } from '../../game/engine';
import { getStateMapShape } from '../../game/mapShapes';
import { GameState } from '../../game/types';
import { OrgFlag } from '../OrgFlag';

interface TerritoriosTabProps {
  state: GameState;
  onTerritoryAction: (
    action:
      | {
          type: 'expand' | 'contest' | 'fortify' | 'truce';
          territoryId: string;
        }
      | {
          type: 'respond_rival_conflict';
          decision: 'accept' | 'fight' | 'retreat';
        }
  ) => void;
}

interface DisputeAnimationState {
  territoryId: string;
  phase: 1 | 2 | 3;
  progress: number;
}

export const TerritoriosTab: React.FC<TerritoriosTabProps> = ({ state, onTerritoryAction }) => {
  const homeTerritoryId = state.character.homeTerritoryId || state.territories[0]?.id;
  const homeTerritory =
    state.territories.find((t) => t.id === homeTerritoryId) || state.territories[0];
  const [selectedId, setSelectedId] = useState<string>(homeTerritoryId || state.territories[0].id);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; active: boolean }>({
    rx: 0,
    ry: 0,
    active: false,
  });
  const [disputeAnim, setDisputeAnim] = useState<DisputeAnimationState | null>(null);
  const resetTimerRef = useRef<number | null>(null);
  const disputeTimersRef = useRef<number[]>([]);
  const pressStartRef = useRef<number>(0);

  const clearDisputeTimers = () => {
    for (const id of disputeTimersRef.current) {
      window.clearTimeout(id);
    }
    disputeTimersRef.current = [];
  };

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      clearDisputeTimers();
    };
  }, []);

  const selected = state.territories.find((t) => t.id === selectedId) || state.territories[0];
  const dominantOrg = state.organizations.find((o) => o.id === selected.dominantOrgId);
  const playerOrg = state.membership
    ? state.organizations.find((o) => o.id === state.membership?.orgId)
    : null;

  const shape = getStateMapShape(state.character.birthCity, state.character.country);
  const clipId = `state_clip_${shape.key}`;
  const selectedClipId = `selected_district_clip_${shape.key}_${selected.id}`;
  const selectedPoly = shape.districts.find((d) => d.id === selected.id);
  const selectedSvgPath = selectedPoly?.svgPath || selected.svgPath;

  const imprisoned = state.police.imprisoned;
  const canOperate = canPerformTerritoryActions(state);
  const actionsLocked = !canOperate;
  const controlMaxed = selected.playerControl >= 100;
  const disputeMin = selected.disputeLevel <= 0;

  const finalizeContestAction = (territoryId: string) => {
    clearDisputeTimers();
    setDisputeAnim(null);
    onTerritoryAction({ type: 'contest', territoryId });
  };

  const handleStartContest = () => {
    const availFunds = Math.max(0, state.finances.cash) + Math.max(0, state.finances.bankBalance);
    if (availFunds < 18000 || controlMaxed || actionsLocked) {
      onTerritoryAction({ type: 'contest', territoryId: selected.id });
      return;
    }

    clearDisputeTimers();
    const targetId = selected.id;
    setDisputeAnim({ territoryId: targetId, phase: 1, progress: 28 });

    const t1 = window.setTimeout(() => {
      setDisputeAnim((prev) => (prev ? { ...prev, phase: 2, progress: 68 } : null));
    }, 620);

    const t2 = window.setTimeout(() => {
      setDisputeAnim((prev) => (prev ? { ...prev, phase: 3, progress: 100 } : null));
    }, 1250);

    const t3 = window.setTimeout(() => {
      finalizeContestAction(targetId);
    }, 2150);

    disputeTimersRef.current = [t1, t2, t3];
  };

  const handleMapPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;
    const nx = Math.max(-1, Math.min(1, ((e.clientX - rect.left) / rect.width - 0.5) * 2));
    const ny = Math.max(-1, Math.min(1, ((e.clientY - rect.top) / rect.height - 0.5) * 2));
    // Guarantee noticeable 3D inclination even near map center
    const rx = Math.abs(ny) < 0.15 ? 4.5 : -ny * 10;
    const ry = nx * 12;
    pressStartRef.current = Date.now();
    setTilt({ rx, ry, active: true });
  };

  const handleMapPointerRelease = () => {
    const elapsed = Date.now() - pressStartRef.current;
    const remaining = Math.max(0, 260 - elapsed);
    if (resetTimerRef.current !== null) {
      window.clearTimeout(resetTimerRef.current);
    }
    resetTimerRef.current = window.setTimeout(() => {
      setTilt({ rx: 0, ry: 0, active: false });
      resetTimerRef.current = null;
    }, remaining);
  };

  const disputingTerritory = disputeAnim
    ? state.territories.find((t) => t.id === disputeAnim.territoryId) || selected
    : null;
  const disputingRivalOrg = disputingTerritory
    ? state.organizations.find((o) => o.id === disputingTerritory.dominantOrgId)
    : null;
  const selectedLabelX = selectedPoly?.labelX ?? selected.labelX;
  const selectedLabelY = selectedPoly?.labelY ?? selected.labelY;

  return (
    <div className="space-y-6">
      {imprisoned && (
        <div
          data-testid="territory-prison-risk-banner"
          className="flex items-start gap-3 rounded-xl border border-amber-600/50 bg-[#1F170E] p-4 text-xs sm:text-sm text-amber-100"
        >
          <Flame className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <strong>Comando da Prisão (Alto Risco):</strong> Suas ordens territoriais continuam funcionando da cela, mas se a polícia descobrir que você está comandando a máfia preso, sua pena será ampliada em meses extras.
          </div>
        </div>
      )}

      {!canOperate && (
        <div
          data-testid="territory-caporegime-lock"
          className="flex items-start gap-3 rounded-xl border border-amber-700/50 bg-[#1D160F] p-4 text-xs sm:text-sm text-amber-200"
        >
          <Lock className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
          <div>
            <strong>
              Acesso Restrito a {getOrgRankLabel(TERRITORY_MIN_RANK, state.membership?.orgId)}+:
            </strong>{' '}
            As ações em Territórios só podem ser tomadas a partir do cargo{' '}
            <strong>{getOrgRankLabel(TERRITORY_MIN_RANK, state.membership?.orgId)}</strong> na família
            {state.membership
              ? ` (cargo atual: ${getOrgRankLabel(state.membership.rank, state.membership.orgId)}).`
              : '.'}
          </div>
        </div>
      )}

      {/* Living Rival Territory Conflict Alert */}
      {state.activeRivalConflict && (() => {
        const conflict = state.activeRivalConflict;
        const rivalOrg = state.organizations.find((o) => o.id === conflict.rivalOrgId);
        const conflictTerritory = state.territories.find((t) => t.id === conflict.territoryId);
        const isTruce = conflict.kind === 'truce_offer';
        return (
          <section
            data-testid="active-rival-conflict-card"
            className="rounded-xl border border-[#D4AF37]/50 bg-[#1A1314] p-4 sm:p-5 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D4AF37]">
                <Flame className="w-4 h-4 text-red-400 shrink-0" />
                <span>
                  {isTruce ? 'Emissário Rival' : 'Conflito Territorial Ativo'} · {rivalOrg?.name || 'Família Rival'}
                </span>
              </div>
              <span className="font-mono-num text-[11px] text-amber-300">
                Expira em {conflict.monthsLeft} {conflict.monthsLeft === 1 ? 'mês' : 'meses'}
              </span>
            </div>
            <div>
              <h3 className="font-display text-base sm:text-lg font-bold text-[#F4F1EA]">
                {conflict.title}
              </h3>
              <p className="text-xs text-[#C9C4BC] mt-1 leading-relaxed">
                {conflict.description}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
              {isTruce ? (
                <>
                  <button
                    type="button"
                    data-testid="rival-conflict-accept-btn"
                    onClick={() =>
                      onTerritoryAction({ type: 'respond_rival_conflict', decision: 'accept' })
                    }
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-xs font-bold cursor-pointer"
                  >
                    <Handshake className="w-4 h-4 shrink-0" />
                    <span>Aceitar Trégua em {conflictTerritory?.name || 'Região'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="rival-conflict-fight-btn"
                    onClick={() =>
                      onTerritoryAction({ type: 'respond_rival_conflict', decision: 'fight' })
                    }
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] text-xs font-bold cursor-pointer"
                  >
                    <Swords className="w-4 h-4 shrink-0" />
                    <span>Recusar e Pressionar (+10% Ctrl)</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    data-testid="rival-conflict-fight-btn"
                    onClick={() =>
                      onTerritoryAction({ type: 'respond_rival_conflict', decision: 'fight' })
                    }
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] text-xs font-bold cursor-pointer"
                  >
                    <Swords className="w-4 h-4 shrink-0" />
                    <span>Defender {conflictTerritory?.name || 'Bairro'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="rival-conflict-retreat-btn"
                    onClick={() =>
                      onTerritoryAction({ type: 'respond_rival_conflict', decision: 'retreat' })
                    }
                    className="min-h-[44px] inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-white/15 bg-[#18181F] hover:bg-[#22222B] text-[#E4E0D8] text-xs font-semibold cursor-pointer"
                  >
                    <Shield className="w-4 h-4 text-[#D4AF37] shrink-0" />
                    <span>Recuar Estrategicamente (-8% Ctrl)</span>
                  </button>
                </>
              )}
            </div>
          </section>
        );
      })()}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive State-Shaped Strategic Map SVG with 3D Touch Tilt */}
        <section className="lg:col-span-7 rounded-xl border border-white/10 bg-[#121216] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0">
              <h2 className="font-display text-[clamp(0.95rem,3.6vw,1.15rem)] font-bold text-[#F4F1EA] flex items-center gap-2 whitespace-nowrap">
                <MapIcon className="w-5 h-5 text-[#D4AF37] shrink-0" />
                <span>Mapa · {shape.stateName}</span>
              </h2>
              <p className="text-xs text-[#9C978E]">
                Selecione uma região no mapa para expandir domínio, arrecadar tributos e conter disputas rivais.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#B5B0A8]">
              {homeTerritory && (
                <button
                  type="button"
                  data-testid="legend-home-territory-btn"
                  onClick={() => setSelectedId(homeTerritory.id)}
                  className="inline-flex items-center gap-1.5 text-[#D4AF37] hover:underline font-semibold cursor-pointer"
                >
                  <Home className="w-3.5 h-3.5 shrink-0" />
                  <span>Sua casa: {homeTerritory.name}</span>
                </button>
              )}
              {state.organizations.map((org) => (
                <span key={org.id} className="inline-flex items-center gap-1.5">
                  <OrgFlag
                    orgId={org.id}
                    countryCode={org.countryCode}
                    size="xs"
                  />
                  <span>{org.name}</span>
                </span>
              ))}
            </div>
          </div>

          <div style={{ perspective: '950px' }} className="w-full">
            <svg
              viewBox="0 0 600 400"
              data-testid="territory-map-svg"
              data-tilted={tilt.active ? 'true' : 'false'}
              onPointerDown={handleMapPointerDown}
              onPointerUp={handleMapPointerRelease}
              onPointerLeave={handleMapPointerRelease}
              onPointerCancel={handleMapPointerRelease}
              style={{
                transform: tilt.active
                  ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) scale(0.985)`
                  : 'rotateX(0deg) rotateY(0deg) scale(1)',
                transition: 'transform 320ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 320ms ease',
                transformStyle: 'preserve-3d',
                boxShadow: tilt.active
                  ? '0 22px 40px -12px rgba(0, 0, 0, 0.78), 0 0 0 1px rgba(212, 175, 55, 0.3)'
                  : '0 10px 24px -12px rgba(0, 0, 0, 0.5)',
              }}
              className="w-full h-auto rounded-lg border border-white/10 bg-[#09090D] will-change-transform select-none"
              role="img"
              aria-label={`Mapa estratégico no formato de ${shape.stateName}`}
            >
              <defs>
                <pattern id="stateGrid" width="28" height="28" patternUnits="userSpaceOnUse">
                  <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#FFFFFF" strokeOpacity="0.03" />
                </pattern>
                <clipPath id={clipId}>
                  <path d={shape.outlinePath} />
                </clipPath>
                <clipPath id={selectedClipId}>
                  <path d={selectedSvgPath} />
                </clipPath>
              </defs>

              <rect width="600" height="400" fill="url(#stateGrid)" />

              {/* Subtle Shadow Base for State Silhouette */}
              <path d={shape.outlinePath} fill="#14141A" />

              {/* 8 Clipped Regional Districts inside State Silhouette */}
              <g clipPath={`url(#${clipId})`}>
                {state.territories.map((t) => {
                  const poly = shape.districts.find((d) => d.id === t.id);
                  const svgPath = poly?.svgPath || t.svgPath;
                  const labelX = poly?.labelX ?? t.labelX;
                  const labelY = poly?.labelY ?? t.labelY;
                  const org = state.organizations.find((o) => o.id === t.dominantOrgId);
                  const isSelected = t.id === selected.id;
                  const fillColor = org?.color || '#52525B';

                  return (
                    <g
                      key={t.id}
                      onClick={() => setSelectedId(t.id)}
                      style={{ outline: 'none' }}
                      className="cursor-pointer outline-none focus:outline-none"
                      role="button"
                      tabIndex={0}
                      aria-label={`Selecionar território ${t.name}`}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedId(t.id);
                        }
                      }}
                    >
                      <path
                        d={svgPath}
                        fill={fillColor}
                        fillOpacity={isSelected ? 0.48 : 0.22}
                        stroke="#FFFFFF"
                        strokeWidth={0.9}
                        strokeOpacity={0.22}
                      />
                      {(() => {
                        const isHome = t.id === homeTerritoryId;
                        const nameY = isHome ? labelY - 1 : labelY - 3;
                        const statY = isHome ? labelY + 13 : labelY + 12;
                        return (
                          <>
                            <text
                              x={labelX}
                              y={nameY}
                              textAnchor="middle"
                              fill="#F4F1EA"
                              stroke="#09090D"
                              strokeWidth="2.8"
                              strokeLinejoin="round"
                              style={{ paintOrder: 'stroke' }}
                              fontSize="10.5"
                              fontWeight="700"
                              className="pointer-events-none select-none"
                            >
                              {t.name}
                            </text>
                            <text
                              x={labelX}
                              y={statY}
                              textAnchor="middle"
                              fill="#D4AF37"
                              stroke="#09090D"
                              strokeWidth="2.2"
                              strokeLinejoin="round"
                              style={{ paintOrder: 'stroke' }}
                              fontSize="9"
                              className="pointer-events-none select-none font-mono"
                            >
                              {t.playerControl > 0 ? `Ctrl ${t.playerControl}%` : `Disp ${t.disputeLevel}%`}
                            </text>
                          </>
                        );
                      })()}
                    </g>
                  );
                })}
              </g>

              {/* Crisp Outer State Border */}
              <path
                d={shape.outlinePath}
                fill="none"
                stroke="#D4AF37"
                strokeWidth="2.2"
                strokeOpacity="0.82"
                className="pointer-events-none"
              />

              {/* Exact White Contour Matching ONLY the Clicked Region Shape */}
              <g data-testid="selected-region-outline" className="pointer-events-none">
                <path
                  d={selectedSvgPath}
                  fill="none"
                  stroke={disputeAnim ? '#EF4444' : '#FFFFFF'}
                  strokeWidth="2.8"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  clipPath={`url(#${clipId})`}
                />
                <path
                  d={shape.outlinePath}
                  fill="none"
                  stroke={disputeAnim ? '#EF4444' : '#FFFFFF'}
                  strokeWidth="3.2"
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  clipPath={`url(#${selectedClipId})`}
                />
              </g>

              {/* Animated Clash Pulse on Map during Territory Dispute */}
              {disputeAnim && (
                <g data-testid="territory-map-clash-beacon" className="pointer-events-none">
                  <circle
                    cx={selectedLabelX}
                    cy={selectedLabelY}
                    r="26"
                    fill="none"
                    stroke="#EF4444"
                    strokeWidth="2.5"
                    strokeOpacity="0.75"
                  >
                    <animate attributeName="r" values="10;36;10" dur="1.1s" repeatCount="indefinite" />
                    <animate attributeName="stroke-opacity" values="0.9;0.15;0.9" dur="1.1s" repeatCount="indefinite" />
                  </circle>
                  <circle
                    cx={selectedLabelX}
                    cy={selectedLabelY}
                    r="16"
                    fill="#DC2626"
                    fillOpacity="0.35"
                    stroke="#F5D061"
                    strokeWidth="1.8"
                  />
                </g>
              )}

              {/* Compact Home House Icon Marker positioned cleanly clear of region name */}
              {homeTerritory && (() => {
                const homePoly = shape.districts.find((d) => d.id === homeTerritory.id);
                const hx = homePoly?.labelX ?? homeTerritory.labelX;
                const hy = (homePoly?.labelY ?? homeTerritory.labelY) - 23;
                return (
                  <g
                    data-testid="map-home-indicator"
                    data-home-territory={homeTerritory.id}
                    transform={`translate(${hx}, ${hy})`}
                    className="pointer-events-none"
                  >
                    <circle
                      cx="0"
                      cy="0"
                      r="7.5"
                      fill="#09090B"
                      fillOpacity="0.94"
                      stroke="#D4AF37"
                      strokeWidth="1.4"
                    />
                    <path
                      d="M -3.8 0.4 L 0 -3.4 L 3.8 0.4 M -2.6 -0.4 L -2.6 3.5 L 2.6 3.5 L 2.6 -0.4 M -0.9 3.5 L -0.9 1.2 L 0.9 1.2 L 0.9 3.5"
                      fill="none"
                      stroke="#F5D061"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                );
              })()}

              {/* Active Rival Conflict Marker on Map */}
              {state.activeRivalConflict && (() => {
                const cPoly = shape.districts.find((d) => d.id === state.activeRivalConflict?.territoryId);
                const cTerr = state.territories.find((t) => t.id === state.activeRivalConflict?.territoryId);
                if (!cTerr) return null;
                const cx = cPoly?.labelX ?? cTerr.labelX;
                const cy = cPoly?.labelY ?? cTerr.labelY;
                return (
                  <circle
                    cx={cx}
                    cy={cy}
                    r="24"
                    fill="none"
                    stroke={state.activeRivalConflict.kind === 'truce_offer' ? '#D4AF37' : '#EF4444'}
                    strokeWidth="2"
                    strokeDasharray="4 3"
                    className="pointer-events-none"
                  />
                );
              })()}

              {/* Capital Marker */}
              <circle
                cx={shape.capitalPoint.x}
                cy={shape.capitalPoint.y}
                r="4"
                fill="#D4AF37"
                stroke="#09090B"
                strokeWidth="1.5"
                className="pointer-events-none"
              />
            </svg>
          </div>

          {/* Street Rival Movements Feed */}
          {(state.rivalActivityLog?.length ?? 0) > 0 && (
            <div
              data-testid="rival-activity-feed"
              className="rounded-lg border border-white/8 bg-[#15151B] p-3 space-y-1.5"
            >
              <div className="text-[11px] font-semibold text-[#D4AF37] flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 shrink-0" />
                <span>Movimentações Rivais no Estado</span>
              </div>
              <ul className="space-y-1 text-[11px] text-[#B5B0A8]">
                {state.rivalActivityLog!.slice(0, 3).map((line, idx) => (
                  <li key={idx} className="leading-snug">
                    · {line}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Territory Inspector */}
        <section className="lg:col-span-5 rounded-xl border border-white/10 bg-[#121216] p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs text-[#D4AF37] font-medium">
                  <MapPin className="w-3.5 h-3.5" />
                  Região Selecionada
                </div>
                {selected.id === homeTerritoryId && (
                  <span
                    data-testid="inspector-home-indicator"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-300"
                  >
                    <Home className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                    <span>Você mora aqui</span>
                  </span>
                )}
              </div>
              <h3 className="font-display text-[clamp(1.05rem,4vw,1.4rem)] font-bold text-[#F4F1EA] mt-1 whitespace-nowrap">
                {selected.name}
              </h3>
              <p className="text-xs sm:text-sm text-[#A6A199] mt-1 leading-relaxed">
                {selected.description}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-x-6 gap-y-4 pt-4 border-t border-white/10 text-xs">
              <div>
                <div className="text-[#9C978E]">Família Dominante</div>
                <div className="font-semibold text-[#F4F1EA] mt-1 inline-flex items-center gap-1.5">
                  {dominantOrg && (
                    <OrgFlag
                      orgId={dominantOrg.id}
                      countryCode={dominantOrg.countryCode}
                      size="xs"
                    />
                  )}
                  <span>{dominantOrg?.name || 'Independente'}</span>
                </div>
              </div>
              <div>
                <div className="text-[#9C978E]">Renda Potencial</div>
                <div className="font-mono-num font-semibold text-[#D4AF37] mt-1">
                  {formatCurrency(selected.potentialIncome)}/ano
                </div>
              </div>
              <div>
                <div className="text-[#9C978E]">Riqueza / Influência</div>
                <div className="font-mono-num font-semibold text-[#F4F1EA] mt-1">
                  {selected.wealth}/100 · {selected.influence}/100
                </div>
              </div>
              <div>
                <div className="text-[#9C978E]">Nível de Disputa</div>
                <div className="font-mono-num font-semibold text-red-400 mt-1">
                  {selected.disputeLevel}%
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <span className="text-[#C5C0B8]">Seu Controle Direto</span>
                <span className="font-mono-num font-semibold text-[#D4AF37]">{selected.playerControl}%</span>
              </div>
              <div className="h-2 rounded-full bg-white/8 overflow-hidden">
                <div
                  className="h-full bg-[#D4AF37] rounded-full transition-all"
                  style={{ width: `${selected.playerControl}%` }}
                />
              </div>
              <p className="text-[11px] text-[#8E8A82]">
                A partir de 50% de controle, você coleta tributos proporcionais a cada avanço de 1 mês.
              </p>
            </div>
          </div>

          {!actionsLocked && (
            <div
              data-testid="territory-actions-grid"
              className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-4 border-t border-white/8"
            >
              <button
                type="button"
                disabled={controlMaxed || Boolean(disputeAnim)}
                onClick={() => onTerritoryAction({ type: 'expand', territoryId: selected.id })}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] disabled:opacity-40 disabled:cursor-not-allowed text-[#09090B] text-xs font-semibold cursor-pointer"
              >
                <TrendingUp className="w-4 h-4 shrink-0" />
                <span>{controlMaxed ? 'Controle Máximo (100%)' : 'Expandir ($9.000)'}</span>
              </button>

              <button
                type="button"
                data-testid="territory-contest-btn"
                disabled={controlMaxed || Boolean(disputeAnim)}
                onClick={handleStartContest}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-40 disabled:cursor-not-allowed text-[#F4F1EA] text-xs font-semibold cursor-pointer"
              >
                <Swords className="w-4 h-4 shrink-0" />
                <span>{controlMaxed ? 'Dominado (100%)' : 'Disputar ($18.000)'}</span>
              </button>

              <button
                type="button"
                disabled={disputeMin || Boolean(disputeAnim)}
                onClick={() => onTerritoryAction({ type: 'fortify', territoryId: selected.id })}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-white/12 bg-[#18181F] hover:border-white/30 disabled:opacity-40 disabled:cursor-not-allowed text-[#E4E0D8] text-xs font-medium cursor-pointer"
              >
                <Shield className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>{disputeMin ? 'Disputa em 0%' : 'Fortificar ($6.000)'}</span>
              </button>

              <button
                type="button"
                disabled={disputeMin || Boolean(disputeAnim)}
                onClick={() => onTerritoryAction({ type: 'truce', territoryId: selected.id })}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-lg border border-white/12 bg-[#18181F] hover:border-white/30 disabled:opacity-40 disabled:cursor-not-allowed text-[#E4E0D8] text-xs font-medium cursor-pointer"
              >
                <Handshake className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>{disputeMin ? 'Sem Disputa (0%)' : 'Negociar Trégua ($6.000)'}</span>
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Tactical Territory Dispute Animation Overlay */}
      {disputeAnim && disputingTerritory && (
        <div
          role="dialog"
          aria-modal="true"
          data-testid="territory-dispute-animation-modal"
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border-2 border-[#991B1B] bg-gradient-to-b from-[#1E1013] via-[#13131A] to-[#0D0D12] p-5 sm:p-6 shadow-[0_0_50px_rgba(185,28,28,0.45)] space-y-5 overflow-hidden relative">
            {/* Header */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-[#991B1B]/30 border border-red-500/40 flex items-center justify-center text-red-400 animate-pulse">
                  <Swords className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-red-400 flex items-center gap-1">
                    <Flame className="w-3 h-3" />
                    Ofensiva Territorial em Curso
                  </div>
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#F4F1EA]">
                    Disputa por {disputingTerritory.name}
                  </h3>
                </div>
              </div>
              <span className="font-mono-num text-xs font-bold px-2.5 py-1 rounded-md bg-red-950/70 border border-red-500/40 text-red-200">
                Fase {disputeAnim.phase}/3
              </span>
            </div>

            {/* Clash Visual Arena */}
            <div className="relative rounded-xl border border-white/10 bg-[#09090E] p-4 overflow-hidden">
              <div className="grid grid-cols-11 items-center gap-2 relative z-10">
                {/* Attacker (Player Family) */}
                <div className="col-span-4 rounded-lg border border-[#D4AF37]/35 bg-[#19150E] p-3 text-left space-y-1">
                  <div className="text-[10px] uppercase tracking-wider text-[#D4AF37] font-semibold">
                    Força Atacante
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-[#F4F1EA] leading-tight break-words">
                    {playerOrg?.name || 'Sua Família'}
                  </div>
                  <div className="text-[11px] text-[#A6A199] font-mono-num">
                    {state.character.firstName} · {state.membership?.rank || 'Comandante'}
                  </div>
                </div>

                {/* Animated Crossed Swords & Radar Clash Center */}
                <div className="col-span-3 flex flex-col items-center justify-center py-2">
                  <div className="relative w-16 h-16 flex items-center justify-center">
                    <svg viewBox="0 0 80 80" className="w-16 h-16">
                      <circle
                        cx="40"
                        cy="40"
                        r="34"
                        fill="none"
                        stroke="#EF4444"
                        strokeWidth="1.5"
                        strokeDasharray="6 4"
                      >
                        <animateTransform
                          attributeName="transform"
                          type="rotate"
                          from="0 40 40"
                          to="360 40 40"
                          dur="2.4s"
                          repeatCount="indefinite"
                        />
                      </circle>
                      <circle
                        cx="40"
                        cy="40"
                        r="24"
                        fill="#991B1B"
                        fillOpacity="0.28"
                        stroke="#D4AF37"
                        strokeWidth="1.5"
                      >
                        <animate attributeName="r" values="19;26;19" dur="0.9s" repeatCount="indefinite" />
                      </circle>
                    </svg>
                    <Crosshair className="w-6 h-6 text-[#F5D061] absolute animate-spin" />
                  </div>
                  <span className="text-[10px] font-mono-num font-bold text-[#F5D061] mt-1">
                    +28% DOMÍNIO
                  </span>
                </div>

                {/* Defender (Rival Organization) */}
                <div className="col-span-4 rounded-lg border border-red-500/35 bg-[#1E1114] p-3 text-right space-y-1">
                  <div className="text-[10px] uppercase tracking-wider text-red-400 font-semibold">
                    Defesa Rival
                  </div>
                  <div className="text-xs sm:text-sm font-bold text-[#F4F1EA] leading-tight break-words">
                    {disputingRivalOrg?.name || 'Guarnição Local'}
                  </div>
                  <div className="text-[11px] text-[#A6A199] font-mono-num">
                    Tensão {Math.min(100, disputingTerritory.disputeLevel + 18)}%
                  </div>
                </div>
              </div>

              {/* Animated Clash Frontline Bar */}
              <div className="mt-4 space-y-1.5">
                <div className="flex justify-between text-[11px] font-mono-num">
                  <span className="text-[#D4AF37] font-semibold">
                    Avanço Tático: {disputeAnim.progress}%
                  </span>
                  <span className="text-emerald-400 font-semibold">
                    Controle: {disputingTerritory.playerControl}% → {Math.min(100, disputingTerritory.playerControl + 28)}%
                  </span>
                </div>
                <div className="h-3 rounded-full bg-white/10 overflow-hidden p-0.5">
                  <div
                    data-testid="territory-dispute-progress-bar"
                    className="h-full rounded-full bg-gradient-to-r from-[#991B1B] via-[#DC2626] to-[#D4AF37] transition-all duration-500"
                    style={{ width: `${disputeAnim.progress}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Tactical Phase Feed */}
            <div className="rounded-xl border border-white/10 bg-[#121218] p-3.5 space-y-2 text-xs">
              <div className="flex items-center gap-2 text-[#F4F1EA]">
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
                <span>
                  <strong>1. Cerco Tático:</strong> Soldados bloqueiam os acessos estratégicos de{' '}
                  <strong>{disputingTerritory.name}</strong>.
                </span>
              </div>
              <div
                className={`flex items-center gap-2 transition-opacity ${
                  disputeAnim.phase >= 2 ? 'text-[#F4F1EA] opacity-100' : 'text-[#8E8A82] opacity-40'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    disputeAnim.phase >= 2 ? 'bg-amber-400 animate-ping' : 'bg-white/20'
                  }`}
                />
                <span>
                  <strong>2. Confronto de Rua:</strong> Tomada dos pontos de arrecadação controlados por{' '}
                  <strong>{disputingRivalOrg?.name || 'grupos locais'}</strong>.
                </span>
              </div>
              <div
                className={`flex items-center gap-2 transition-opacity ${
                  disputeAnim.phase >= 3 ? 'text-emerald-300 opacity-100' : 'text-[#8E8A82] opacity-40'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    disputeAnim.phase >= 3 ? 'bg-[#D4AF37]' : 'bg-white/20'
                  }`}
                />
                <span>
                  <strong>3. Domínio Consolidado:</strong> Bandeira da Família fincada e controle elevado para{' '}
                  <strong>{Math.min(100, disputingTerritory.playerControl + 28)}%</strong>!
                </span>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                data-testid="territory-dispute-finish-btn"
                onClick={() => finalizeContestAction(disputeAnim.territoryId)}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-gradient-to-r from-[#991B1B] to-[#D4AF37] hover:brightness-110 text-[#F4F1EA] text-xs font-bold cursor-pointer shadow-lg"
              >
                <Swords className="w-4 h-4 shrink-0" />
                <span>Concluir Ofensiva Agora</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
