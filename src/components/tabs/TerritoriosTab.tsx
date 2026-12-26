import React, { useState } from 'react';
import {
  NEW_NORT_DISTRICTS,
  NewNortDistrictDef,
  NewNortDistrictId,
  getNewNortDistrictById,
} from '../../game/newNortMapData';
import { canTravelNewNortDistricts } from '../../game/sandbox';
import { GameState } from '../../game/types';
import { NewNort3DMap } from '../NewNort3DMap';

interface TerritoriosTabProps {
  state: GameState;
  onTravelDistrict?: (district: NewNortDistrictDef) => void;
  onDistrictAction?: (action: 'invest' | 'fortify' | 'war', district: NewNortDistrictDef) => void;
}

export const TerritoriosTab: React.FC<TerritoriosTabProps> = ({
  state,
  onTravelDistrict,
  onDistrictAction,
}) => {
  const playerDistrictId = getNewNortDistrictById(state.sandbox?.currentDistrict || 'corino').id;
  const homeDistrict = getNewNortDistrictById(
    state.sandbox?.startingDistrict || state.sandbox?.currentDistrict || 'corino'
  );
  const travelUnlocked = canTravelNewNortDistricts(state);
  const lockedIds = travelUnlocked
    ? []
    : NEW_NORT_DISTRICTS.map((d) => d.id).filter((id) => id !== homeDistrict.id);

  const [selectedId, setSelectedId] = useState<NewNortDistrictId>(playerDistrictId);
  const imprisoned = state.police.imprisoned;

  return (
    <div
      className="flex-1 w-full h-full flex flex-col min-h-0 relative"
      data-testid="new-nort-map-tab"
    >
      <NewNort3DMap
        selectedDistrictId={selectedId}
        playerDistrictId={playerDistrictId}
        homeDistrictName={homeDistrict.name}
        travelUnlocked={travelUnlocked}
        lockedDistrictIds={lockedIds}
        lockMessage="Requer Soldado"
        showActionBalloon
        fullBleed
        playerOrgId={state.membership?.orgId}
        imprisoned={imprisoned}
        onSelectDistrict={(id) => setSelectedId(id)}
        onTravel={
          imprisoned || !onTravelDistrict
            ? undefined
            : (district) => {
                onTravelDistrict(district);
              }
        }
        onDistrictAction={onDistrictAction}
      />
    </div>
  );
};
