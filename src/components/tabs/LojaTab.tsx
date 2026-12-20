import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bike,
  Building,
  Car,
  Check,
  Home,
  Lock,
  Shirt,
  ShoppingBag,
  UserCheck,
  Warehouse,
  X,
} from 'lucide-react';
import {
  CLOTHING_CATALOG,
  CLOTHING_STORES,
  DEFAULT_AVATAR,
  LARANJA_EXTERNAL_NAMES,
  MOTORCYCLE_SHOP,
  NOMINEE_FEE_RATE,
  PROPERTY_CATALOG,
  REAL_ESTATE_AGENCIES,
  VEHICLE_CATALOG,
  VEHICLE_DEALERSHIPS,
} from '../../game/constants';
import {
  formatCurrency,
  getPropertyGarageOccupancy,
  getTotalGarageStats,
} from '../../game/engine';
import {
  getPropertyPurchaseQualityGains,
  getVehiclePurchaseQualityGains,
} from '../../game/systems';
import {
  AgencyTierId,
  AvatarOutfit,
  ClothingStoreTierId,
  DealershipTierId,
  GameState,
} from '../../game/types';
import { AvatarPortrait } from '../AvatarPortrait';
import { HouseIllustration } from '../HouseIllustration';
import { StoreIllustration, StoreVisualId } from '../StoreIllustration';
import { VehicleIllustration } from '../VehicleIllustration';

interface LojaTabProps {
  state: GameState;
  onGoToPatrimonio?: () => void;
  onFinanceAction: (
    action:
      | { type: 'buy_property'; propertyIndex: number; nomineeName?: string }
      | { type: 'buy_vehicle'; vehicleIndex: number; garagePropertyId?: string }
      | { type: 'buy_clothing'; clothingId: string }
      | { type: 'equip_clothing'; outfitId: AvatarOutfit }
  ) => void;
}

export const LojaTab: React.FC<LojaTabProps> = ({ state, onGoToPatrimonio, onFinanceAction }) => {
  const [subTab, setSubTab] = useState<'imobiliario' | 'carros' | 'motos' | 'roupas'>(
    state.character.age < 18 ? 'roupas' : 'imobiliario'
  );
  const [selectedAgency, setSelectedAgency] = useState<AgencyTierId>('popular');
  const [selectedDealer, setSelectedDealer] = useState<Exclude<DealershipTierId, 'motos'>>('popular');
  const [selectedClothingStore, setSelectedClothingStore] = useState<ClothingStoreTierId>('economica');
  const [garagePickerVehicleIdx, setGaragePickerVehicleIdx] = useState<number | null>(null);
  const [laranjaPropIdx, setLaranjaPropIdx] = useState<number | null>(null);
  const [selectedNominee, setSelectedNominee] = useState<string>('');

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
  }, [subTab]);

  const { finances, police, character } = state;
  const imprisoned = police.imprisoned;
  const fugitive = Boolean(police.fugitive);
  const garageStats = getTotalGarageStats(state);
  const currentAvatar = character.avatar || DEFAULT_AVATAR;
  const ownedOutfits: AvatarOutfit[] = state.ownedOutfits?.length
    ? state.ownedOutfits
    : [currentAvatar.outfit || 'terno'];
  const activeClothingStore =
    CLOTHING_STORES.find((s) => s.id === selectedClothingStore) || CLOTHING_STORES[0];
  const storeClothingItems = CLOTHING_CATALOG.filter((item) => item.storeId === selectedClothingStore);

  const trustedNpcs = state.relationships.filter((r) => r.alive && r.relation >= 50);
  const nomineeOptions: Array<{ name: string; tag: string }> = [
    ...trustedNpcs.map((p) => ({ name: p.name, tag: `${p.role} · Relação ${p.relation}` })),
    ...LARANJA_EXTERNAL_NAMES.map((n) => ({ name: n, tag: 'Laranja Externo (+12%)' })),
  ];

  const activeAgency =
    REAL_ESTATE_AGENCIES.find((a) => a.id === selectedAgency) || REAL_ESTATE_AGENCIES[0];
  const activeDealer =
    VEHICLE_DEALERSHIPS.find((d) => d.id === selectedDealer) || VEHICLE_DEALERSHIPS[0];

  const getUniqueAgencyProperties = (agencyId: AgencyTierId) => {
    const sorted = PROPERTY_CATALOG.map((prop, catalogIdx) => ({ prop, catalogIdx }))
      .filter(({ prop }) => prop.agencyId === agencyId)
      .sort((a, b) => a.prop.value - b.prop.value);
    const seenImages = new Set<string>();
    return sorted.filter(({ prop }) => {
      if (seenImages.has(prop.image)) return false;
      seenImages.add(prop.image);
      return true;
    });
  };

  const agencyProperties = getUniqueAgencyProperties(selectedAgency);

  // Cars only in Lojas de Carros — deduplicated by unique image so every vehicle has its own individual photo
  const getUniqueDealerCars = (dealerId: Exclude<DealershipTierId, 'motos'>) => {
    const sorted = VEHICLE_CATALOG.map((veh, catalogIdx) => ({ veh, catalogIdx }))
      .filter(({ veh }) => veh.vehicleKind === 'carro' && veh.dealerId === dealerId)
      .sort((a, b) => a.veh.value - b.veh.value);
    const seenImages = new Set<string>();
    return sorted.filter(({ veh }) => {
      if (seenImages.has(veh.image)) return false;
      seenImages.add(veh.image);
      return true;
    });
  };

  const dealerVisibleCars = getUniqueDealerCars(selectedDealer);

  // Motorcycles only in Loja de Motos — deduplicated by unique image so every motorcycle has its own individual photo
  const visibleMotos = (() => {
    const sorted = VEHICLE_CATALOG.map((veh, catalogIdx) => ({ veh, catalogIdx }))
      .filter(({ veh }) => veh.vehicleKind === 'moto')
      .sort((a, b) => a.veh.value - b.veh.value);
    const seenImages = new Set<string>();
    return sorted.filter(({ veh }) => {
      if (seenImages.has(veh.image)) return false;
      seenImages.add(veh.image);
      return true;
    });
  })();

  const handleRequestBuyProperty = (catalogIdx: number) => {
    if (fugitive) {
      setSelectedNominee(nomineeOptions[0]?.name || LARANJA_EXTERNAL_NAMES[0]);
      setLaranjaPropIdx(catalogIdx);
      return;
    }
    onFinanceAction({ type: 'buy_property', propertyIndex: catalogIdx });
  };

  const handleRequestBuyVehicle = (catalogIdx: number) => {
    // If blocked (fugitive, no house, or full garages), let engine report exact reason cleanly
    if (fugitive || finances.properties.length === 0 || garageStats.freeSlots <= 0) {
      onFinanceAction({ type: 'buy_vehicle', vehicleIndex: catalogIdx });
      return;
    }
    setGaragePickerVehicleIdx(catalogIdx);
  };

  const renderGarageStatusBanner = () => (
    <div
      data-testid="garage-status-banner"
      className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs ${
        finances.properties.length === 0
          ? 'border-amber-600/50 bg-[#1E170F] text-amber-100'
          : garageStats.freeSlots === 0
          ? 'border-red-700/50 bg-[#211215] text-red-100'
          : 'border-white/10 bg-[#121216] text-[#D6D2CA]'
      }`}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Warehouse className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          {finances.properties.length === 0 ? (
            <>
              <strong>Sem casa, sem garagem:</strong> Você precisa comprar pelo menos um imóvel no{' '}
              <strong>Mercado Imobiliário</strong> para ter garagem e guardar veículos.
            </>
          ) : garageStats.freeSlots === 0 ? (
            <>
              <strong>Garagens Lotadas ({garageStats.usedSlots}/{garageStats.totalSlots} vagas):</strong>{' '}
              Compre outra propriedade ou gerencie sua frota em <strong>Patrimônio</strong>.
            </>
          ) : (
            <>
              <strong>Vagas de Garagem Disponíveis:</strong> Você possui{' '}
              <strong className="font-mono-num text-[#D4AF37]">
                {garageStats.freeSlots} vaga(s) livre(s)
              </strong>{' '}
              ({garageStats.usedSlots}/{garageStats.totalSlots} ocupadas em {finances.properties.length} imóvel(is)).
            </>
          )}
        </div>
      </div>

      {finances.properties.length === 0 ? (
        <button
          type="button"
          onClick={() => setSubTab('imobiliario')}
          className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] font-semibold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Building className="w-3.5 h-3.5 shrink-0" />
          <span>Ir ao Mercado Imobiliário</span>
        </button>
      ) : (
        onGoToPatrimonio && (
          <button
            type="button"
            onClick={onGoToPatrimonio}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4AF37]/45 bg-[#1B1810] hover:bg-[#252016] text-[#D4AF37] font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Home className="w-3.5 h-3.5 shrink-0" />
            Ver Patrimônio
          </button>
        )
      )}
    </div>
  );

  const selectedGarageVehicle =
    garagePickerVehicleIdx !== null ? VEHICLE_CATALOG[garagePickerVehicleIdx] : null;
  const selectedLaranjaProperty =
    laranjaPropIdx !== null ? PROPERTY_CATALOG[laranjaPropIdx] : null;

  return (
    <div className="space-y-6">
      {imprisoned && (
        <div className="flex items-start gap-3 rounded-xl border border-[#991B1B]/60 bg-[#231115] p-4 text-xs sm:text-sm text-red-100">
          <Lock className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <strong>Loja Bloqueada na Prisão:</strong> Enquanto estiver preso, não é possível comprar, vender, reformar ou alugar imóveis, veículos ou trajes.
          </div>
        </div>
      )}

      {!imprisoned && fugitive && (
        <div className="flex items-start gap-3 rounded-xl border border-red-700/60 bg-[#231014] p-4 text-xs sm:text-sm text-red-100">
          <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
          <div>
            <strong>Foragido (200%):</strong> A compra de carros e motos está bloqueada. Para comprar imóveis, é obrigatório registrar no nome de uma <strong>pessoa Laranja</strong> (+{Math.round(NOMINEE_FEE_RATE * 100)}%).
          </div>
        </div>
      )}

      {/* Responsive Sub-navigation: 4 sections including Loja de Roupas */}
      <div
        data-testid="loja-subtabs"
        className="flex flex-wrap sm:grid sm:grid-cols-4 gap-1.5 p-1 bg-[#141418] border border-white/8 rounded-lg"
      >
        <button
          type="button"
          data-testid="loja-tab-imobiliario"
          disabled={character.age < 18}
          onClick={() => setSubTab('imobiliario')}
          className={`flex-1 min-w-fit inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-[clamp(0.72rem,2.4vw,0.82rem)] leading-tight font-medium rounded-md transition-colors text-center ${
            character.age < 18
              ? 'text-[#6F6B64] opacity-55 cursor-not-allowed'
              : subTab === 'imobiliario'
              ? 'bg-[#991B1B] text-[#F4F1EA] cursor-pointer'
              : 'text-[#A6A199] hover:text-[#F4F1EA] cursor-pointer'
          }`}
        >
          {character.age < 18 ? (
            <Lock className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Building className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          )}
          <span>Mercado Imobiliário{character.age < 18 ? ' (A partir de 18 anos)' : ''}</span>
        </button>

        <button
          type="button"
          data-testid="loja-tab-carros"
          disabled={character.age < 18}
          onClick={() => setSubTab('carros')}
          className={`flex-1 min-w-fit inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-[clamp(0.72rem,2.4vw,0.82rem)] leading-tight font-medium rounded-md transition-colors text-center ${
            character.age < 18
              ? 'text-[#6F6B64] opacity-55 cursor-not-allowed'
              : subTab === 'carros'
              ? 'bg-[#991B1B] text-[#F4F1EA] cursor-pointer'
              : 'text-[#A6A199] hover:text-[#F4F1EA] cursor-pointer'
          }`}
        >
          {character.age < 18 ? (
            <Lock className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Car className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          )}
          <span>Lojas de Carros{character.age < 18 ? ' (A partir de 18 anos)' : ''}</span>
        </button>

        <button
          type="button"
          data-testid="loja-tab-motos"
          disabled={character.age < 18}
          onClick={() => setSubTab('motos')}
          className={`flex-1 min-w-fit inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-[clamp(0.72rem,2.4vw,0.82rem)] leading-tight font-medium rounded-md transition-colors text-center ${
            character.age < 18
              ? 'text-[#6F6B64] opacity-55 cursor-not-allowed'
              : subTab === 'motos'
              ? 'bg-[#991B1B] text-[#F4F1EA] cursor-pointer'
              : 'text-[#A6A199] hover:text-[#F4F1EA] cursor-pointer'
          }`}
        >
          {character.age < 18 ? (
            <Lock className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Bike className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          )}
          <span>Loja de Motos{character.age < 18 ? ' (A partir de 18 anos)' : ''}</span>
        </button>

        <button
          type="button"
          data-testid="loja-tab-roupas"
          onClick={() => setSubTab('roupas')}
          className={`flex-1 min-w-fit inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-[clamp(0.72rem,2.4vw,0.82rem)] leading-tight font-medium rounded-md transition-colors cursor-pointer text-center ${
            subTab === 'roupas'
              ? 'bg-[#991B1B] text-[#F4F1EA]'
              : 'text-[#A6A199] hover:text-[#F4F1EA]'
          }`}
        >
          <Shirt className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
          <span>Loja de Roupas</span>
        </button>
      </div>

      {/* MERCADO IMOBILIÁRIO (Somente compras) */}
      {subTab === 'imobiliario' && (
        <div className="space-y-5">
          {finances.properties.length > 0 && onGoToPatrimonio && (
            <div className="rounded-xl border border-white/10 bg-[#121216] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#D6D2CA]">
              <div className="flex items-center gap-2.5 min-w-0">
                <Home className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <span>
                  Você possui <strong className="font-mono-num text-[#F4F1EA]">{finances.properties.length} imóvel(is)</strong> e{' '}
                  <strong className="font-mono-num text-[#D4AF37]">{finances.vehicles.length} veículo(s)</strong> no seu Patrimônio.
                </span>
              </div>
              <button
                type="button"
                onClick={onGoToPatrimonio}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D4AF37]/45 bg-[#1B1810] hover:bg-[#252016] text-[#D4AF37] font-semibold cursor-pointer whitespace-nowrap shrink-0"
              >
                <Home className="w-3.5 h-3.5 shrink-0" />
                Gerenciar em Patrimônio
              </button>
            </div>
          )}

          <section
            data-testid="loja-agencies-section"
            className="rounded-xl border border-[#D4AF37]/25 bg-[#17171F] p-5 space-y-4 shadow-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Building className="w-5 h-5 text-[#D4AF37] shrink-0" />
                  <h2 className="font-display text-[clamp(0.95rem,3.6vw,1.15rem)] font-bold text-[#F4F1EA]">
                    Imobiliárias
                  </h2>
                </div>
                <p className="text-xs text-[#9C978E]">
                  Escolha uma imobiliária abaixo para ver os imóveis disponíveis naquela faixa.
                </p>
              </div>
            </div>

            {/* 3 Imobiliárias por nível financeiro */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {REAL_ESTATE_AGENCIES.map((agency) => {
                const active = selectedAgency === agency.id;
                const availableList = getUniqueAgencyProperties(agency.id);
                const count = availableList.length;
                const storeVisualId = `realty_${agency.id}` as StoreVisualId;
                return (
                  <button
                    key={agency.id}
                    type="button"
                    onClick={() => setSelectedAgency(agency.id)}
                    className={`text-left rounded-xl border overflow-hidden transition-colors cursor-pointer flex flex-col ${
                      active
                        ? 'border-[#D4AF37] bg-[#241E11] shadow-[0_0_16px_rgba(212,175,55,0.14)]'
                        : 'border-white/10 bg-[#111117] hover:border-white/25'
                    }`}
                  >
                    <StoreIllustration
                      storeId={storeVisualId}
                      name={agency.name}
                      className="w-full h-24 rounded-none border-0 border-b border-white/10"
                    />
                    <div className="p-3.5 space-y-1 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#D4AF37] font-semibold whitespace-nowrap">{agency.tierLabel}</span>
                        <span className="font-mono-num text-[#9C978E] whitespace-nowrap">
                          {count} {count === 1 ? 'disponível' : 'disponíveis'}
                        </span>
                      </div>
                      <div className="font-display text-sm font-bold text-[#F4F1EA] break-words flex items-center gap-1.5">
                        <Building className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                        <span>{agency.name}</span>
                      </div>
                      <div className="font-mono-num text-xs text-[#E4E0D8]">{agency.priceRange}</div>
                      <p className="text-[11px] text-[#9C978E] leading-snug">{agency.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section
            data-testid="loja-properties-section"
            className="rounded-xl border border-white/12 bg-[#0D0D12] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/8">
              <div className="flex items-center gap-2 min-w-0">
                <Home className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <h3 className="font-display text-[clamp(0.95rem,3.5vw,1.12rem)] font-bold text-[#F4F1EA] leading-snug break-words">
                  Imóveis à Venda · {activeAgency.name}
                </h3>
              </div>
              <span className="text-xs text-[#D4AF37] font-medium shrink-0">
                {activeAgency.tierLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {agencyProperties.map(({ prop, catalogIdx }) => {
                const displayPrice = fugitive
                  ? Math.round(prop.value * (1 + NOMINEE_FEE_RATE))
                  : prop.value;

                return (
                  <div
                    key={prop.variantId}
                    className="group rounded-lg border border-white/10 bg-[#17171D] overflow-hidden flex flex-col justify-between transition-all"
                  >
                    <div>
                      <div className="relative h-44 w-full border-b border-white/8 bg-[#101015]">
                        <HouseIllustration
                          variantId={prop.variantId}
                          condition={100}
                          name={prop.name}
                          image={prop.image}
                          className="w-full h-full rounded-none border-0"
                        />
                      </div>
                      <div className="p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2 text-xs text-[#9C978E]">
                          <span>{prop.type.replace(/\s*·\s*Anos\s*\d{4}/i, '').replace(/\s*\(?\b(19|20)\d{2}\)?/g, '')}</span>
                          <span className="text-[#D4AF37]">{activeAgency.tierLabel}</span>
                        </div>
                        <div className="text-sm font-bold text-[#F4F1EA]">
                          {prop.name.replace(/\s*\(?\b(19|20)\d{2}\)?$/, '')}
                        </div>
                        <p className="text-[11px] text-[#A6A199] leading-snug">{prop.styleDesc}</p>
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] font-mono-num pt-0.5">
                          <span className="inline-flex items-center gap-1.5 text-[#E4E0D8]">
                            <Warehouse className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                            Garagem: {prop.garageCapacity} {prop.garageCapacity === 1 ? 'vaga' : 'vagas'}
                          </span>
                          {(() => {
                            const q = getPropertyPurchaseQualityGains(prop.value);
                            return (
                              <span className="text-emerald-400 font-semibold">
                                +{q.saudeGain} Saúde · <span className="text-sky-400">+{q.felicidadeGain} Felicidade</span>
                              </span>
                            );
                          })()}
                        </div>
                        <div className="font-mono-num text-sm text-[#D4AF37] font-semibold pt-0.5">
                          {formatCurrency(displayPrice)}
                          {fugitive && <span className="text-[10px] text-amber-300 ml-1">(com Laranja)</span>}
                        </div>
                        <div className="text-xs text-[#A6A199]">
                          Aluguel potencial:{' '}
                          <span className="font-mono-num text-emerald-400 font-semibold">
                            +{formatCurrency(prop.annualRentIncome)}/ano
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="px-4 pb-4">
                      <button
                        type="button"
                        disabled={imprisoned}
                        onClick={() => handleRequestBuyProperty(catalogIdx)}
                        className={`w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold ${
                          imprisoned
                            ? 'bg-[#22222A] text-[#9C978E] cursor-not-allowed'
                            : 'bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] cursor-pointer'
                        }`}
                      >
                        {imprisoned ? (
                          <Lock className="w-3.5 h-3.5 shrink-0" />
                        ) : fugitive ? (
                          <UserCheck className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>
                          {imprisoned
                            ? 'Bloqueado na Prisão'
                            : fugitive
                            ? 'Comprar com Laranja'
                            : 'Comprar Propriedade'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* LOJAS DE CARROS (Somente compras de carros) */}
      {subTab === 'carros' && (
        <div className="space-y-5">
          {renderGarageStatusBanner()}

          <section
            data-testid="loja-dealers-section"
            className="rounded-xl border border-[#D4AF37]/25 bg-[#17171F] p-5 space-y-4 shadow-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Car className="w-5 h-5 text-[#D4AF37] shrink-0" />
                  <h2 className="font-display text-[clamp(0.95rem,3.6vw,1.15rem)] font-bold text-[#F4F1EA]">
                    Concessionárias de Carros
                  </h2>
                </div>
                <p className="text-xs text-[#9C978E]">
                  Selecione uma concessionária para explorar os modelos clássicos disponíveis.
                </p>
              </div>
              <span className="font-mono-num text-xs text-[#D4AF37] shrink-0 whitespace-nowrap">
                Clássicos
              </span>
            </div>

            {/* 3 Concessionárias de Carros */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {VEHICLE_DEALERSHIPS.map((dealer) => {
                const active = selectedDealer === dealer.id;
                const availableList = getUniqueDealerCars(dealer.id as Exclude<DealershipTierId, 'motos'>);
                const storeVisualId = `cars_${dealer.id}` as StoreVisualId;
                return (
                  <button
                    key={dealer.id}
                    type="button"
                    onClick={() => setSelectedDealer(dealer.id as Exclude<DealershipTierId, 'motos'>)}
                    className={`text-left rounded-xl border overflow-hidden transition-colors cursor-pointer flex flex-col ${
                      active
                        ? 'border-[#D4AF37] bg-[#241E11] shadow-[0_0_16px_rgba(212,175,55,0.14)]'
                        : 'border-white/10 bg-[#111117] hover:border-white/25'
                    }`}
                  >
                    <StoreIllustration
                      storeId={storeVisualId}
                      name={dealer.name}
                      className="w-full h-24 rounded-none border-0 border-b border-white/10"
                    />
                    <div className="p-3.5 space-y-1 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#D4AF37] font-semibold whitespace-nowrap">{dealer.tierLabel}</span>
                        <span className="font-mono-num text-[#9C978E] whitespace-nowrap">
                          {availableList.length} disponíveis
                        </span>
                      </div>
                      <div className="font-display text-sm font-bold text-[#F4F1EA] break-words flex items-center gap-1.5">
                        <Car className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                        <span>{dealer.name}</span>
                      </div>
                      <div className="font-mono-num text-xs text-[#E4E0D8]">{dealer.priceRange}</div>
                      <p className="text-[11px] text-[#9C978E] leading-snug">{dealer.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section
            data-testid="loja-cars-section"
            className="rounded-xl border border-white/12 bg-[#0D0D12] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/8">
              <div className="flex items-center gap-2 min-w-0">
                <Car className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <h3 className="font-display text-[clamp(0.95rem,3.5vw,1.12rem)] font-bold text-[#F4F1EA] leading-snug break-words">
                  Veículos à Venda · {activeDealer.name}
                </h3>
              </div>
              <span className="text-xs text-[#D4AF37] font-medium shrink-0">
                {activeDealer.tierLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {dealerVisibleCars.map(({ veh, catalogIdx }) => (
                <div
                  key={veh.variantId}
                  className="group rounded-lg border border-white/10 bg-[#17171D] overflow-hidden flex flex-col justify-between transition-all"
                >
                  <div>
                    <div className="relative h-40 w-full border-b border-white/8 bg-[#101015]">
                      <VehicleIllustration
                        variantId={veh.variantId}
                        condition={100}
                        name={veh.name}
                        image={veh.image}
                      />
                    </div>
                    <div className="p-3.5 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#9C978E]">
                        <span>{veh.category}</span>
                        <span className="text-[#D4AF37] font-semibold">Clássico</span>
                      </div>
                      <div className="text-sm font-bold text-[#F4F1EA] leading-snug">{veh.name}</div>
                      <div className="font-mono-num text-sm text-[#D4AF37] font-semibold pt-0.5">
                        {formatCurrency(veh.value)}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#A6A199]">
                        <span>
                          Manutenção:{' '}
                          <span className="font-mono-num text-red-400">
                            -{formatCurrency(veh.annualUpkeep)}/ano
                          </span>
                        </span>
                        <span>· 1 vaga</span>
                        {(() => {
                          const q = getVehiclePurchaseQualityGains(veh.value);
                          return (
                            <span className="font-mono-num text-emerald-400 font-semibold">
                              · +{q.saudeGain} Saúde · <span className="text-sky-400">+{q.felicidadeGain} Felicidade</span>
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                  <div className="px-3.5 pb-3.5">
                    <button
                      type="button"
                      disabled={imprisoned}
                      onClick={() => handleRequestBuyVehicle(catalogIdx)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold ${
                        imprisoned
                          ? 'bg-[#22222A] text-[#9C978E] cursor-not-allowed'
                          : 'bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] cursor-pointer'
                      }`}
                    >
                      {imprisoned ? (
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{imprisoned ? 'Bloqueado' : 'Comprar Carro'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* LOJA DE MOTOS (Somente compras de motos) */}
      {subTab === 'motos' && (
        <div className="space-y-5">
          {renderGarageStatusBanner()}

          <section className="rounded-xl border border-white/10 bg-[#121216] overflow-hidden space-y-4">
            <StoreIllustration
              storeId="motos"
              name={MOTORCYCLE_SHOP.name}
              className="w-full h-28 sm:h-32 rounded-none border-0 border-b border-white/10"
            />
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 sm:px-5 pb-4 border-b border-white/10">
              <div className="min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Bike className="w-5 h-5 text-[#D4AF37] shrink-0" />
                  <h2 className="font-display text-[clamp(0.95rem,3.6vw,1.15rem)] font-bold text-[#F4F1EA] leading-snug break-words">
                    {MOTORCYCLE_SHOP.name}
                  </h2>
                </div>
                <p className="text-xs text-[#C5C0B8] mt-0.5">{MOTORCYCLE_SHOP.description}</p>
              </div>
              <span className="font-mono-num text-xs text-[#D4AF37] font-semibold shrink-0">
                {MOTORCYCLE_SHOP.priceRange}
              </span>
            </div>

            <div className="px-5 pb-5">

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleMotos.map(({ veh, catalogIdx }) => (
                <div
                  key={veh.variantId}
                  className="group rounded-lg border border-white/10 bg-[#17171D] overflow-hidden flex flex-col justify-between transition-all"
                >
                  <div>
                    <div className="relative h-44 w-full border-b border-white/8 bg-[#101015]">
                      <VehicleIllustration
                        variantId={veh.variantId}
                        condition={100}
                        name={veh.name}
                        image={veh.image}
                      />
                    </div>
                    <div className="p-3.5 space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-[#9C978E]">
                        <span>{veh.category}</span>
                        <span className="text-[#D4AF37] font-semibold">Clássica</span>
                      </div>
                      <div className="text-sm font-bold text-[#F4F1EA] leading-snug">{veh.name}</div>
                      <div className="font-mono-num text-sm text-[#D4AF37] font-semibold pt-0.5">
                        {formatCurrency(veh.value)}
                      </div>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#A6A199]">
                        <span>
                          Manutenção:{' '}
                          <span className="font-mono-num text-red-400">
                            -{formatCurrency(veh.annualUpkeep)}/ano
                          </span>
                        </span>
                        <span>· 1 vaga</span>
                        {(() => {
                          const q = getVehiclePurchaseQualityGains(veh.value);
                          return (
                            <span className="font-mono-num text-emerald-400 font-semibold">
                              · +{q.saudeGain} Saúde · <span className="text-sky-400">+{q.felicidadeGain} Felicidade</span>
                            </span>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                  <div className="px-3.5 pb-3.5">
                    <button
                      type="button"
                      disabled={imprisoned}
                      onClick={() => handleRequestBuyVehicle(catalogIdx)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold ${
                        imprisoned
                          ? 'bg-[#22222A] text-[#9C978E] cursor-not-allowed'
                          : 'bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] cursor-pointer'
                      }`}
                    >
                      {imprisoned ? (
                        <Lock className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                      )}
                      <span>{imprisoned ? 'Bloqueado' : 'Comprar Moto'}</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
            </div>
          </section>
        </div>
      )}

      {/* LOJA DE ROUPAS (3 Lojas de Condições Econômicas Diferentes) */}
      {subTab === 'roupas' && (
        <div data-testid="loja-roupas-section" className="space-y-5">
          {/* Guarda-Roupa & Prévia do Personagem */}
          <div className="rounded-xl border border-[#D4AF37]/30 bg-[#141310] p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <AvatarPortrait
                avatar={currentAvatar}
                age={Math.max(17, character.age)}
                gender={currentAvatar.gender || 'M'}
                imprisoned={imprisoned}
                size={92}
              />
              <div className="space-y-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md border border-[#D4AF37]/35 bg-[#221D11] text-[11px] font-semibold text-[#D4AF37]">
                  <Shirt className="w-3.5 h-3.5" />
                  <span>Guarda-Roupa Pessoal ({ownedOutfits.length} traje(s))</span>
                </div>
                <h3 className="font-display text-base font-bold text-[#F4F1EA]">
                  {character.firstName} {character.lastName}
                </h3>
                <p className="text-xs text-[#A6A199]">
                  Traje em uso:{' '}
                  <strong className="text-[#D4AF37]">
                    {CLOTHING_CATALOG.find((c) => c.outfitId === currentAvatar.outfit)?.name ||
                      'Terno Clássico'}
                  </strong>
                </p>
              </div>
            </div>
            <div className="text-xs text-[#C5C0B8] sm:text-right">
              <div>Saldo disponível</div>
              <div className="font-mono-num text-base font-bold text-[#D4AF37]">
                {formatCurrency(finances.cash)}
              </div>
            </div>
          </div>

          {/* Seletor das 3 Lojas de Roupas por Condição Econômica */}
          <section
            data-testid="clothing-stores-selector"
            className="rounded-xl border border-[#D4AF37]/25 bg-[#17171F] p-5 space-y-4 shadow-md"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                  <Shirt className="w-5 h-5 text-[#D4AF37] shrink-0" />
                  <h2 className="font-display text-[clamp(0.95rem,3.6vw,1.15rem)] font-bold text-[#F4F1EA]">
                    Lojas de Roupas & Alfaiatarias
                  </h2>
                </div>
                <p className="text-xs text-[#9C978E]">
                  Escolha entre lojas de condições econômicas populares, intermediárias ou de alta costura.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {CLOTHING_STORES.map((store) => {
                const active = selectedClothingStore === store.id;
                const storeItems = CLOTHING_CATALOG.filter((c) => c.storeId === store.id);
                const ownedInStore = storeItems.filter((c) => ownedOutfits.includes(c.outfitId)).length;
                const storeVisualId = `clothing_${store.id}` as StoreVisualId;
                return (
                  <button
                    key={store.id}
                    type="button"
                    data-testid={`clothing-store-${store.id}`}
                    onClick={() => setSelectedClothingStore(store.id)}
                    className={`text-left rounded-xl border overflow-hidden transition-colors cursor-pointer flex flex-col ${
                      active
                        ? 'border-[#D4AF37] bg-[#241E11] shadow-[0_0_16px_rgba(212,175,55,0.14)]'
                        : 'border-white/10 bg-[#111117] hover:border-white/25'
                    }`}
                  >
                    <StoreIllustration
                      storeId={storeVisualId}
                      name={store.name}
                      className="w-full h-24 rounded-none border-0 border-b border-white/10"
                    />
                    <div className="p-3.5 space-y-1 flex-1">
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#D4AF37] font-semibold">{store.tierLabel}</span>
                        <span className="font-mono-num text-[#9C978E] whitespace-nowrap">
                          {ownedInStore}/{storeItems.length} no armário
                        </span>
                      </div>
                      <div className="font-display text-sm font-bold text-[#F4F1EA] flex items-center gap-1.5">
                        <Shirt className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                        <span>{store.name}</span>
                      </div>
                      <div className="font-mono-num text-xs text-[#E4E0D8]">{store.economicCondition}</div>
                      <p className="text-[11px] text-[#9C978E] leading-snug">{store.tagline}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Catálogo de Vestimentas da Loja Selecionada */}
          <section
            data-testid="clothing-catalog-grid"
            className="rounded-xl border border-white/12 bg-[#0D0D12] p-5 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/8">
              <div className="flex items-center gap-2 min-w-0">
                <Shirt className="w-4 h-4 text-[#D4AF37] shrink-0" />
                <h3 className="font-display text-[clamp(0.95rem,3.5vw,1.12rem)] font-bold text-[#F4F1EA]">
                  Vitrine · {activeClothingStore.name}
                </h3>
              </div>
              <span className="text-xs text-[#D4AF37] font-medium">
                {activeClothingStore.tierLabel}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {storeClothingItems.map((item) => {
                const isOwned = ownedOutfits.includes(item.outfitId);
                const isEquipped = currentAvatar.outfit === item.outfitId;
                return (
                  <div
                    key={item.id}
                    data-testid={`clothing-item-${item.id}`}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-all ${
                      isEquipped
                        ? 'border-[#D4AF37] bg-gradient-to-b from-[#251E10] to-[#17171D] shadow-[0_0_20px_rgba(212,175,55,0.18)]'
                        : isOwned
                        ? 'border-emerald-500/40 bg-[#141A17]'
                        : 'border-white/10 bg-[#17171D]'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#9C978E] font-medium">
                          {activeClothingStore.tierLabel}
                        </span>
                        {isEquipped ? (
                          <span className="px-2 py-0.5 rounded bg-[#D4AF37] text-[#09090B] text-[10px] font-bold">
                            Vestindo Agora
                          </span>
                        ) : isOwned ? (
                          <span className="px-2 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[10px] font-semibold">
                            No Guarda-Roupa
                          </span>
                        ) : null}
                      </div>

                      <div className="flex justify-center py-2 rounded-lg bg-[#101015] border border-white/8">
                        <AvatarPortrait
                          avatar={{ ...currentAvatar, outfit: item.outfitId }}
                          age={Math.max(17, character.age)}
                          gender={currentAvatar.gender || 'M'}
                          imprisoned={false}
                          size={108}
                        />
                      </div>

                      <div className="space-y-1">
                        <div className="text-sm font-bold text-[#F4F1EA]">{item.name}</div>
                        <p className="text-[11px] text-[#A6A199] leading-snug">{item.styleDesc}</p>
                        <div className="flex items-center justify-between pt-1">
                          <span className="font-mono-num text-sm font-bold text-[#D4AF37]">
                            {formatCurrency(item.price)}
                          </span>
                          <span className="text-[11px] text-emerald-400 font-mono-num">
                            +{item.repBonus} Reputação · +{item.happinessBonus} Felicidade
                          </span>
                        </div>
                      </div>
                    </div>

                    {isEquipped ? (
                      <button
                        type="button"
                        disabled
                        className="w-full py-2 rounded-lg bg-[#252118] border border-[#D4AF37]/40 text-xs font-semibold text-[#D4AF37] cursor-default inline-flex items-center justify-center gap-1.5"
                      >
                        <Check className="w-3.5 h-3.5 shrink-0" />
                        <span>Traje Equipado</span>
                      </button>
                    ) : isOwned ? (
                      <button
                        type="button"
                        disabled={imprisoned}
                        data-testid={`equip-clothing-${item.outfitId}`}
                        onClick={() =>
                          onFinanceAction({ type: 'equip_clothing', outfitId: item.outfitId })
                        }
                        className="w-full py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-45 text-xs font-semibold text-[#F4F1EA] cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        <Shirt className="w-3.5 h-3.5 shrink-0" />
                        <span>Vestir Traje</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={imprisoned}
                        data-testid={`buy-clothing-${item.id}`}
                        onClick={() =>
                          onFinanceAction({ type: 'buy_clothing', clothingId: item.id })
                        }
                        className="w-full py-2 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-xs font-semibold text-[#F4F1EA] cursor-pointer inline-flex items-center justify-center gap-1.5"
                      >
                        <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                        <span>Comprar e Vestir</span>
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* Modal Escolher Garagem ao Comprar Veículo (com imagem da casa) */}
      {garagePickerVehicleIdx !== null && selectedGarageVehicle && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="garage-picker-title"
          data-testid="garage-picker-modal"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[#D4AF37]/40 bg-[#141418] p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="space-y-1">
              <h3
                id="garage-picker-title"
                className="font-display text-base sm:text-lg font-bold text-[#F4F1EA] flex items-center gap-2"
              >
                <Warehouse className="w-5 h-5 text-[#D4AF37] shrink-0" />
                Escolher Garagem
              </h3>
              <p className="text-xs text-[#C5C0B8] leading-relaxed">
                Selecione em qual imóvel você deseja guardar{' '}
                <strong className="text-[#D4AF37]">{selectedGarageVehicle.name}</strong> (
                {formatCurrency(selectedGarageVehicle.value)}). Cada veículo consome 1 vaga.
              </p>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {finances.properties.map((prop) => {
                const used = getPropertyGarageOccupancy(state, prop.id);
                const cap = prop.garageCapacity || 1;
                const full = used >= cap;

                return (
                  <button
                    key={prop.id}
                    type="button"
                    data-testid={`garage-option-${prop.id}`}
                    disabled={full}
                    onClick={() => {
                      const idx = garagePickerVehicleIdx;
                      setGaragePickerVehicleIdx(null);
                      onFinanceAction({
                        type: 'buy_vehicle',
                        vehicleIndex: idx,
                        garagePropertyId: prop.id,
                      });
                    }}
                    className={`w-full text-left p-2.5 sm:p-3 rounded-lg border flex items-center justify-between gap-3 transition-colors ${
                      full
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
                        <div className="text-xs font-bold text-[#F4F1EA] break-words">{prop.name}</div>
                        <div className="text-[11px] text-[#A6A199]">
                          {prop.type.replace(/\s*\(Anos\s+\d{4}\)/gi, '')} · {prop.forRent ? 'Alugada' : 'Uso Próprio'}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`font-mono-num text-xs font-semibold whitespace-nowrap shrink-0 ${
                        full ? 'text-red-400' : 'text-emerald-400'
                      }`}
                    >
                      {full ? `Lotada (${used}/${cap})` : `${used}/${cap} vagas`}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setGaragePickerVehicleIdx(null)}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-white/15 bg-[#1B1B22] hover:bg-[#24242D] text-xs font-semibold text-[#F4F1EA] cursor-pointer"
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span>Cancelar</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Escolher Pessoa Laranja (Imóvel para Foragido) */}
      {laranjaPropIdx !== null && selectedLaranjaProperty && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="laranja-prop-title"
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-[#D4AF37]/40 bg-[#141418] p-5 sm:p-6 shadow-2xl space-y-4">
            <div className="space-y-1">
              <h3
                id="laranja-prop-title"
                className="font-display text-base sm:text-lg font-bold text-[#F4F1EA]"
              >
                Escolher Pessoa Laranja
              </h3>
              <p className="text-xs text-[#C5C0B8] leading-relaxed">
                Como foragido, selecione quem receberá a escritura de{' '}
                <strong>{selectedLaranjaProperty.name}</strong>. Taxa de laranja: +12% (Total:{' '}
                <strong className="font-mono-num text-[#D4AF37]">
                  {formatCurrency(Math.round(selectedLaranjaProperty.value * (1 + NOMINEE_FEE_RATE)))}
                </strong>
                ).
              </p>
            </div>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {nomineeOptions.map((opt) => {
                const active = selectedNominee === opt.name;
                return (
                  <button
                    key={opt.name}
                    type="button"
                    onClick={() => setSelectedNominee(opt.name)}
                    className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                      active
                        ? 'border-[#D4AF37] bg-[#211C10]'
                        : 'border-white/10 bg-[#1A1A22] hover:border-white/25'
                    }`}
                  >
                    <div className="text-xs font-bold text-[#F4F1EA] flex items-center gap-1.5">
                      <UserCheck className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
                      <span>{opt.name}</span>
                    </div>
                    <div className="text-[11px] text-[#A6A199]">{opt.tag}</div>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => setLaranjaPropIdx(null)}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg border border-white/15 bg-[#1B1B22] hover:bg-[#24242D] text-xs font-semibold text-[#F4F1EA] cursor-pointer"
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span>Cancelar</span>
              </button>
              <button
                type="button"
                disabled={!selectedNominee}
                onClick={() => {
                  const idx = laranjaPropIdx;
                  setLaranjaPropIdx(null);
                  onFinanceAction({
                    type: 'buy_property',
                    propertyIndex: idx,
                    nomineeName: selectedNominee,
                  });
                }}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-xs font-semibold text-[#F4F1EA] cursor-pointer"
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>Confirmar Compra</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
