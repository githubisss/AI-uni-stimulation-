import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BarChart3,
  Building2,
  CalendarClock,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Compass,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { CampusViewport, type CampusViewportHandle } from './components/CampusViewport';
import { FloorMiniMap } from './components/FloorMiniMap';
import { CopilotDrawer } from './components/CopilotDrawer';
import { AdminDashboard } from './components/AdminDashboard';
import {
  CAMPUS_BUILDINGS,
  computeRoomStatus,
  createInitialRooms,
  getBuildingById,
  getRoomTypeLabel,
  getStatusLabel,
} from './data/campusData';
import type {
  LightingMood,
  ReservationRequest,
  Room,
  RoomRecommendation,
  SceneMode,
} from './types/campus';

const STORAGE_KEY = 'arunachala_campus_rooms_v1';

function loadInitialRooms(): Room[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Room[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return createInitialRooms();
}

export default function App() {
  const viewportRef = useRef<CampusViewportHandle | null>(null);

  const [rooms, setRooms] = useState<Room[]>(loadInitialRooms);
  const [mode, setMode] = useState<SceneMode>('campus');
  const [selectedBuildingId, setSelectedBuildingId] = useState<string | null>(null);
  const [selectedFloorIndex, setSelectedFloorIndex] = useState<number | null>(null);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [highlightedRoomIds, setHighlightedRoomIds] = useState<string[]>([]);
  const [lightingMood, setLightingMood] = useState<LightingMood>('daylight');

  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [copilotOpen, setCopilotOpen] = useState(false);
  const [dashboardOpen, setDashboardOpen] = useState(false);
  const [dashboardTab, setDashboardTab] = useState<'overview' | 'rooms' | 'simulation'>('overview');
  const [showTimetable, setShowTimetable] = useState(false);
  const [hoverInfo, setHoverInfo] = useState<{ label: string; sublabel: string } | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(rooms));
    } catch {
      // ignore quota errors
    }
  }, [rooms]);

  // Shortcut 'H' to toggle dock (Zen mode)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'h' || e.key === 'H') {
        setDockCollapsed((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const showNotice = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((cur) => (cur === msg ? null : cur));
    }, 3200);
  }, []);

  const selectedBuilding = useMemo(
    () => (selectedBuildingId ? getBuildingById(selectedBuildingId) ?? null : null),
    [selectedBuildingId],
  );
  const selectedRoom = useMemo(
    () => (selectedRoomId ? rooms.find((r) => r.id === selectedRoomId) ?? null : null),
    [rooms, selectedRoomId],
  );

  // Navigation Handlers
  const goToCampus = useCallback(() => {
    setMode('campus');
    setSelectedBuildingId(null);
    setSelectedFloorIndex(null);
    setSelectedRoomId(null);
    setShowTimetable(false);
  }, []);

  const enterBuilding = useCallback((buildingId: string) => {
    setSelectedBuildingId(buildingId);
    setSelectedFloorIndex(null);
    setSelectedRoomId(null);
    setMode('building');
    setShowTimetable(false);
  }, []);

  const selectFloor = useCallback((floorIndex: number) => {
    setSelectedFloorIndex(floorIndex);
    setSelectedRoomId(null);
    setMode('corridor');
    setShowTimetable(false);
  }, []);

  const enterRoom = useCallback(
    (roomId: string) => {
      const room = rooms.find((r) => r.id === roomId);
      if (!room) return;
      setSelectedBuildingId(room.buildingId);
      setSelectedFloorIndex(room.floorIndex);
      setSelectedRoomId(room.id);
      setMode('classroom');
      setShowTimetable(false);
    },
    [rooms],
  );

  const handleCopilotNavigate = useCallback(
    (rec: RoomRecommendation) => {
      setHighlightedRoomIds([rec.roomId]);
      setSelectedBuildingId(rec.buildingId);
      setSelectedFloorIndex(rec.floorIndex);
      setSelectedRoomId(rec.roomId);
      setMode('classroom');
      setShowTimetable(false);
    },
    [],
  );

  // Live Simulation Mutations
  const handleUpdateOccupancy = useCallback((roomId: string, newOcc: number) => {
    setRooms((prev) =>
      prev.map((r) => {
        if (r.id !== roomId) return r;
        const clamped = Math.max(0, Math.min(r.capacity, Math.round(newOcc)));
        const hasRes = r.timetable.some((t) => t.isReservation);
        return {
          ...r,
          occupancy: clamped,
          status: computeRoomStatus(clamped, r.capacity, hasRes),
        };
      }),
    );
  }, []);

  const handleToggleEquipment = useCallback(
    (roomId: string, key: 'projector' | 'ac' | 'smartboard') => {
      setRooms((prev) =>
        prev.map((r) => {
          if (r.id !== roomId) return r;
          return {
            ...r,
            equipment: {
              ...r.equipment,
              [key]: !r.equipment[key],
            },
          };
        }),
      );
    },
    [],
  );

  const handleReserveRoom = useCallback(
    (req: ReservationRequest) => {
      setRooms((prev) =>
        prev.map((r) => {
          if (r.id !== req.roomId) return r;
          const entry = {
            id: `res-${Date.now()}`,
            slot: req.slot,
            subject: req.title,
            department: req.department,
            faculty: req.faculty,
            expectedStudents: req.expectedStudents,
            isReservation: true,
          };
          const timetable = [...r.timetable, entry];
          return {
            ...r,
            timetable,
            status: computeRoomStatus(r.occupancy, r.capacity, true),
          };
        }),
      );
      showNotice(`Reserved room for "${req.title}" (${req.slot}).`);
    },
    [showNotice],
  );

  const handleResetDemoData = useCallback(() => {
    const fresh = createInitialRooms();
    setRooms(fresh);
    setHighlightedRoomIds([]);
    showNotice('Reset campus occupancy to initial demonstration data.');
  }, [showNotice]);

  // Quick Campus Summary Stats
  const emptyCount = useMemo(() => rooms.filter((r) => r.occupancy === 0).length, [rooms]);
  const occupancyPct = useMemo(() => {
    const cap = rooms.reduce((a, r) => a + r.capacity, 0);
    const occ = rooms.reduce((a, r) => a + r.occupancy, 0);
    return cap > 0 ? Math.round((occ / cap) * 100) : 0;
  }, [rooms]);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#d7f6f0]">
      {/* Primary Full-Viewport 3D Scene */}
      <CampusViewport
        ref={viewportRef}
        buildings={CAMPUS_BUILDINGS}
        rooms={rooms}
        mode={mode}
        selectedBuildingId={selectedBuildingId}
        selectedFloorIndex={selectedFloorIndex}
        selectedRoomId={selectedRoomId}
        highlightedRoomIds={highlightedRoomIds}
        lightingMood={lightingMood}
        onSelectBuilding={enterBuilding}
        onSelectRoom={enterRoom}
        onHoverInfo={setHoverInfo}
      />

      {/* Minimal Top-Left Brand + Breadcrumb */}
      <div className="fixed top-4 left-4 z-20 flex flex-col gap-1.5 pointer-events-none max-w-[min(560px,65vw)]">
        <div className="pointer-events-auto bg-[rgba(255,253,249,0.95)] border border-slate-900/10 rounded-xl px-3.5 py-2 shadow-sm flex items-center gap-3 w-fit">
          <button
            type="button"
            onClick={goToCampus}
            className="font-display text-sm font-bold text-slate-900 whitespace-nowrap hover:text-[#2563eb] transition-colors"
          >
            Arunachala Campus
          </button>
          <span className="text-slate-300">|</span>
          <span className="text-[11px] text-slate-600 tabular-nums whitespace-nowrap hidden sm:inline">
            {emptyCount} empty · {occupancyPct}% occupied · Demo data
          </span>
        </div>

        {/* Clickable Navigation Breadcrumb */}
        {mode !== 'campus' && (
          <nav
            aria-label="Campus location breadcrumb"
            className="pointer-events-auto bg-[rgba(255,253,249,0.95)] border border-slate-900/10 rounded-lg px-2.5 py-1.5 shadow-xs flex items-center gap-1 text-[11px] font-medium text-slate-600 w-fit"
          >
            <button
              type="button"
              onClick={goToCampus}
              className="hover:text-[#2563eb] transition-colors whitespace-nowrap"
            >
              Campus
            </button>
            {selectedBuilding && (
              <>
                <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                <button
                  type="button"
                  onClick={() => enterBuilding(selectedBuilding.id)}
                  className={`hover:text-[#2563eb] transition-colors whitespace-nowrap ${
                    mode === 'building' ? 'text-slate-900 font-semibold' : ''
                  }`}
                >
                  {selectedBuilding.shortName}
                </button>
              </>
            )}
            {selectedBuilding && selectedFloorIndex !== null && (
              <>
                <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                <button
                  type="button"
                  onClick={() => selectFloor(selectedFloorIndex)}
                  className={`hover:text-[#2563eb] transition-colors whitespace-nowrap ${
                    mode === 'corridor' ? 'text-slate-900 font-semibold' : ''
                  }`}
                >
                  {selectedBuilding.floorLabels[selectedFloorIndex]}
                </button>
              </>
            )}
            {selectedRoom && mode === 'classroom' && (
              <>
                <ChevronRight className="w-3 h-3 text-slate-400 shrink-0" />
                <span className="text-[#2563eb] font-semibold font-mono-num whitespace-nowrap">
                  {selectedRoom.number}
                </span>
              </>
            )}
          </nav>
        )}
      </div>

      {/* Minimal Top-Right Utility Triggers */}
      <div className="fixed top-4 right-4 z-20 flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            setDashboardTab('overview');
            setDashboardOpen(true);
          }}
          className="px-3 py-2 rounded-xl bg-[rgba(255,253,249,0.95)] border border-slate-900/10 text-xs font-medium text-slate-800 hover:bg-white shadow-sm flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <BarChart3 className="w-3.5 h-3.5 text-[#2563eb]" />
          <span className="hidden sm:inline">Dashboard</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setDashboardTab('simulation');
            setDashboardOpen(true);
          }}
          className="px-3 py-2 rounded-xl bg-[rgba(255,253,249,0.95)] border border-slate-900/10 text-xs font-medium text-slate-800 hover:bg-white shadow-sm flex items-center gap-1.5 transition-colors whitespace-nowrap"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#7c3aed]" />
          <span className="hidden sm:inline">Simulation</span>
        </button>

        <button
          type="button"
          onClick={() => setCopilotOpen((o) => !o)}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors whitespace-nowrap border ${
            copilotOpen
              ? 'bg-[#1d4ed8] border-[#1d4ed8] text-white'
              : 'bg-[#2563eb] border-[#2563eb] text-white hover:bg-[#1d4ed8]'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          Campus Copilot
        </button>
      </div>

      {/* Clear Highlight Button when AI highlights are active */}
      {highlightedRoomIds.length > 0 && (
        <div className="fixed top-16 right-4 z-20">
          <button
            type="button"
            onClick={() => setHighlightedRoomIds([])}
            className="px-2.5 py-1.5 rounded-lg bg-[#eff6ff] border border-[#93c5fd] text-[11px] font-medium text-[#1d4ed8] flex items-center gap-1.5 shadow-xs hover:bg-[#dbeafe]"
          >
            <span>{highlightedRoomIds.length} AI highlighted</span>
            <X className="w-3 h-3" />
          </button>
        </div>
      )}

      {/* Subtle Hover Tooltip above Bottom Dock */}
      {hoverInfo && !dashboardOpen && mode !== 'classroom' && (
        <div className="fixed bottom-24 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <div className="bg-[rgba(24,34,48,0.9)] text-white rounded-xl px-3.5 py-2 text-center shadow-lg">
            <div className="text-xs font-semibold whitespace-nowrap">{hoverInfo.label}</div>
            <div className="text-[11px] text-slate-300 whitespace-nowrap">{hoverInfo.sublabel}</div>
          </div>
        </div>
      )}

      {/* Floor Mini-Map (visible inside building / corridor view) */}
      {(mode === 'building' || mode === 'corridor') && selectedBuilding && !dockCollapsed && (
        <div className="fixed left-4 bottom-24 z-20 hidden md:block">
          <FloorMiniMap
            building={selectedBuilding}
            floorIndex={selectedFloorIndex ?? 0}
            rooms={rooms}
            selectedRoomId={selectedRoomId}
            highlightedRoomIds={highlightedRoomIds}
            onSelectRoom={enterRoom}
          />
        </div>
      )}

      {/* Floating Classroom Detail Card (ONLY inside classroom view) */}
      {mode === 'classroom' && selectedRoom && selectedBuilding && !dockCollapsed && (
        <aside className="fixed left-4 bottom-24 z-20 w-[min(324px,calc(100vw-2rem))] bg-[rgba(255,253,249,0.97)] border border-slate-900/12 rounded-2xl shadow-lg p-4 space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex items-baseline gap-2">
                <h2 className="font-mono-num text-lg font-bold text-slate-900">
                  {selectedRoom.number}
                </h2>
                <span className="text-xs text-slate-500 truncate">
                  {getRoomTypeLabel(selectedRoom.type)}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {selectedBuilding.shortName} · {selectedBuilding.floorLabels[selectedRoom.floorIndex]}
              </p>
            </div>
            <span
              className={`text-xs font-semibold whitespace-nowrap ${
                selectedRoom.status === 'available'
                  ? 'text-emerald-700'
                  : selectedRoom.status === 'partial'
                    ? 'text-amber-700'
                    : selectedRoom.status === 'reserved'
                      ? 'text-violet-700'
                      : 'text-red-700'
              }`}
            >
              {getStatusLabel(selectedRoom.status)}
            </span>
          </div>

          {selectedRoom.occupancy === 0 ? (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-900">
              Classroom is currently empty. {selectedRoom.capacity} seats available.
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="rounded-lg bg-slate-50 border border-slate-200/70 py-2">
                <div className="text-[10px] text-slate-500">Present</div>
                <div className="font-mono-num text-sm font-bold text-slate-900">
                  {selectedRoom.occupancy}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200/70 py-2">
                <div className="text-[10px] text-slate-500">Free</div>
                <div className="font-mono-num text-sm font-bold text-emerald-700">
                  {Math.max(selectedRoom.capacity - selectedRoom.occupancy, 0)}
                </div>
              </div>
              <div className="rounded-lg bg-slate-50 border border-slate-200/70 py-2">
                <div className="text-[10px] text-slate-500">Used</div>
                <div className="font-mono-num text-sm font-bold text-[#2563eb]">
                  {Math.round((selectedRoom.occupancy / Math.max(selectedRoom.capacity, 1)) * 100)}%
                </div>
              </div>
            </div>
          )}

          {/* Live Occupancy Demo Slider */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] text-slate-600">
              <span>Simulate Students Present</span>
              <span className="font-mono-num font-semibold text-slate-900">
                {selectedRoom.occupancy}/{selectedRoom.capacity}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={selectedRoom.capacity}
              value={selectedRoom.occupancy}
              onChange={(e) => handleUpdateOccupancy(selectedRoom.id, Number(e.target.value))}
              className="w-full accent-[#2563eb]"
            />
          </div>

          {/* Equipment summary (clean unboxed text) */}
          <div className="text-[11px] text-slate-600 border-t border-slate-200/70 pt-2 flex flex-wrap gap-x-2 gap-y-0.5">
            <span>Projector: {selectedRoom.equipment.projector ? 'Available' : 'No'}</span>
            <span>·</span>
            <span>AC: {selectedRoom.equipment.ac ? 'Available' : 'No'}</span>
            {selectedRoom.equipment.computers > 0 && (
              <>
                <span>·</span>
                <span>PCs: {selectedRoom.equipment.computers}</span>
              </>
            )}
          </div>

          {/* Next Class / Timetable */}
          {showTimetable ? (
            <div className="space-y-1.5 border-t border-slate-200/70 pt-2 max-h-32 overflow-y-auto thin-scroll">
              {selectedRoom.timetable.length === 0 ? (
                <p className="text-[11px] text-slate-500">No classes scheduled today.</p>
              ) : (
                selectedRoom.timetable.map((entry) => (
                  <div key={entry.id} className="text-[11px] bg-slate-50 rounded-lg p-2">
                    <div className="font-mono-num font-semibold text-slate-800">{entry.slot}</div>
                    <div className="text-slate-600">
                      {entry.subject} · {entry.faculty}
                    </div>
                  </div>
                ))
              )}
            </div>
          ) : (
            selectedRoom.timetable.length > 0 && (
              <div className="text-[11px] text-slate-600">
                <span className="font-medium text-slate-800">Schedule: </span>
                {selectedRoom.timetable[0].subject} ({selectedRoom.timetable[0].slot})
              </div>
            )
          )}

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowTimetable((v) => !v)}
              className="py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-1"
            >
              <CalendarClock className="w-3.5 h-3.5" />
              {showTimetable ? 'Hide Timetable' : 'View Timetable'}
            </button>
            <button
              type="button"
              onClick={() =>
                handleReserveRoom({
                  roomId: selectedRoom.id,
                  slot: '14:30 - 15:30',
                  title: 'Requested Session',
                  department: 'Academic Request',
                  faculty: 'Faculty Request',
                  expectedStudents: Math.min(40, selectedRoom.capacity),
                })
              }
              className="py-1.5 px-2.5 rounded-lg bg-[#2563eb] text-white text-[11px] font-medium hover:bg-[#1d4ed8] transition-colors"
            >
              Request Room
            </button>
          </div>
        </aside>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Viewport Occlusion) */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center max-w-[min(920px,95vw)]">
        <button
          type="button"
          onClick={() => setDockCollapsed((v) => !v)}
          className="mb-1 px-3 py-1 rounded-full bg-[rgba(255,253,249,0.92)] border border-slate-900/10 text-[10px] font-medium text-slate-600 hover:text-slate-900 shadow-xs flex items-center gap-1 transition-colors"
        >
          {dockCollapsed ? (
            <>
              <ChevronUp className="w-3 h-3" />
              Show Controls
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3" />
              Hide Controls
            </>
          )}
        </button>

        {!dockCollapsed && (
          <div className="bg-[rgba(255,253,249,0.96)] border border-slate-900/12 rounded-2xl shadow-lg px-3 py-2 flex items-center gap-2 overflow-x-auto max-w-full thin-scroll">
            {mode === 'campus' && (
              <>
                <span className="text-[11px] font-medium text-slate-500 px-1 flex items-center gap-1 shrink-0">
                  <Building2 className="w-3.5 h-3.5" />
                  Buildings
                </span>
                <div className="flex items-center gap-1">
                  {CAMPUS_BUILDINGS.map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => enterBuilding(b.id)}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-[#eff6ff] hover:text-[#1d4ed8] transition-colors whitespace-nowrap shrink-0"
                    >
                      {b.shortName}
                    </button>
                  ))}
                </div>
                <span className="h-5 w-px bg-slate-200 shrink-0 mx-0.5" />
                <div className="flex items-center gap-1 shrink-0">
                  <Sun className="w-3.5 h-3.5 text-amber-500 ml-1" />
                  {(['morning', 'daylight', 'golden'] as LightingMood[]).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setLightingMood(m)}
                      className={`px-2 py-1 rounded-md text-[11px] font-medium capitalize transition-colors whitespace-nowrap ${
                        lightingMood === m
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {m}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => viewportRef.current?.resetView()}
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
                  title="Reset Camera"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {(mode === 'building' || mode === 'corridor') && selectedBuilding && (
              <>
                <button
                  type="button"
                  onClick={goToCampus}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Campus
                </button>
                <span className="h-5 w-px bg-slate-200 shrink-0" />
                <div className="flex items-center gap-1">
                  {selectedBuilding.floorLabels.map((label, idx) => (
                    <button
                      key={label}
                      type="button"
                      onClick={() => selectFloor(idx)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                        selectedFloorIndex === idx
                          ? 'bg-[#2563eb] text-white'
                          : 'text-slate-700 hover:bg-[#eff6ff]'
                      }`}
                    >
                      {idx === 0 ? 'Ground' : `${idx}F`}
                    </button>
                  ))}
                </div>
                <span className="h-5 w-px bg-slate-200 shrink-0" />
                <div className="flex items-center gap-1 shrink-0" title="Walk corridor (WASD)">
                  <button
                    type="button"
                    onClick={() => viewportRef.current?.moveCorridor(0, -1)}
                    className="p-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700"
                    aria-label="Move Left"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => viewportRef.current?.moveCorridor(1, 0)}
                    className="p-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700"
                    aria-label="Move Forward"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => viewportRef.current?.moveCorridor(-1, 0)}
                    className="p-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700"
                    aria-label="Move Backward"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => viewportRef.current?.moveCorridor(0, 1)}
                    className="p-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700"
                    aria-label="Move Right"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => viewportRef.current?.resetView()}
                  className="p-1.5 rounded-lg text-slate-600 hover:bg-slate-100 shrink-0"
                  title="Reset View"
                >
                  <Compass className="w-3.5 h-3.5" />
                </button>
              </>
            )}

            {mode === 'classroom' && selectedRoom && selectedBuilding && (
              <>
                <button
                  type="button"
                  onClick={() => selectFloor(selectedRoom.floorIndex)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 flex items-center gap-1 whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Corridor
                </button>
                <button
                  type="button"
                  onClick={() => enterBuilding(selectedBuilding.id)}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  Floor View
                </button>
                <button
                  type="button"
                  onClick={goToCampus}
                  className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
                >
                  Return to Campus
                </button>
                <span className="h-5 w-px bg-slate-200 shrink-0" />
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleUpdateOccupancy(selectedRoom.id, 0)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                      selectedRoom.occupancy === 0
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    }`}
                  >
                    Empty
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateOccupancy(selectedRoom.id, Math.round(selectedRoom.capacity * 0.58))
                    }
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                      selectedRoom.status === 'partial'
                        ? 'bg-amber-600 text-white'
                        : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                    }`}
                  >
                    Partial
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateOccupancy(selectedRoom.id, selectedRoom.capacity)}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium transition-colors whitespace-nowrap ${
                      selectedRoom.occupancy === selectedRoom.capacity
                        ? 'bg-red-600 text-white'
                        : 'bg-red-50 text-red-800 hover:bg-red-100'
                    }`}
                  >
                    Full
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Floating AI Campus Copilot Drawer */}
      <CopilotDrawer
        open={copilotOpen}
        onClose={() => setCopilotOpen(false)}
        rooms={rooms}
        onNavigateToRoom={handleCopilotNavigate}
        onHighlightRooms={(ids) => setHighlightedRoomIds(ids)}
      />

      {/* Admin Dashboard & Simulation Modal */}
      <AdminDashboard
        open={dashboardOpen}
        initialTab={dashboardTab}
        onClose={() => setDashboardOpen(false)}
        buildings={CAMPUS_BUILDINGS}
        rooms={rooms}
        onJumpToRoom={enterRoom}
        onUpdateOccupancy={handleUpdateOccupancy}
        onToggleEquipment={handleToggleEquipment}
        onReserveRoom={handleReserveRoom}
        onResetDemoData={handleResetDemoData}
      />

      {/* Quiet Toast Feedback */}
      {toast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-slate-900 text-white text-xs font-medium px-4 py-2 rounded-xl shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
