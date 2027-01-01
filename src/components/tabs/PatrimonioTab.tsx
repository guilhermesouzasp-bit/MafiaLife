import React, { useState } from 'react';
import {
  ArrowRightLeft,
  Bike,
  Building,
  Car,
  ChevronLeft,
  ChevronRight,
  Home,
  Key,
  Lock,
  Shirt,
  Store,
  Trash2,
  UserCheck,
  Warehouse,
  Wrench,
  X,
} from 'lucide-react';
import { AVATAR_OUTFITS_FEMALE, AVATAR_OUTFITS_MALE, CLOTHING_CATALOG, DEFAULT_AVATAR, clothingReputationBonusForOutfit } from '../../game/constants';
import {
  formatCurrency,
  getMonthlyVehicleWear,
  getPropertyGarageOccupancy,
  getTotalGarageStats,
  performFinanceAction,
  propertyRentIncomePerRound,
} from '../../game/engine';
import { playUiClick } from '../../game/sound';
import { AvatarOutfit, GameState, VehicleAsset } from '../../game/types';
import { AvatarPortrait } from '../AvatarPortrait';
import { HouseIllustration } from '../HouseIllustration';
import { VehicleIllustration } from '../VehicleIllustration';

interface PatrimonioTabProps {
  state: GameState;
  onFinanceAction: (action: Parameters<typeof performFinanceAction>[1]) => void;
  onGoToLoja: () => void;
}

export const PatrimonioTab: React.FC<PatrimonioTabProps> = ({
  state,
  onFinanceAction,
  onGoToLoja,
}) => {
  const [transferringVehicle, setTransferringVehicle] = useState<VehicleAsset | null>(null);
  const [subTab, setSubTab] = useState<'casas' | 'veiculos' | 'roupas'>('casas');
  const [houseIndex, setHouseIndex] = useState(0);
  const [vehicleIndex, setVehicleIndex] = useState(0);
  const [clothingIndex, setClothingIndex] = useState(0);

  const { finances, police, character } = state;
  const imprisoned = police.imprisoned;
  const garageStats = getTotalGarageStats(state);

  const ownedProperties = finances.properties.filter((p) => !p.rentedFromStore);
  const ownedVehicles = finances.vehicles.filter((v) => !v.rentedFromStore);
  const propertiesTotal = ownedProperties.reduce((sum, p) => sum + p.value, 0);
  const vehiclesTotal = ownedVehicles.reduce((sum, v) => sum + v.value, 0);
  const currentAvatar = character.avatar || DEFAULT_AVATAR;
  // Somente roupas de verdade que pertencem ao jogador: traje neutro, de
  // criança ou de prisão não é roupa do guarda-roupa.
  const nonClothingOutfits = ['neutro', 'bebe', 'crianca', 'preadolescente', 'adolescente', 'prisao'];
  const ownedClothing = Array.from(new Set(state.ownedOutfits ?? []))
    .filter((outfitId) => !nonClothingOutfits.includes(outfitId))
    .map((outfitId) => {
      const catalog = CLOTHING_CATALOG.find((item) => item.outfitId === outfitId as AvatarOutfit);
      const label = [...AVATAR_OUTFITS_MALE, ...AVATAR_OUTFITS_FEMALE].find((o) => o.id === outfitId)?.label;
      return {
        outfitId: outfitId as AvatarOutfit,
        name: catalog?.name ?? label ?? 'Traje do personagem',
        category: catalog?.category ?? 'Guarda-roupa',
        price: catalog?.price,
        reputationBonus: clothingReputationBonusForOutfit(outfitId as AvatarOutfit),
      };
    });
  const safeHouseIndex = Math.min(houseIndex, Math.max(0, ownedProperties.length - 1));
  const safeVehicleIndex = Math.min(vehicleIndex, Math.max(0, ownedVehicles.length - 1));
  const safeClothingIndex = Math.min(clothingIndex, Math.max(0, ownedClothing.length - 1));
  const renderArrows = (total: number, index: number, setIndex: (fn: (i: number) => number) => void, testPrefix: string) => {
    if (total <= 1) return null;
    const cls = 'btn-tactile absolute top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full border border-[#D4AF37]/60 bg-black/65 backdrop-blur-sm hover:bg-black/85 disabled:opacity-25 disabled:cursor-not-allowed flex items-center justify-center text-[#D4AF37] cursor-pointer shadow-lg';
    return (<>
      <button type="button" data-testid={`${testPrefix}-prev`} disabled={index <= 0} aria-label="Anterior" onClick={() => { playUiClick(); setIndex((i) => Math.max(0, i - 1)); }} className={`${cls} left-2`}><ChevronLeft className="w-5 h-5" /></button>
      <button type="button" data-testid={`${testPrefix}-next`} disabled={index >= total - 1} aria-label="Próximo" onClick={() => { playUiClick(); setIndex((i) => Math.min(total - 1, i + 1)); }} className={`${cls} right-2`}><ChevronRight className="w-5 h-5" /></button>
      <span className="absolute bottom-2 right-2 z-10 font-mono-num text-[11px] font-bold text-[#D4AF37] px-2 py-0.5 rounded-md border border-[#D4AF37]/30 bg-black/70">{index + 1}/{total}</span>
    </>);
  };
  const totalPatrimonio = propertiesTotal + vehiclesTotal;


  const renderVehicleCard = (v: VehicleAsset, arrows?: React.ReactNode, metricsLayout: 'side' | 'lines' = 'side') => {
    const vehicleAge = Math.floor((v.monthsOwned ?? 0) / 12);
    const monthlyWear = getMonthlyVehicleWear(vehicleAge);
    const otherGaragesWithSpace = finances.properties.filter(
      (p) => p.id !== v.garagePropertyId && getPropertyGarageOccupancy(state, p.id) < (p.garageCapacity || 1)
    );
    const canTransfer = otherGaragesWithSpace.length > 0;
    const isMoto = v.vehicleKind === 'moto';

    return (
      <div
        key={v.id}
        data-testid={`garage-vehicle-${v.id}`}
        className={`rounded-xl border overflow-hidden flex flex-col justify-between transition-colors ${
          v.irreparable
            ? 'border-red-700/70 bg-[#1B1113]'
            : 'border-[#D4AF37]/30 bg-[#17171D] hover:border-[#D4AF37]/60'
        }`}
      >
        <div>
          <div className="relative h-32 sm:h-40 w-full border-b border-white/10 bg-[#23232C]">
            <VehicleIllustration
              variantId={v.variantId}
              condition={v.condition}
              name={v.name}
              image={v.image}
            />
            {arrows}
            <span className="absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0C0C10]/85 border border-[#D4AF37]/40 text-[#D4AF37] text-[10px] font-semibold">
              {isMoto ? <Bike className="w-3 h-3 shrink-0" /> : <Car className="w-3 h-3 shrink-0" />}
              {isMoto ? 'Motocicleta' : 'Carro'}
            </span>
            {v.irreparable && (
              <span className="absolute top-2 right-2 px-2 py-0.5 rounded bg-red-700 text-white text-[10px] font-bold uppercase shadow">
                Irreparável
              </span>
            )}
          </div>

          <div className="p-3 space-y-2">
            <div className="space-y-0.5">
              <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] text-[#9C978E]">
                <span className="break-words leading-snug">{v.category}</span>
                <span className="font-mono-num whitespace-nowrap">
                  {vehicleAge === 0 ? 'Novo' : `${vehicleAge} ${vehicleAge === 1 ? 'ano' : 'anos'} de uso`} · Desgaste de {monthlyWear}% por rodada
                </span>
              </div>
              <h5 className="text-sm font-bold text-[#F4F1EA] leading-snug">{v.name}</h5>
              {finances.properties.find((p) => p.id === v.garagePropertyId) && (
                <p className="text-[11px] text-[#9C978E]">Garagem de {finances.properties.find((p) => p.id === v.garagePropertyId)?.name}</p>
              )}
            </div>

            {/* Condition bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-[#A6A199]">Conservação</span>
                <span
                  className={`font-mono-num font-semibold whitespace-nowrap ${
                    v.irreparable
                      ? 'text-red-400'
                      : v.condition >= 75
                      ? 'text-emerald-400'
                      : v.condition >= 35
                      ? 'text-amber-400'
                      : 'text-red-400'
                  }`}
                >
                  {v.irreparable ? 'Perda Total (0%)' : `${v.condition}%`}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all ${
                    v.irreparable
                      ? 'bg-red-600'
                      : v.condition >= 75
                      ? 'bg-emerald-500'
                      : v.condition >= 35
                      ? 'bg-amber-400'
                      : 'bg-red-500'
                  }`}
                  style={{ width: `${v.irreparable ? 0 : v.condition}%` }}
                />
              </div>
            </div>

            {metricsLayout === 'lines' ? (
              /* Veículos do Patrimônio: valor e manutenção, cada um em uma linha */
              <div className="rounded-lg border border-white/8 bg-[#121216] divide-y divide-white/8 text-xs" data-testid="patrimonio-vehicle-metrics-lines">
                <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <span className="text-[#9C978E]">Valor do veículo</span>
                  <span className="font-mono-num font-bold text-emerald-400 whitespace-nowrap">{formatCurrency(v.value)}</span>
                </div>
                <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <span className="text-[#9C978E]">Manutenção por rodada</span>
                  <span className={`font-mono-num font-bold whitespace-nowrap ${v.irreparable ? 'text-[#8E8A82]' : 'text-red-400'}`}>
                    {v.irreparable ? '$0' : `-${formatCurrency(Math.round((v.annualUpkeep ?? 0) / 12))}`}
                  </span>
                </div>
              </div>
            ) : (
              /* Garagem dentro da casa: valor e manutenção em cards lado a lado */
              <div className="grid grid-cols-2 gap-2 text-[11px]" data-testid="garage-vehicle-metrics">
                <div className="rounded-lg border border-white/8 bg-[#121216] p-2.5">
                  <div className="text-[10px] text-[#8E8A82]">Valor</div>
                  <div className="font-mono-num font-semibold text-emerald-400 whitespace-nowrap">
                    {formatCurrency(v.value)}
                  </div>
                </div>
                <div className="rounded-lg border border-white/8 bg-[#121216] p-2.5 text-right">
                  <div className="text-[10px] text-[#8E8A82] leading-tight">Manutenção por rodada</div>
                  <div
                    className={`font-mono-num font-semibold whitespace-nowrap ${
                      v.irreparable ? 'text-[#8E8A82]' : 'text-red-400'
                    }`}
                  >
                    {v.irreparable ? '$0' : `-${formatCurrency(Math.round((v.annualUpkeep ?? 0) / 12))}`}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Symmetric Vehicle Action Buttons */}
        <div className="px-3 pb-3">
          <div className={`grid gap-2 ${canTransfer ? 'grid-cols-3' : 'grid-cols-2'}`}>
            <button
              type="button"
              disabled={imprisoned || v.irreparable || v.condition >= 100}
              onClick={() => onFinanceAction({ type: 'repair_vehicle', vehicleId: v.id })}
              className="inline-flex items-center justify-center gap-1 py-2 px-1.5 rounded-lg text-center leading-tight border border-white/12 bg-[#1D1D24] hover:bg-[#272732] disabled:opacity-40 text-xs font-medium text-[#E4E0D8] cursor-pointer transition-colors"
            >
              <Wrench className="w-3.5 h-3.5 shrink-0" />
              <span>{v.irreparable ? 'Sucata' : 'Revisar'}</span>
            </button>

            {canTransfer && (
              <button
                type="button"
                disabled={imprisoned}
                onClick={() => setTransferringVehicle(v)}
                className="inline-flex items-center justify-center gap-1 py-2 px-1.5 rounded-lg text-center leading-tight border border-[#D4AF37]/40 bg-[#1D1A12] hover:bg-[#272216] disabled:opacity-40 text-xs font-medium text-[#D4AF37] cursor-pointer transition-colors"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 shrink-0" />
                <span>Mover</span>
              </button>
            )}

            <button
              type="button"
              disabled={imprisoned}
              onClick={() => onFinanceAction({ type: 'sell_vehicle', vehicleId: v.id })}
              className="inline-flex items-center justify-center gap-1 py-2 px-1.5 rounded-lg text-center leading-tight border border-red-900/60 bg-red-950/35 hover:bg-red-900/50 disabled:opacity-40 text-xs font-medium text-red-200 cursor-pointer transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5 shrink-0" />
              <span>{v.irreparable ? 'Descartar' : 'Vender'}</span>
            </button>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {imprisoned && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#991B1B]/60 bg-[#231115] p-3.5 text-xs leading-relaxed text-red-100">
          <Lock className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <div>
            <strong>Patrimônio Bloqueado na Prisão:</strong> Enquanto cumpre pena, não é possível reformar, alugar, transferir ou vender seus imóveis e veículos.
          </div>
        </div>
      )}

      {/* Header + Symmetric Summary KPI Grid */}
      <section className="rounded-xl border border-white/10 bg-[#121216] p-3.5 sm:p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          <div className="min-w-0">
            <h2 className="font-display text-[clamp(1rem,3.8vw,1.3rem)] font-bold text-[#F4F1EA] flex items-center gap-2 whitespace-nowrap">
              <Home className="w-5 h-5 text-[#D4AF37] shrink-0" />
              <span>Patrimônio</span>
            </h2>
            <p className="text-xs text-[#A6A199] mt-1">
              Somente casas, veículos e roupas que pertencem a você.
            </p>
          </div>
          <button
            type="button"
            onClick={onGoToLoja}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-xs font-bold cursor-pointer whitespace-nowrap shrink-0 transition-colors"
          >
            <Store className="w-4 h-4 shrink-0" />
            <span>Comprar na Loja</span>
          </button>
        </div>

        {/* Cada informação em uma linha só, uma embaixo da outra */}
        <div className="rounded-lg border border-white/8 bg-[#17171D] divide-y divide-white/8">
          <div className="flex items-center justify-between gap-3 px-3 py-2.5">
            <span className="text-xs text-[#9C978E]">Imóveis</span>
            <span className="flex items-baseline gap-2">
              <span className="font-mono-num text-base font-bold text-[#F4F1EA] leading-tight">
                {ownedProperties.length}
              </span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 px-3 py-2.5">
            <span className="text-xs text-[#9C978E]">Veículos</span>
            <span className="flex items-baseline gap-2">
              <span className="font-mono-num text-base font-bold text-[#D4AF37] leading-tight">
                {ownedVehicles.length}
              </span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 px-3 py-2.5">
            <span className="text-xs text-[#9C978E]">Vagas de Garagem</span>
            <span className="flex items-baseline gap-2">
              <span className="font-mono-num text-base font-bold text-emerald-400 leading-tight whitespace-nowrap">
                {garageStats.usedSlots}/{garageStats.totalSlots}
              </span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-3 px-3 py-2.5">
            <span className="text-xs text-[#9C978E]">Valor Patrimonial</span>
            <span className="flex items-baseline gap-2">
              <span className="font-mono-num text-base font-bold text-[#D4AF37] leading-tight whitespace-nowrap">
                {formatCurrency(totalPatrimonio)}
              </span>
              <span className="text-[11px] text-[#A6A199]">Imóveis e veículos</span>
            </span>
          </div>
        </div>
      </section>

      <div data-testid="patrimonio-subtabs" className="flex items-center gap-1 p-1 rounded-xl border border-white/10 bg-[#111116] overflow-x-auto">
        {([
          { id: 'casas' as const, label: 'Casas', icon: Home },
          { id: 'veiculos' as const, label: 'Veículos', icon: Car },
          { id: 'roupas' as const, label: 'Roupas', icon: Shirt },
        ]).map((tab) => {
          const Icon = tab.icon;
          return (
            <button key={tab.id} type="button" data-testid={`patrimonio-subtab-${tab.id}`}
              onClick={() => { playUiClick(); setSubTab(tab.id); }}
              className={`flex-1 min-w-fit inline-flex items-center justify-center gap-1 sm:gap-1.5 py-2 px-1.5 sm:px-3 rounded-lg text-[10px] sm:text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${subTab === tab.id ? 'bg-[#D4AF37] text-[#09090B]' : 'bg-[#17171E] text-[#B5B0A8] hover:text-[#F4F1EA]'}`}>
              <Icon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="whitespace-nowrap">{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Casas do jogador, uma por vez com setas */}
      {subTab === 'casas' && (ownedProperties.length === 0 ? (
        <section data-testid="patrimonio-empty-card" className="mx-auto w-full max-w-md rounded-xl border border-white/10 bg-[#121216] p-5 text-center space-y-2.5">
          <Building className="w-9 h-9 text-[#D4AF37] mx-auto" />
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">
            Nenhum imóvel no seu patrimônio
          </h3>
          <p className="text-xs sm:text-sm text-[#A6A199] max-w-md mx-auto leading-relaxed">
            Visite a aba <strong>Loja</strong> para adquirir sua primeira propriedade no Mercado Imobiliário. Cada casa libera vagas de garagem para guardar carros e motocicletas.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onGoToLoja}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] text-xs font-semibold cursor-pointer transition-colors"
            >
              <Store className="w-4 h-4 shrink-0" />
              <span>Ir para a Loja</span>
            </button>
          </div>
        </section>
      ) : (
        <div className="space-y-4">
          {ownedProperties.slice(safeHouseIndex, safeHouseIndex + 1).map((p) => {
            const parkedVehicles = ownedVehicles.filter((v) => v.garagePropertyId === p.id);
            const cap = p.garageCapacity || 1;
            const freeSlots = Math.max(0, cap - getPropertyGarageOccupancy(state, p.id));

            return (
              <section
                key={p.id}
                data-testid={`patrimonio-property-${p.id}`}
                className="rounded-xl border border-white/12 bg-[#121216] overflow-hidden"
              >
                {/* Full-bleed Property Showcase */}
                <div className="relative h-36 sm:h-44 w-full border-b border-white/10 bg-[#23232C] overflow-hidden" data-testid="patrimonio-house-image">
                  <HouseIllustration
                    variantId={p.variantId}
                    condition={p.condition}
                    name={p.name}
                    image={p.image}
                    className="w-full h-full rounded-none border-0"
                  />
                  {renderArrows(ownedProperties.length, safeHouseIndex, setHouseIndex, 'patrimonio-house')}
                </div>

                {/* Property Details */}
                <div className="p-3 flex flex-col justify-between gap-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <div className="text-[11px] text-[#9C978E]">
                          {(p.type || 'Imóvel').replace(/\s*\(Anos\s+\d{4}\)/gi, '')}
                        </div>
                        <h3 className="font-display text-[clamp(0.9rem,4.4vw,1.125rem)] font-bold text-[#F4F1EA] leading-snug whitespace-nowrap">
                          {p.name.replace(/\s*\(?\b(19|20)\d{2}\)?$/, '')}
                        </h3>
                        {p.nomineeName && (
                          <div className="inline-flex items-center gap-1.5 text-[11px] text-amber-300 pt-0.5">
                            <UserCheck className="w-3.5 h-3.5 shrink-0" />
                            <span>Escritura via Laranja: <strong>{p.nomineeName}</strong></span>
                          </div>
                        )}
                      </div>

                      <span
                        className={`px-2.5 py-1 rounded-md border text-xs font-semibold whitespace-nowrap shrink-0 ${
                          p.forRent
                            ? 'border-emerald-600/50 bg-emerald-950/40 text-emerald-300'
                            : 'border-white/12 bg-[#18181F] text-[#D6D2CA]'
                        }`}
                      >
                        {p.forRent ? 'Alugada' : 'Uso Próprio'}
                      </span>
                    </div>

                    {/* Symmetric 4-column Property Metrics */}
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg border border-white/8 bg-[#17171D] px-2.5 py-2">
                        <div className="text-[10px] text-[#8E8A82]">Valor de Mercado</div>
                        <div className="font-mono-num font-bold text-[#D4AF37] mt-0.5 whitespace-nowrap">
                          {formatCurrency(p.value)}
                        </div>
                      </div>

                      <div className="rounded-lg border border-white/8 bg-[#17171D] px-2.5 py-2">
                        <div className="text-[10px] text-[#8E8A82]">Conservação</div>
                        <div
                          className={`font-mono-num font-bold mt-0.5 whitespace-nowrap ${
                            p.condition >= 75 ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {p.condition}%
                        </div>
                      </div>

                      <div className="rounded-lg border border-white/8 bg-[#17171D] px-2.5 py-2">
                        <div className="text-[10px] text-[#8E8A82] leading-tight">
                          {p.forRent ? 'Renda do Aluguel por Rodada' : 'Manutenção por Rodada'}
                        </div>
                        <div
                          className={`font-mono-num font-bold mt-0.5 whitespace-nowrap ${
                            p.forRent ? 'text-emerald-400' : 'text-red-400'
                          }`}
                        >
                          {p.forRent
                            ? `+${formatCurrency(propertyRentIncomePerRound(p))}`
                            : `-${formatCurrency(Math.round((p.annualUpkeep ?? 0) / 12))}`}
                        </div>
                      </div>

                      <div className="rounded-lg border border-white/8 bg-[#17171D] px-2.5 py-2">
                        <div className="text-[10px] text-[#8E8A82]">Garagem</div>
                        <div className="font-mono-num font-bold text-[#F4F1EA] mt-0.5 whitespace-nowrap">
                          {getPropertyGarageOccupancy(state, p.id)}/{cap} {cap === 1 ? 'vaga' : 'vagas'}
                        </div>
                      </div>
                    </div>

                    {/* Symmetric Property Action Bar (Reformar Imóvel only appears when condition <= 99%) */}
                    {(() => {
                      const needsRepair = p.condition <= 99;
                      // Imóvel colocado para aluguel nesta rodada: tirar do
                      // aluguel e vender só ficam disponíveis na próxima rodada.
                      const rentLockedThisRound = Boolean(p.forRent && p.rentToggledThisMonth);
                      const rentToggleLocked = Boolean(p.rentToggledThisMonth);
                      return (
                        <div
                          className={`grid gap-2 ${
                            needsRepair ? 'grid-cols-3' : 'grid-cols-2'
                          }`}
                        >
                          <button
                            type="button"
                            data-testid={`toggle-rent-btn-${p.id}`}
                            disabled={imprisoned}
                            onClick={() =>
                              onFinanceAction({ type: 'toggle_property_rent', propertyId: p.id })
                            }
                            className={`inline-flex items-center justify-center gap-1 py-2 px-1.5 rounded-lg border text-[11px] leading-tight text-center font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors ${
                              p.forRent
                                ? 'border-emerald-600/60 bg-emerald-950/35 hover:bg-emerald-900/45 text-emerald-200'
                                : 'border-[#D4AF37]/45 bg-[#1D1A12] hover:bg-[#272216] text-[#D4AF37]'
                            }`}
                          >
                            <Key className="w-3.5 h-3.5 shrink-0" />
                            <span className="flex flex-col items-center leading-tight">
                              <span>{p.forRent ? 'Tirar do Aluguel' : 'Alugar Imóvel'}</span>
                            </span>
                          </button>

                          {needsRepair && (
                            <button
                              type="button"
                              data-testid={`repair-property-btn-${p.id}`}
                              disabled={imprisoned}
                              onClick={() =>
                                onFinanceAction({ type: 'repair_property', propertyId: p.id })
                              }
                              className="inline-flex items-center justify-center gap-1 py-2 px-1.5 rounded-lg border border-white/12 text-[11px] leading-tight text-center bg-[#1D1D24] hover:bg-[#272732] disabled:opacity-40 font-semibold text-[#E4E0D8] cursor-pointer transition-colors"
                            >
                              <Wrench className="w-3.5 h-3.5 shrink-0" />
                              <span>Reformar Imóvel</span>
                            </button>
                          )}

                          <button
                            type="button"
                            data-testid={`sell-property-btn-${p.id}`}
                            disabled={imprisoned}
                            onClick={() =>
                              onFinanceAction({ type: 'sell_property', propertyId: p.id })
                            }
                            className="inline-flex items-center justify-center gap-1 py-2 px-1.5 rounded-lg border border-red-900/60 text-[11px] leading-tight text-center bg-red-950/35 hover:bg-red-900/50 disabled:opacity-45 disabled:cursor-not-allowed font-semibold text-red-200 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5 shrink-0" />
                            <span className="flex flex-col items-center leading-tight">
                              <span>Vender Imóvel</span>
                            </span>
                          </button>
                        </div>
                      );
                    })()}
                </div>

                {/* Highlighted Garage Nested Inside Each Property */}
                <div className="border-t border-[#D4AF37]/20 bg-[#0D0D12] p-3 sm:p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Warehouse className="w-4 h-4 text-[#D4AF37] shrink-0" />
                      <h4 className="font-display text-sm font-bold text-[#D4AF37] tracking-wide break-words leading-snug">
                        Garagem
                      </h4>
                    </div>
                    <span className="font-mono-num text-xs text-[#C5C0B8] whitespace-nowrap">
                      {parkedVehicles.length} {parkedVehicles.length === 1 ? 'veículo' : 'veículos'} · {freeSlots} {freeSlots === 1 ? 'vaga livre' : 'vagas livres'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3">
                    {parkedVehicles.map((v) => renderVehicleCard(v))}

                    {Array.from({ length: freeSlots }).map((_, idx) => (
                      <div
                        key={`free-${p.id}-${idx}`}
                        className="rounded-xl border border-dashed border-white/12 bg-[#121217]/75 px-3.5 py-3 flex items-center gap-3"
                      >
                        <div className="w-9 h-9 rounded-full border border-white/10 bg-[#181820] flex items-center justify-center shrink-0">
                          <Car className="w-4 h-4 text-[#78746D]" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-[#C5C0B8]">
                            Vaga livre
                          </div>
                          <p className="text-[11px] text-[#8E8A82] leading-snug">
                            Compre carros ou motocicletas na aba Loja para estacionar nesta garagem.
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      ))}

      {subTab === 'veiculos' && (ownedVehicles.length === 0 ? (
        <section data-testid="patrimonio-empty-card" className="mx-auto w-full max-w-md rounded-xl border border-white/10 bg-[#121216] p-5 text-center space-y-2.5">
          <Car className="w-9 h-9 text-[#D4AF37] mx-auto" />
          <h3 className="font-display text-lg font-bold text-[#F4F1EA] text-center">Nenhum veículo no seu patrimônio</h3>
          <p className="text-xs sm:text-sm text-[#A6A199] max-w-md mx-auto leading-relaxed text-center">Visite a aba Loja para adquirir seu primeiro carro ou motocicleta.</p>
          <button type="button" onClick={onGoToLoja} className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] text-xs font-semibold cursor-pointer">
            <Store className="w-4 h-4 shrink-0" /><span>Ir para a Loja</span>
          </button>
        </section>
      ) : renderVehicleCard(ownedVehicles[safeVehicleIndex], renderArrows(ownedVehicles.length, safeVehicleIndex, setVehicleIndex, 'patrimonio-vehicle'), 'lines'))}

      {subTab === 'roupas' && (ownedClothing.length === 0 ? (
        <section data-testid="patrimonio-clothing-empty" className="mx-auto w-full max-w-md rounded-xl border border-white/10 bg-[#121216] p-5 text-center space-y-2.5">
          <Shirt className="w-9 h-9 text-[#D4AF37] mx-auto" />
          <h3 className="font-display text-lg font-bold text-[#F4F1EA]">Você não possui roupas</h3>
          <p className="text-xs sm:text-sm text-[#A6A199] max-w-md mx-auto leading-relaxed">
            Seu guarda-roupa está vazio. Compre uma roupa na Loja para ela aparecer aqui, no seu Patrimônio, e você poder vestir quando quiser.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={onGoToLoja}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] text-xs font-semibold cursor-pointer transition-colors"
            >
              <Store className="w-4 h-4 shrink-0" />
              <span>Ir para a Loja</span>
            </button>
          </div>
        </section>
      ) : ownedClothing[safeClothingIndex] && (
        <section data-testid="patrimonio-clothing-card" className="rounded-xl border border-white/12 bg-[#121216] overflow-hidden">
          <div className="relative flex items-center justify-center bg-[#23232C] border-b border-white/10 py-5">
            <AvatarPortrait avatar={{ ...currentAvatar, outfit: ownedClothing[safeClothingIndex].outfitId }}
              age={character.age} gender={currentAvatar.gender || 'M'} alive size={120} className="rounded-full" />
            {renderArrows(ownedClothing.length, safeClothingIndex, setClothingIndex, 'patrimonio-clothing')}
          </div>
          <div className="p-3.5 space-y-3">
            <div className="space-y-1 text-center">
              <div className="text-[11px] text-[#9C978E]">{ownedClothing[safeClothingIndex].category}</div>
              <h3 className="font-display text-[clamp(0.9rem,4.4vw,1.125rem)] font-bold text-[#F4F1EA] leading-snug whitespace-nowrap">{ownedClothing[safeClothingIndex].name}</h3>
            </div>
            <div className="rounded-lg border border-white/8 bg-[#17171D] divide-y divide-white/8 text-xs">
              {ownedClothing[safeClothingIndex].price !== undefined && (
                <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <span className="text-[#9C978E]">Preço</span>
                  <span className="font-mono-num font-bold text-emerald-400 whitespace-nowrap">{formatCurrency(ownedClothing[safeClothingIndex].price as number)}</span>
                </div>
              )}
              {ownedClothing[safeClothingIndex].reputationBonus > 0 && (
                <div className="flex items-center justify-between gap-3 px-3 py-2.5" data-testid="patrimonio-clothing-reputation-row">
                  <span className="text-[#9C978E]">Reputação enquanto vestir</span>
                  <span className="font-mono-num font-bold text-[#D4AF37] whitespace-nowrap">+{ownedClothing[safeClothingIndex].reputationBonus}</span>
                </div>
              )}
              <div className="flex items-center justify-between gap-3 px-3 py-2.5">
                <span className="text-[#9C978E]">Situação</span>
                <span className="font-semibold text-[#F4F1EA] whitespace-nowrap">
                  {currentAvatar.outfit === ownedClothing[safeClothingIndex].outfitId ? 'Vestindo agora' : 'No guarda-roupa'}
                </span>
              </div>
            </div>
            <div className="text-center">
              <button type="button" data-testid="patrimonio-equip-clothing-btn"
                disabled={imprisoned || currentAvatar.outfit === ownedClothing[safeClothingIndex].outfitId}
                onClick={() => onFinanceAction({ type: 'equip_clothing', outfitId: ownedClothing[safeClothingIndex].outfitId })}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] disabled:opacity-50 text-[#09090B] text-xs font-bold cursor-pointer">
                <Shirt className="w-4 h-4 shrink-0" />
                <span>{currentAvatar.outfit === ownedClothing[safeClothingIndex].outfitId ? 'Traje Equipado' : 'Vestir'}</span>
              </button>
            </div>
          </div>
        </section>
      ))}

      {/* Modal Transferir Veículo de Garagem */}
      {transferringVehicle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="transfer-garage-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[#D4AF37]/40 bg-[#141418] p-4 shadow-2xl space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <h3
                  id="transfer-garage-title"
                  className="font-display text-base sm:text-lg font-bold text-[#F4F1EA] flex items-center gap-2"
                >
                  <ArrowRightLeft className="w-4 h-4 text-[#D4AF37] shrink-0" />
                  <span>Transferir de Garagem</span>
                </h3>
                <p className="text-xs text-[#C5C0B8] leading-relaxed">
                  Selecione o imóvel de destino para estacionar{' '}
                  <strong className="text-[#D4AF37]">{transferringVehicle.name}</strong>.
                </p>
              </div>
              <button
                type="button"
                aria-label="Fechar janela"
                onClick={() => setTransferringVehicle(null)}
                className="text-[#9C978E] hover:text-[#F4F1EA] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {finances.properties
                .filter((p) => p.id !== transferringVehicle.garagePropertyId)
                .map((prop) => {
                  const used = getPropertyGarageOccupancy(state, prop.id);
                  const cap = prop.garageCapacity || 1;
                  const full = used >= cap;
                  const isRented = Boolean(prop.forRent);
                  const blocked = full || isRented;
                  return (
                    <button
                      key={prop.id}
                      type="button"
                      disabled={blocked}
                      onClick={() => {
                        onFinanceAction({
                          type: 'move_vehicle_garage',
                          vehicleId: transferringVehicle.id,
                          targetPropertyId: prop.id,
                        });
                        setTransferringVehicle(null);
                      }}
                      className={`w-full text-left p-2.5 sm:p-3 rounded-lg border flex items-center justify-between gap-3 transition-colors ${
                        blocked
                          ? 'border-white/5 bg-[#121216] opacity-50 cursor-not-allowed'
                          : 'border-white/12 bg-[#1A1A22] hover:border-[#D4AF37] cursor-pointer'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-20 h-14 rounded-md overflow-hidden border border-white/10 bg-[#101015] shrink-0">
                          <HouseIllustration
                            variantId={prop.variantId}
                            condition={prop.condition}
                            name={prop.name}
                            image={prop.image}
                            className="w-full h-full rounded-none border-0"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-[#F4F1EA] break-words">
                            {prop.name}
                          </div>
                          <div className="text-[11px] text-[#A6A199]">
                            {prop.type.replace(/\s*\(Anos\s+\d{4}\)/gi, '')}
                            {isRented ? ' · Alugada' : ''}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`font-mono-num text-xs font-semibold whitespace-nowrap shrink-0 ${
                          isRented ? 'text-amber-300' : full ? 'text-red-400' : 'text-emerald-400'
                        }`}
                      >
                        {isRented ? 'Alugada' : full ? `Lotada (${used}/${cap})` : `${used}/${cap} vagas`}
                      </span>
                    </button>
                  );
                })}
            </div>

            <button
              type="button"
              onClick={() => setTransferringVehicle(null)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg border border-white/15 bg-[#1B1B22] hover:bg-[#24242D] text-xs font-semibold text-[#F4F1EA] cursor-pointer"
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>Cancelar</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
