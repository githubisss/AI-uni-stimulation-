import type { Building, Room } from '../types/campus';
import { STATUS_COLORS } from '../three/models';

interface FloorMiniMapProps {
  building: Building;
  floorIndex: number;
  rooms: Room[];
  selectedRoomId: string | null;
  highlightedRoomIds: string[];
  onSelectRoom: (roomId: string) => void;
}

export function FloorMiniMap({
  building,
  floorIndex,
  rooms,
  selectedRoomId,
  highlightedRoomIds,
  onSelectRoom,
}: FloorMiniMapProps) {
  const floorRooms = rooms.filter(
    (r) => r.buildingId === building.id && r.floorIndex === floorIndex,
  );
  const northRooms = floorRooms
    .filter((r) => r.corridorSide === 'north')
    .sort((a, b) => a.corridorSlot - b.corridorSlot);
  const southRooms = floorRooms
    .filter((r) => r.corridorSide === 'south')
    .sort((a, b) => a.corridorSlot - b.corridorSlot);

  const hlSet = new Set(highlightedRoomIds);

  const renderRoomTile = (room: Room) => {
    const isSel = selectedRoomId === room.id;
    const isHl = hlSet.has(room.id);
    const color = STATUS_COLORS[room.status];
    return (
      <button
        key={room.id}
        type="button"
        onClick={() => onSelectRoom(room.id)}
        className={`flex flex-col items-start p-2 rounded-lg text-left transition-all border ${
          isSel || isHl
            ? 'bg-[#eff6ff] border-[#2563eb] shadow-sm'
            : 'bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50'
        }`}
      >
        <div className="flex items-center justify-between w-full gap-1.5">
          <span className="font-mono-num text-[11px] font-semibold text-slate-900">
            {room.number}
          </span>
          <span
            className="w-2.5 h-2.5 rounded-sm shrink-0"
            style={{ backgroundColor: color }}
            title={room.status}
          />
        </div>
        <span className="text-[10px] text-slate-500 truncate w-full mt-0.5 tabular-nums">
          {room.occupancy}/{room.capacity} seats
        </span>
      </button>
    );
  };

  return (
    <div className="bg-[rgba(255,253,249,0.96)] border border-slate-900/10 rounded-2xl p-3 shadow-md w-[272px]">
      <div className="flex items-baseline justify-between mb-2">
        <span className="font-display text-xs font-semibold text-slate-900 truncate">
          {building.floorLabels[floorIndex]}
        </span>
        <span className="text-[10px] text-slate-500 whitespace-nowrap">
          Floor Plan
        </span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">{northRooms.map(renderRoomTile)}</div>

      <div className="my-1.5 px-2 py-1 rounded-md bg-[#eff6ff] border border-blue-200/60 flex items-center justify-between text-[10px] font-medium text-blue-800">
        <span>Stairs</span>
        <span>Central Corridor</span>
        <span>Lift</span>
      </div>

      <div className="grid grid-cols-3 gap-1.5">{southRooms.map(renderRoomTile)}</div>

      <div className="mt-2 pt-2 border-t border-slate-200/70 flex items-center justify-between text-[10px] text-slate-600">
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-sm bg-[#16a34a]" />
          Empty
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-sm bg-[#d97706]" />
          Partial
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2 h-2 rounded-sm bg-[#dc2626]" />
          Full
        </span>
      </div>
    </div>
  );
}
