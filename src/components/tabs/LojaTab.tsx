import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Bike,
  Building,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Home,
  KeyRound,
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
  clothingReputationBonusForOutfit,
} from '../../game/constants';
import {
  formatCurrency,
  getPropertyGarageOccupancy,
  getTotalGarageStats,
  rentalCostPerRound,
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
import { playUiClick } from '../../game/sound';
import { AvatarPortrait } from '../AvatarPortrait';
import { HouseIllustration } from '../HouseIllustration';
import { VehicleIllustration } from '../VehicleIllustration';

interface LojaTabProps {
  state: GameState;
  onGoToPatrimonio?: () => void;
  onFinanceAction: (
    action:
      | { type: 'buy_property'; propertyIndex: number; nomineeName?: string }
      | { type: 'rent_property'; propertyIndex: number; nomineeName?: string }
      | { type: 'buy_vehicle'; vehicleIndex: number; garagePropertyId?: string }
      | { type: 'rent_vehicle'; vehicleIndex: number; garagePropertyId?: string }
      | { type: 'buy_clothing'; clothingId: string }
      | { type: 'equip_clothing'; outfitId: AvatarOutfit }
      | { type: 'return_rented_property'; propertyId: string }
      | { type: 'return_rented_vehicle'; vehicleId: string }
  ) => void;
}

type LojaSectionId = 'imobiliario' | 'carros' | 'motos' | 'roupas';

export const LojaTab: React.FC<LojaTabProps> = ({ state, onGoToPatrimonio, onFinanceAction }) => {
  const [subTab, setSubTab] = useState<LojaSectionId>(
    state.character.age < 18 ? 'roupas' : 'imobiliario'
  );
  // Active store inside each section (null = show ONLY the store names list)
  const [openAgency, setOpenAgency] = useState<AgencyTierId | null>(null);
  const [openDealer, setOpenDealer] = useState<Exclude<DealershipTierId, 'motos'> | null>(null);
  const [openMotoShop, setOpenMotoShop] = useState(false);
  const [openClothingStore, setOpenClothingStore] = useState<ClothingStoreTierId | null>(null);
  const [productIndex, setProductIndex] = useState(0);

  const [garagePickerVehicleIdx, setGaragePickerVehicleIdx] = useState<number | null>(null);
  const [garagePickerMode, setGaragePickerMode] = useState<'buy' | 'rent'>('buy');
  const [laranjaPropIdx, setLaranjaPropIdx] = useState<number | null>(null);
  const [selectedNominee, setSelectedNominee] = useState<string>('');

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
    setOpenAgency(null);
    setOpenDealer(null);
    setOpenMotoShop(false);
    setOpenClothingStore(null);
    setProductIndex(0);
  }, [subTab]);

  const { finances, police, character } = state;
  const imprisoned = police.imprisoned;
  const fugitive = Boolean(police.fugitive);
  const garageStats = getTotalGarageStats(state);
  const currentAvatar = character.avatar || DEFAULT_AVATAR;
  const ownedOutfits: AvatarOutfit[] = state.ownedOutfits?.length
    ? state.ownedOutfits
    : [currentAvatar.outfit || 'terno'];

  const ownUseCount = finances.properties.filter((p) => !p.forRent).length;
  const rentedCount = finances.properties.filter((p) => p.forRent).length;

  const trustedNpcs = state.relationships.filter((r) => r.alive && r.relation >= 50);
  const nomineeOptions: Array<{ name: string; tag: string }> = [
    ...trustedNpcs.map((p) => ({ name: p.name, tag: `${p.role} · Relação ${p.relation}` })),
    ...LARANJA_EXTERNAL_NAMES.map((n) => ({ name: n, tag: 'Laranja Externo (+12%)' })),
  ];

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

  const getSortedClothing = (storeId: ClothingStoreTierId) =>
    CLOTHING_CATALOG.filter((item) => item.storeId === storeId).sort((a, b) => a.price - b.price);

  const handleRequestBuyProperty = (catalogIdx: number) => {
    if (fugitive) {
      setSelectedNominee(nomineeOptions[0]?.name || LARANJA_EXTERNAL_NAMES[0]);
      setLaranjaPropIdx(catalogIdx);
      return;
    }
    onFinanceAction({ type: 'buy_property', propertyIndex: catalogIdx });
  };

  const handleRequestBuyVehicle = (catalogIdx: number) => {
    if (fugitive || finances.properties.length === 0 || garageStats.freeSlots <= 0) {
      onFinanceAction({ type: 'buy_vehicle', vehicleIndex: catalogIdx });
      return;
    }
    setGaragePickerMode('buy');
    setGaragePickerVehicleIdx(catalogIdx);
  };

  const handleRequestRentProperty = (catalogIdx: number) => {
    onFinanceAction({ type: 'rent_property', propertyIndex: catalogIdx });
  };

  const handleRequestRentVehicle = (catalogIdx: number) => {
    if (fugitive || finances.properties.length === 0 || garageStats.freeSlots <= 0) {
      onFinanceAction({ type: 'rent_vehicle', vehicleIndex: catalogIdx });
      return;
    }
    setGaragePickerMode('rent');
    setGaragePickerVehicleIdx(catalogIdx);
  };

  // Aluguel da loja: 5% do valor do item por rodada.
  const storeRentPerRound = rentalCostPerRound;

  // Botão dividido ao meio: metade Comprar, metade Alugar, cores diferentes.
  const renderBuyRentButtons = (options: {
    buyTestId: string;
    rentTestId: string;
    onBuy: () => void;
    onRent: () => void;
    disabled?: boolean;
    buyLabel?: string;
    rentLabel?: string;
  }) => (
    <div className="grid grid-cols-2 gap-0 overflow-hidden rounded-lg" data-testid="loja-buy-rent-split">
      <button
        type="button"
        disabled={imprisoned || options.disabled}
        data-testid={options.buyTestId}
        onClick={options.onBuy}
        className={`btn-tactile inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold ${
          imprisoned || options.disabled
            ? 'bg-[#22222A] text-[#9C978E] cursor-not-allowed'
            : 'bg-[#991B1B] hover:bg-[#B91C1C] text-[#F4F1EA] cursor-pointer'
        }`}
      >
        {imprisoned ? (
          <Lock className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{options.buyLabel || 'Comprar'}</span>
      </button>
      <button
        type="button"
        disabled={imprisoned || options.disabled}
        data-testid={options.rentTestId}
        onClick={options.onRent}
        className={`btn-tactile inline-flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold ${
          imprisoned || options.disabled
            ? 'bg-[#1B2220] text-[#9C978E] cursor-not-allowed'
            : 'bg-emerald-700 hover:bg-emerald-600 text-[#F4F1EA] cursor-pointer'
        }`}
      >
        {imprisoned ? (
          <Lock className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <KeyRound className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>{options.rentLabel || 'Alugar'}</span>
      </button>
    </div>
  );

  // Setas de alternar produto dentro da área da imagem, centralizadas
  // verticalmente no canto esquerdo e no canto direito da imagem.
  const renderImageArrows = (total: number, safeIdx: number) => {
    const canPrev = safeIdx > 0;
    const canNext = safeIdx < total - 1;
    const arrowClass =
      'btn-tactile absolute top-1/2 -translate-y-1/2 z-10 w-9 h-9 rounded-full border border-[#D4AF37]/60 bg-black/65 backdrop-blur-sm hover:bg-black/85 hover:border-[#D4AF37] disabled:opacity-25 disabled:cursor-not-allowed flex items-center justify-center text-[#D4AF37] cursor-pointer shadow-lg';
    return (
      <>
        <button
          type="button"
          data-testid="loja-carousel-prev"
          disabled={!canPrev}
          aria-label="Produto anterior mais barato"
          onClick={() => {
            if (!canPrev) return;
            playUiClick();
            setProductIndex((i) => Math.max(0, i - 1));
          }}
          className={`${arrowClass} left-2`}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          data-testid="loja-carousel-next"
          disabled={!canNext}
          aria-label="Próximo produto mais caro"
          onClick={() => {
            if (!canNext) return;
            playUiClick();
            setProductIndex((i) => Math.min(total - 1, i + 1));
          }}
          className={`${arrowClass} right-2`}
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </>
    );
  };

  const renderRentedReturns = () => {
    const rentedProps = finances.properties.filter((p) => p.rentedFromStore);
    const rentedVehs = finances.vehicles.filter((v) => v.rentedFromStore);
    if (!rentedProps.length && !rentedVehs.length) return null;
    return (
      <section data-testid="loja-rented-returns" className="rounded-xl border border-white/10 bg-[#121216] p-3 space-y-2">
        <h3 className="font-display text-sm font-bold text-[#F4F1EA]">Alugados da loja</h3>
        {rentedProps.map((prop) => (
          <div key={prop.id} className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#E4E0D8] min-w-0">{prop.name} · <span className="font-mono-num text-emerald-400">{formatCurrency(rentalCostPerRound(prop.value))} por rodada</span></span>
            <button type="button" disabled={imprisoned} data-testid={`return-rented-property-${prop.id}`}
              onClick={() => onFinanceAction({ type: 'return_rented_property', propertyId: prop.id })}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-[11px] font-bold text-[#F4F1EA] cursor-pointer">Devolver</button>
          </div>
        ))}
        {rentedVehs.map((veh) => (
          <div key={veh.id} className="flex items-center justify-between gap-2 text-xs">
            <span className="text-[#E4E0D8] min-w-0">{veh.name} · <span className="font-mono-num text-emerald-400">{formatCurrency(rentalCostPerRound(veh.value))} por rodada</span></span>
            <button type="button" disabled={imprisoned} data-testid={`return-rented-vehicle-${veh.id}`}
              onClick={() => onFinanceAction({ type: 'return_rented_vehicle', vehicleId: veh.id })}
              className="shrink-0 px-3 py-1.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-[11px] font-bold text-[#F4F1EA] cursor-pointer">Devolver</button>
          </div>
        ))}
      </section>
    );
  };

  const renderGarageStatusBanner = () => (
    <div
      data-testid="garage-status-banner"
      className={`rounded-lg border px-3 py-2 flex items-center justify-between gap-2 text-[11px] leading-snug ${
        finances.properties.length === 0 || ownUseCount === 0
          ? 'border-amber-600/50 bg-[#1E170F] text-amber-100'
          : garageStats.freeSlots === 0
          ? 'border-red-700/50 bg-[#211215] text-red-100'
          : 'border-white/10 bg-[#121216] text-[#D6D2CA]'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <Warehouse className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
        <div className="min-w-0">
          {finances.properties.length === 0 ? (
            <span><strong>Sem garagem:</strong> compre um imóvel primeiro.</span>
          ) : ownUseCount === 0 && rentedCount > 0 ? (
            <span><strong>Casas alugadas</strong> não recebem veículos novos.</span>
          ) : garageStats.freeSlots === 0 ? (
            <span><strong>Garagens lotadas</strong> ({garageStats.usedSlots}/{garageStats.totalSlots} vagas).</span>
          ) : (
            <span>
              <strong className="font-mono-num text-[#D4AF37]">{garageStats.freeSlots}</strong>{' '}
              {garageStats.freeSlots === 1 ? 'vaga livre' : 'vagas livres'}{' '}
              <span className="text-[#9C978E]">({garageStats.usedSlots}/{garageStats.totalSlots})</span>
            </span>
          )}
        </div>
      </div>

      {finances.properties.length === 0 ? (
        <button
          type="button"
          onClick={() => setSubTab('imobiliario')}
          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-[#D4AF37] hover:bg-[#E2BE48] text-[#09090B] text-[10.5px] font-bold cursor-pointer whitespace-nowrap shrink-0"
        >
          <Building className="w-3 h-3 shrink-0" />
          <span>Imóveis</span>
        </button>
      ) : (
        onGoToPatrimonio && (
          <button
            type="button"
            onClick={onGoToPatrimonio}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#D4AF37]/40 bg-[#1B1810] hover:bg-[#252016] text-[#D4AF37] text-[10.5px] font-semibold cursor-pointer whitespace-nowrap shrink-0"
          >
            <Home className="w-3 h-3 shrink-0" />
            <span>Patrimônio</span>
          </button>
        )
      )}
    </div>
  );

  const renderCarouselNav = (
    total: number,
    safeIdx: number,
    storeName: string,
    onBack: () => void,
    children: React.ReactNode
  ) => {
    return (
      <section className="rounded-xl border border-[#D4AF37]/30 bg-[#17171D] overflow-hidden shadow-lg">
        {/* Compact single-row header */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/10 bg-[#121218]">
          <button
            type="button"
            data-testid="loja-back-to-stores"
            onClick={() => {
              playUiClick();
              onBack();
              setProductIndex(0);
            }}
            className="btn-tactile inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-white/15 bg-[#1A1A22] hover:border-[#D4AF37]/50 text-[11px] font-semibold text-[#F4F1EA] cursor-pointer shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5 text-[#D4AF37] shrink-0" />
            <span>Lojas</span>
          </button>

          <h2 className="font-display text-xs sm:text-sm font-bold text-[#F4F1EA] text-center leading-tight min-w-0 flex-1">
            {storeName}
          </h2>

          <span
            data-testid="loja-carousel-counter"
            className="font-mono-num text-[11px] font-bold text-[#D4AF37] px-2 py-1 rounded-md border border-[#D4AF37]/30 bg-[#1E1A11] shrink-0"
          >
            {safeIdx + 1}/{total}
          </span>
        </div>

        {/* Full-bleed Product Card */}
        <div className="w-full min-w-0">{children}</div>
      </section>
    );
  };

  const selectedGarageVehicle =
    garagePickerVehicleIdx !== null ? VEHICLE_CATALOG[garagePickerVehicleIdx] : null;
  const selectedLaranjaProperty =
    laranjaPropIdx !== null ? PROPERTY_CATALOG[laranjaPropIdx] : null;

  return (
    <div className="space-y-2.5">
      {imprisoned && (
        <div className="flex items-center gap-2 rounded-lg border border-[#991B1B]/60 bg-[#231115] px-3 py-2 text-[11px] text-red-100">
          <Lock className="w-4 h-4 text-red-400 shrink-0" />
          <span><strong>Loja bloqueada na prisão.</strong></span>
        </div>
      )}

      {!imprisoned && fugitive && (
        <div className="flex items-center gap-2 rounded-lg border border-red-700/60 bg-[#231014] px-3 py-2 text-[11px] text-red-100">
          <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
          <span><strong>Foragido (200%):</strong> veículos bloqueados; imóveis exigem Laranja (+{Math.round(NOMINEE_FEE_RATE * 100)}%).</span>
        </div>
      )}

      {/* Sub-navigation */}
      <div
        data-testid="loja-subtabs"
        className="grid grid-cols-4 gap-1 p-1 bg-[#141418] border border-white/8 rounded-lg"
      >
        <button
          type="button"
          data-testid="loja-tab-imobiliario"
          disabled={character.age < 18}
          onClick={() => setSubTab('imobiliario')}
          className={`inline-flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 text-[11px] leading-tight font-medium rounded-md transition-colors text-center ${
            character.age < 18
              ? 'text-[#6F6B64] opacity-55 cursor-not-allowed'
              : subTab === 'imobiliario'
              ? 'bg-[#991B1B] text-[#F4F1EA] cursor-pointer'
              : 'text-[#A6A199] hover:text-[#F4F1EA] cursor-pointer'
          }`}
        >
          {character.age < 18 ? <Lock className="w-3.5 h-3.5 shrink-0" /> : <Building className="w-3.5 h-3.5 shrink-0" />}
          <span>Imóveis</span>
        </button>

        <button
          type="button"
          data-testid="loja-tab-carros"
          disabled={character.age < 18}
          onClick={() => setSubTab('carros')}
          className={`inline-flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 text-[11px] leading-tight font-medium rounded-md transition-colors text-center ${
            character.age < 18
              ? 'text-[#6F6B64] opacity-55 cursor-not-allowed'
              : subTab === 'carros'
              ? 'bg-[#991B1B] text-[#F4F1EA] cursor-pointer'
              : 'text-[#A6A199] hover:text-[#F4F1EA] cursor-pointer'
          }`}
        >
          {character.age < 18 ? <Lock className="w-3.5 h-3.5 shrink-0" /> : <Car className="w-3.5 h-3.5 shrink-0" />}
          <span>Carros</span>
        </button>

        <button
          type="button"
          data-testid="loja-tab-motos"
          disabled={character.age < 18}
          onClick={() => setSubTab('motos')}
          className={`inline-flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 text-[11px] leading-tight font-medium rounded-md transition-colors text-center ${
            character.age < 18
              ? 'text-[#6F6B64] opacity-55 cursor-not-allowed'
              : subTab === 'motos'
              ? 'bg-[#991B1B] text-[#F4F1EA] cursor-pointer'
              : 'text-[#A6A199] hover:text-[#F4F1EA] cursor-pointer'
          }`}
        >
          {character.age < 18 ? <Lock className="w-3.5 h-3.5 shrink-0" /> : <Bike className="w-3.5 h-3.5 shrink-0" />}
          <span>Motocicletas</span>
        </button>

        <button
          type="button"
          data-testid="loja-tab-roupas"
          onClick={() => setSubTab('roupas')}
          className={`inline-flex flex-col items-center justify-center gap-0.5 px-1.5 py-1.5 text-[11px] leading-tight font-medium rounded-md transition-colors cursor-pointer text-center ${
            subTab === 'roupas'
              ? 'bg-[#991B1B] text-[#F4F1EA]'
              : 'text-[#A6A199] hover:text-[#F4F1EA]'
          }`}
        >
          <Shirt className="w-3.5 h-3.5 shrink-0" />
          <span>Roupas</span>
        </button>
      </div>

      {renderRentedReturns()}

      {/* ==================== MERCADO IMOBILIÁRIO ==================== */}
      {subTab === 'imobiliario' && (
        <div className="space-y-2.5">
          {!openAgency ? (
            <section data-testid="loja-store-list-imobiliario" className="grid grid-cols-1 gap-2.5">
              {REAL_ESTATE_AGENCIES.map((agency) => (
                <button
                  key={agency.id}
                  type="button"
                  data-testid={`loja-agency-btn-${agency.id}`}
                  onClick={() => {
                    playUiClick();
                    setOpenAgency(agency.id);
                    setProductIndex(0);
                  }}
                  className="btn-tactile rounded-xl border border-[#D4AF37]/30 bg-[#14141C] hover:border-[#D4AF37] hover:bg-[#1E1A11] px-4 py-4 flex items-center justify-between gap-3 text-left cursor-pointer shadow-md"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Building className="w-5 h-5 text-[#D4AF37] shrink-0" />
                    <span className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                      {agency.name}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#D4AF37]/70 shrink-0" />
                </button>
              ))}
            </section>
          ) : (
            (() => {
              const activeAgency =
                REAL_ESTATE_AGENCIES.find((a) => a.id === openAgency) || REAL_ESTATE_AGENCIES[0];
              const list = getUniqueAgencyProperties(openAgency);
              const safeIdx = Math.min(productIndex, Math.max(0, list.length - 1));
              const entry = list[safeIdx];
              if (!entry) return null;
              const { prop, catalogIdx } = entry;
              const displayPrice = fugitive
                ? Math.round(prop.value * (1 + NOMINEE_FEE_RATE))
                : prop.value;
              const q = getPropertyPurchaseQualityGains(prop.value);
              const alreadyHasHouse = finances.properties.some((p) => p.variantId === prop.variantId);

              return renderCarouselNav(
                list.length,
                safeIdx,
                activeAgency.name,
                () => setOpenAgency(null),
                <div className="w-full bg-[#17171D]">
                  <div className="relative h-44 sm:h-48 w-full border-b border-white/10 bg-[#23232C]">
                    <HouseIllustration
                      variantId={prop.variantId}
                      condition={100}
                      name={prop.name}
                      image={prop.image}
                      className="w-full h-full rounded-none border-0"
                    />
                    {renderImageArrows(list.length, safeIdx)}
                  </div>
                  <div className="p-3 space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#9C978E]">
                      <span>{prop.type.replace(/\s*·\s*Anos\s*\d{4}/i, '').replace(/\s*\(?\b(19|20)\d{2}\)?/g, '')}</span>
                      <span className="text-[#D4AF37] font-semibold">{activeAgency.tierLabel}</span>
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight">
                      {prop.name.replace(/\s*\(?\b(19|20)\d{2}\)?$/, '')}
                    </h3>
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] font-mono-num">
                      <span className="inline-flex items-center gap-1 text-[#E4E0D8]">
                        <Warehouse className="w-3 h-3 text-[#D4AF37] shrink-0" />
                        {prop.garageCapacity} {prop.garageCapacity === 1 ? 'vaga' : 'vagas'}
                      </span>
                      <span className="font-semibold"><span className="text-red-400">+{q.saudeGain} Saúde</span> · <span className="text-sky-400">+{q.felicidadeGain} Felicidade</span></span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 pt-1.5 border-t border-white/8 whitespace-nowrap">
                      <div className="font-mono-num text-base sm:text-lg text-emerald-400 font-bold">
                        {formatCurrency(displayPrice)}
                        {fugitive && <span className="text-[10px] text-amber-300 ml-1">(Laranja)</span>}
                      </div>
                      <div className="text-[11px] text-[#A6A199] text-right">
                        Aluguel <span className="font-mono-num text-emerald-400 font-semibold">{formatCurrency(storeRentPerRound(prop.value))} por rodada</span>
                      </div>
                    </div>
                    {renderBuyRentButtons({
                      buyTestId: `buy-property-${prop.variantId}`,
                      rentTestId: `rent-property-${prop.variantId}`,
                      onBuy: () => handleRequestBuyProperty(catalogIdx),
                      onRent: () => handleRequestRentProperty(catalogIdx),
                      disabled: alreadyHasHouse,
                      buyLabel: alreadyHasHouse ? 'Já possui' : undefined,
                      rentLabel: alreadyHasHouse ? 'Já possui' : undefined,
                    })}
                  </div>
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* ==================== LOJAS DE CARROS ==================== */}
      {subTab === 'carros' && (
        <div className="space-y-2.5">
          {renderGarageStatusBanner()}

          {!openDealer ? (
            <section data-testid="loja-store-list-carros" className="grid grid-cols-1 gap-2.5">
              {VEHICLE_DEALERSHIPS.map((dealer) => (
                <button
                  key={dealer.id}
                  type="button"
                  data-testid={`loja-dealer-btn-${dealer.id}`}
                  onClick={() => {
                    playUiClick();
                    setOpenDealer(dealer.id as Exclude<DealershipTierId, 'motos'>);
                    setProductIndex(0);
                  }}
                  className="btn-tactile rounded-xl border border-[#D4AF37]/30 bg-[#14141C] hover:border-[#D4AF37] hover:bg-[#1E1A11] px-4 py-4 flex items-center justify-between gap-3 text-left cursor-pointer shadow-md"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Car className="w-5 h-5 text-[#D4AF37] shrink-0" />
                    <span className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                      {dealer.name}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#D4AF37]/70 shrink-0" />
                </button>
              ))}
            </section>
          ) : (
            (() => {
              const activeDealer =
                VEHICLE_DEALERSHIPS.find((d) => d.id === openDealer) || VEHICLE_DEALERSHIPS[0];
              const list = getUniqueDealerCars(openDealer);
              const safeIdx = Math.min(productIndex, Math.max(0, list.length - 1));
              const entry = list[safeIdx];
              if (!entry) return null;
              const { veh, catalogIdx } = entry;
              const q = getVehiclePurchaseQualityGains(veh.value);

              return renderCarouselNav(
                list.length,
                safeIdx,
                activeDealer.name,
                () => setOpenDealer(null),
                <div className="w-full bg-[#17171D]">
                  <div className="relative h-40 sm:h-44 w-full border-b border-white/10 bg-[#23232C]">
                    <VehicleIllustration
                      variantId={veh.variantId}
                      condition={100}
                      name={veh.name}
                      image={veh.image}
                    />
                    {renderImageArrows(list.length, safeIdx)}
                  </div>
                  <div className="p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[10.5px] text-[#9C978E]">
                      <span>{veh.category}</span>
                      <span className="text-[#D4AF37] font-semibold">1 vaga</span>
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight">
                      {veh.name}
                    </h3>
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] font-mono-num">
                      <span className="text-red-400">
                        -{formatCurrency(Math.round(veh.annualUpkeep / 12))} por rodada
                      </span>
                      <span className="font-semibold"><span className="text-red-400">+{q.saudeGain} Saúde</span> · <span className="text-sky-400">+{q.felicidadeGain} Felicidade</span></span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 pt-1.5 border-t border-white/8 whitespace-nowrap">
                      <span className="font-mono-num text-base sm:text-lg text-emerald-400 font-bold">
                        {formatCurrency(veh.value)}
                      </span>
                      <span className="text-[11px] text-[#A6A199]">
                        Aluguel{' '}
                        <span className="font-mono-num text-emerald-400 font-semibold">
                          {formatCurrency(storeRentPerRound(veh.value))} por rodada
                        </span>
                      </span>
                    </div>
                    {renderBuyRentButtons({
                      buyTestId: `buy-car-${veh.variantId}`,
                      rentTestId: `rent-car-${veh.variantId}`,
                      onBuy: () => handleRequestBuyVehicle(catalogIdx),
                      onRent: () => handleRequestRentVehicle(catalogIdx),
                    })}
                  </div>
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* ==================== LOJA DE MOTOS ==================== */}
      {subTab === 'motos' && (
        <div className="space-y-2.5">
          {renderGarageStatusBanner()}

          {!openMotoShop ? (
            <section data-testid="loja-store-list-motos" className="grid grid-cols-1 gap-2.5">
              <button
                type="button"
                data-testid="loja-motos-btn"
                onClick={() => {
                  playUiClick();
                  setOpenMotoShop(true);
                  setProductIndex(0);
                }}
                className="btn-tactile rounded-xl border border-[#D4AF37]/30 bg-[#14141C] hover:border-[#D4AF37] hover:bg-[#1E1A11] px-4 py-4 flex items-center justify-between gap-3 text-left cursor-pointer shadow-md"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Bike className="w-5 h-5 text-[#D4AF37] shrink-0" />
                  <span className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                    {MOTORCYCLE_SHOP.name}
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-[#D4AF37]/70 shrink-0" />
              </button>
            </section>
          ) : (
            (() => {
              const safeIdx = Math.min(productIndex, Math.max(0, visibleMotos.length - 1));
              const entry = visibleMotos[safeIdx];
              if (!entry) return null;
              const { veh, catalogIdx } = entry;
              const q = getVehiclePurchaseQualityGains(veh.value);

              return renderCarouselNav(
                visibleMotos.length,
                safeIdx,
                MOTORCYCLE_SHOP.name,
                () => setOpenMotoShop(false),
                <div className="w-full bg-[#17171D]">
                  <div className="relative h-40 sm:h-44 w-full border-b border-white/10 bg-[#23232C]">
                    <VehicleIllustration
                      variantId={veh.variantId}
                      condition={100}
                      name={veh.name}
                      image={veh.image}
                    />
                    {renderImageArrows(visibleMotos.length, safeIdx)}
                  </div>
                  <div className="p-3 space-y-1.5">
                    <div className="flex items-center justify-between text-[10.5px] text-[#9C978E]">
                      <span>{veh.category}</span>
                      <span className="text-[#D4AF37] font-semibold">1 vaga</span>
                    </div>
                    <h3 className="font-display text-sm sm:text-base font-bold text-[#F4F1EA] leading-tight">
                      {veh.name}
                    </h3>
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[11px] font-mono-num">
                      <span className="text-red-400">
                        -{formatCurrency(Math.round(veh.annualUpkeep / 12))} por rodada
                      </span>
                      <span className="font-semibold"><span className="text-red-400">+{q.saudeGain} Saúde</span> · <span className="text-sky-400">+{q.felicidadeGain} Felicidade</span></span>
                    </div>
                    <div className="flex items-baseline justify-between gap-2 pt-1.5 border-t border-white/8 whitespace-nowrap">
                      <span className="font-mono-num text-base sm:text-lg text-emerald-400 font-bold">
                        {formatCurrency(veh.value)}
                      </span>
                      <span className="text-[11px] text-[#A6A199]">
                        Aluguel{' '}
                        <span className="font-mono-num text-emerald-400 font-semibold">
                          {formatCurrency(storeRentPerRound(veh.value))} por rodada
                        </span>
                      </span>
                    </div>
                    {renderBuyRentButtons({
                      buyTestId: `buy-moto-${veh.variantId}`,
                      rentTestId: `rent-moto-${veh.variantId}`,
                      onBuy: () => handleRequestBuyVehicle(catalogIdx),
                      onRent: () => handleRequestRentVehicle(catalogIdx),
                    })}
                  </div>
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* ==================== LOJA DE ROUPAS ==================== */}
      {subTab === 'roupas' && (
        <div data-testid="loja-roupas-section" className="space-y-2.5">
          {!openClothingStore ? (
            <section data-testid="loja-store-list-roupas" className="grid grid-cols-1 gap-2.5">
              {CLOTHING_STORES.map((store) => (
                <button
                  key={store.id}
                  type="button"
                  data-testid={`clothing-store-${store.id}`}
                  onClick={() => {
                    playUiClick();
                    setOpenClothingStore(store.id);
                    setProductIndex(0);
                  }}
                  className="btn-tactile rounded-xl border border-[#D4AF37]/30 bg-[#14141C] hover:border-[#D4AF37] hover:bg-[#1E1A11] px-4 py-4 flex items-center justify-between gap-3 text-left cursor-pointer shadow-md"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Shirt className="w-5 h-5 text-[#D4AF37] shrink-0" />
                    <span className="font-display text-sm sm:text-base font-bold text-[#F4F1EA]">
                      {store.name}
                    </span>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[#D4AF37]/70 shrink-0" />
                </button>
              ))}
            </section>
          ) : (
            (() => {
              const activeStore =
                CLOTHING_STORES.find((s) => s.id === openClothingStore) || CLOTHING_STORES[0];
              const list = getSortedClothing(openClothingStore);
              const safeIdx = Math.min(productIndex, Math.max(0, list.length - 1));
              const item = list[safeIdx];
              if (!item) return null;
              const isOwned = ownedOutfits.includes(item.outfitId);
              const isEquipped = currentAvatar.outfit === item.outfitId;

              return renderCarouselNav(
                list.length,
                safeIdx,
                activeStore.name,
                () => setOpenClothingStore(null),
                <div
                  data-testid={`clothing-item-${item.id}`}
                  className={`p-3.5 space-y-2.5 ${
                    isEquipped
                      ? 'bg-gradient-to-b from-[#251E10] to-[#17171D]'
                      : isOwned
                      ? 'bg-[#141A17]'
                      : 'bg-[#17171D]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10.5px] text-[#9C978E] font-medium">
                      {activeStore.tierLabel}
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

                  <div className="relative flex justify-center py-2 rounded-lg bg-[#101015] border border-white/8">
                    {renderImageArrows(list.length, safeIdx)}
                    <AvatarPortrait
                      avatar={{ ...currentAvatar, outfit: item.outfitId }}
                      age={Math.max(17, character.age)}
                      gender={currentAvatar.gender || 'M'}
                      imprisoned={false}
                      size={104}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <h3 className="font-display text-[clamp(0.85rem,4.2vw,1rem)] font-bold text-[#F4F1EA] leading-tight whitespace-nowrap">
                      {item.name}
                    </h3>
                    <p className="text-xs text-[#A6A199] leading-relaxed">{item.styleDesc}</p>
                    <div className="rounded-lg border border-white/8 bg-[#121216] divide-y divide-white/8 text-xs">
                      <div className="flex items-center justify-between gap-3 px-3 py-2">
                        <span className="text-[#9C978E]">Preço</span>
                        <span className="font-mono-num font-bold text-emerald-400 whitespace-nowrap">{formatCurrency(item.price)}</span>
                      </div>
                      <div className="flex items-center justify-between gap-3 px-3 py-2">
                        <span className="text-[#9C978E]">Felicidade ao comprar</span>
                        <span className="font-mono-num font-bold text-sky-400 whitespace-nowrap">+{item.happinessBonus}</span>
                      </div>
                      {clothingReputationBonusForOutfit(item.outfitId) > 0 && (
                        <div className="flex items-center justify-between gap-3 px-3 py-2" data-testid="clothing-reputation-row">
                          <span className="text-[#9C978E]">Reputação enquanto vestir</span>
                          <span className="font-mono-num font-bold text-[#D4AF37] whitespace-nowrap">+{clothingReputationBonusForOutfit(item.outfitId)}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {isEquipped ? (
                    <button
                      type="button"
                      disabled
                      className="w-full py-2.5 rounded-lg bg-[#252118] border border-[#D4AF37]/40 text-xs font-semibold text-[#D4AF37] cursor-default inline-flex items-center justify-center gap-1.5"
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
                      className="btn-tactile w-full py-2.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-45 text-xs font-bold text-[#F4F1EA] cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <Shirt className="w-3.5 h-3.5 shrink-0" />
                      <span>Vestir</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={imprisoned}
                      data-testid={`buy-clothing-${item.id}`}
                      onClick={() =>
                        onFinanceAction({ type: 'buy_clothing', clothingId: item.id })
                      }
                      className="btn-tactile w-full py-2.5 rounded-lg bg-[#991B1B] hover:bg-[#B91C1C] disabled:opacity-45 text-xs font-bold text-[#F4F1EA] cursor-pointer inline-flex items-center justify-center gap-1.5"
                    >
                      <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                      <span>Comprar</span>
                    </button>
                  )}
                </div>
              );
            })()
          )}
        </div>
      )}

      {/* Modal Escolher Garagem ao Comprar Veículo (bloqueia casas alugadas) */}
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
                Selecione em qual imóvel de uso próprio deseja guardar{' '}
                <strong className="text-[#D4AF37]">{selectedGarageVehicle.name}</strong> (
                {garagePickerMode === 'rent'
                  ? <>aluguel de <span className="font-mono-num text-emerald-400">{formatCurrency(storeRentPerRound(selectedGarageVehicle.value))}</span> por rodada</>
                  : <span className="font-mono-num text-emerald-400">{formatCurrency(selectedGarageVehicle.value)}</span>}
                ). Casas alugadas não podem receber veículos novos.
              </p>
            </div>

            <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
              {finances.properties.map((prop) => {
                const used = getPropertyGarageOccupancy(state, prop.id);
                const cap = prop.garageCapacity || 1;
                const full = used >= cap;
                const isRented = Boolean(prop.forRent);
                const blocked = full || isRented;

                return (
                  <button
                    key={prop.id}
                    type="button"
                    data-testid={`garage-option-${prop.id}`}
                    disabled={blocked}
                    onClick={() => {
                      const idx = garagePickerVehicleIdx;
                      setGaragePickerVehicleIdx(null);
                      onFinanceAction({
                        type: garagePickerMode === 'rent' ? 'rent_vehicle' : 'buy_vehicle',
                        vehicleIndex: idx,
                        garagePropertyId: prop.id,
                      });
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
                        <div className="text-xs font-bold text-[#F4F1EA] break-words">{prop.name}</div>
                        <div className="text-[11px] text-[#A6A199]">
                          {prop.type.replace(/\s*\(Anos\s+\d{4}\)/gi, '')} · {isRented ? 'Alugada (Bloqueada)' : 'Uso Próprio'}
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
                <strong className="font-mono-num text-emerald-400">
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
