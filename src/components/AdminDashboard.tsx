import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, ArrowUpRight, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { getRoomTypeLabel, getStatusLabel } from '../data/campusData';
import type { Building, ReservationRequest, Room, TimeSlot } from '../types/campus';
import { TIME_SLOTS } from '../types/campus';

interface AdminDashboardProps {
  open: boolean;
  initialTab?: 'overview' | 'rooms' | 'simulation';
  onClose: () => void;
  buildings: Building[];
  rooms: Room[];
  onJumpToRoom: (roomId: string) => void;
  onUpdateOccupancy: (roomId: string, occupancy: number) => void;
  onToggleEquipment: (roomId: string, key: 'projector' | 'ac' | 'smartboard') => void;
  onReserveRoom: (req: ReservationRequest) => void;
  onResetDemoData: () => void;
}

const PIE_COLORS = {
  available: '#16a34a',
  partial: '#d97706',
  occupied: '#dc2626',
  reserved: '#7c3aed',
};

export function AdminDashboard({
  open,
  initialTab = 'overview',
  onClose,
  buildings,
  rooms,
  onJumpToRoom,
  onUpdateOccupancy,
  onToggleEquipment,
  onReserveRoom,
  onResetDemoData,
}: AdminDashboardProps) {
  const [tab, setTab] = useState<'overview' | 'rooms' | 'simulation'>(initialTab);
  useEffect(() => {
    if (open) setTab(initialTab);
  }, [open, initialTab]);
  const [buildingFilter, setBuildingFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [search, setSearch] = useState('');

  // Simulation controls target
  const [simRoomId, setSimRoomId] = useState<string>('main-academic-203');
  const [resSlot, setResSlot] = useState<TimeSlot>('14:30 - 15:30');
  const [resTitle, setResTitle] = useState('Guest Lecture Seminar');
  const [resDept, setResDept] = useState('CSE');

  const stats = useMemo(() => {
    const total = rooms.length;
    const available = rooms.filter((r) => r.status === 'available').length;
    const partial = rooms.filter((r) => r.status === 'partial').length;
    const occupied = rooms.filter((r) => r.status === 'occupied').length;
    const reserved = rooms.filter((r) => r.status === 'reserved').length;
    const conflicts = rooms.filter((r) => r.hasConflict).length;
    const totalCap = rooms.reduce((acc, r) => acc + r.capacity, 0);
    const totalOcc = rooms.reduce((acc, r) => acc + r.occupancy, 0);
    const utilization = totalCap > 0 ? Math.round((totalOcc / totalCap) * 100) : 0;
    const labsAvailable = rooms.filter(
      (r) => r.type.includes('lab') && r.occupancy === 0,
    ).length;
    return { total, available, partial, occupied, reserved, conflicts, totalCap, totalOcc, utilization, labsAvailable };
  }, [rooms]);

  const buildingChartData = useMemo(
    () =>
      buildings.map((b) => {
        const br = rooms.filter((r) => r.buildingId === b.id);
        const cap = br.reduce((a, r) => a + r.capacity, 0);
        const occ = br.reduce((a, r) => a + r.occupancy, 0);
        return {
          name: b.code,
          fullName: b.name,
          occupied: occ,
          available: Math.max(cap - occ, 0),
          utilization: cap > 0 ? Math.round((occ / cap) * 100) : 0,
        };
      }),
    [buildings, rooms],
  );

  const floorChartData = useMemo(() => {
    const labels = ['Ground', '1st Floor', '2nd Floor', '3rd Floor'];
    return labels.map((label, idx) => {
      const fr = rooms.filter((r) => r.floorIndex === idx);
      const cap = fr.reduce((a, r) => a + r.capacity, 0);
      const occ = fr.reduce((a, r) => a + r.occupancy, 0);
      return { name: label, utilization: cap > 0 ? Math.round((occ / cap) * 100) : 0 };
    });
  }, [rooms]);

  const pieData = [
    { name: 'Available', value: stats.available, color: PIE_COLORS.available },
    { name: 'Partial', value: stats.partial, color: PIE_COLORS.partial },
    { name: 'Occupied', value: stats.occupied, color: PIE_COLORS.occupied },
    { name: 'Reserved', value: stats.reserved, color: PIE_COLORS.reserved },
  ].filter((d) => d.value > 0);

  const filteredRooms = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rooms.filter((r) => {
      if (buildingFilter !== 'all' && r.buildingId !== buildingFilter) return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (typeFilter !== 'all' && r.type !== typeFilter) return false;
      if (q && !`${r.number} ${r.name}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [rooms, buildingFilter, statusFilter, typeFilter, search]);

  const simRoom = rooms.find((r) => r.id === simRoomId) ?? rooms[0];
  const buildingMap = new Map(buildings.map((b) => [b.id, b]));

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4">
      <div className="bg-[#fffdf9] rounded-2xl shadow-2xl border border-slate-900/12 w-[min(1180px,96vw)] h-[min(780px,92vh)] flex flex-col overflow-hidden">
        {/* Top bar */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-[#f5f8fc]">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Campus Operations Dashboard
            </h2>
            <p className="text-xs text-slate-500">
              Arunachala College of Engineering for Women · Demonstration simulation data
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg">
              {(
                [
                  ['overview', 'Analytics'],
                  ['rooms', 'Room Directory'],
                  ['simulation', 'Simulation'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => setTab(id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    tab === id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors"
              aria-label="Close dashboard"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto thin-scroll p-6">
          {tab === 'overview' && (
            <div className="space-y-6">
              {/* KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                  { label: 'Total Rooms', value: stats.total, sub: `${stats.totalCap} seats` },
                  { label: 'Available', value: stats.available, sub: 'Currently empty', tone: 'text-emerald-700' },
                  { label: 'Occupied', value: stats.occupied, sub: 'Full sessions', tone: 'text-red-700' },
                  { label: 'Reserved', value: stats.reserved, sub: 'Scheduled hold', tone: 'text-violet-700' },
                  { label: 'Utilization', value: `${stats.utilization}%`, sub: `${stats.totalOcc} present`, tone: 'text-blue-700' },
                  { label: 'Labs Ready', value: stats.labsAvailable, sub: `${stats.conflicts} conflicts`, tone: stats.conflicts > 0 ? 'text-amber-700' : 'text-slate-900' },
                ].map((kpi) => (
                  <div
                    key={kpi.label}
                    className="bg-white border border-slate-200/80 rounded-xl p-4"
                  >
                    <div className="text-[11px] font-medium text-slate-500">{kpi.label}</div>
                    <div className={`font-display text-2xl font-bold mt-1 tabular-nums ${kpi.tone ?? 'text-slate-900'}`}>
                      {kpi.value}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{kpi.sub}</div>
                  </div>
                ))}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-xl p-4">
                  <h3 className="font-display text-sm font-semibold text-slate-900 mb-3">
                    Building-Wise Seat Occupancy
                  </h3>
                  <div className="h-[260px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={buildingChartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} />
                        <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                        <Tooltip />
                        <Bar dataKey="occupied" name="Occupied Seats" stackId="a" fill="#3b82f6" radius={[0, 0, 0, 0]} />
                        <Bar dataKey="available" name="Available Seats" stackId="a" fill="#bbf7d0" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-xl p-4">
                  <h3 className="font-display text-sm font-semibold text-slate-900 mb-3">
                    Room Status Distribution
                  </h3>
                  <div className="h-[210px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          innerRadius={52}
                          outerRadius={82}
                          paddingAngle={3}
                        >
                          {pieData.map((d) => (
                            <Cell key={d.name} fill={d.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 justify-center text-[11px] text-slate-600 mt-1">
                    {pieData.map((d) => (
                      <span key={d.name} className="inline-flex items-center gap-1.5 tabular-nums">
                        <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: d.color }} />
                        {d.name}: {d.value}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              {/* Floor utilization + Timetable Conflicts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <div className="bg-white border border-slate-200/80 rounded-xl p-4">
                  <h3 className="font-display text-sm font-semibold text-slate-900 mb-3">
                    Floor-Wise Utilization (%)
                  </h3>
                  <div className="h-[200px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={floorChartData} layout="vertical">
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12, fill: '#475569' }} />
                        <YAxis dataKey="name" type="category" width={74} tick={{ fontSize: 12, fill: '#475569' }} />
                        <Tooltip />
                        <Bar dataKey="utilization" name="Utilization %" fill="#7c6ee6" radius={[0, 6, 6, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white border border-slate-200/80 rounded-xl p-4">
                  <h3 className="font-display text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    Timetable Conflicts ({stats.conflicts})
                  </h3>
                  <div className="space-y-2.5">
                    {rooms.filter((r) => r.hasConflict).length === 0 ? (
                      <p className="text-xs text-slate-500">No scheduling conflicts detected across campus.</p>
                    ) : (
                      rooms
                        .filter((r) => r.hasConflict)
                        .map((r) => (
                          <div
                            key={r.id}
                            className="p-3 rounded-lg bg-amber-50/70 border border-amber-200/80 flex items-center justify-between gap-3"
                          >
                            <div>
                              <div className="text-xs font-semibold text-slate-900">
                                {r.number} · {buildingMap.get(r.buildingId)?.shortName}
                              </div>
                              <div className="text-[11px] text-amber-900 mt-0.5">{r.conflictReason}</div>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onJumpToRoom(r.id);
                                onClose();
                              }}
                              className="shrink-0 px-2.5 py-1.5 rounded-lg bg-white border border-amber-300 text-[11px] font-medium text-amber-900 hover:bg-amber-100 transition-colors"
                            >
                              Inspect 3D
                            </button>
                          </div>
                        ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {tab === 'rooms' && (
            <div className="space-y-4">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search room number or name..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-[#2563eb]"
                  />
                </div>
                <select
                  value={buildingFilter}
                  onChange={(e) => setBuildingFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg outline-none"
                >
                  <option value="all">All Buildings</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.shortName}
                    </option>
                  ))}
                </select>
                <select
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg outline-none"
                >
                  <option value="all">All Types</option>
                  <option value="classroom">Classrooms</option>
                  <option value="computer_lab">Computer Labs</option>
                  <option value="electronics_lab">Electronics Labs</option>
                  <option value="science_lab">Science Labs</option>
                  <option value="seminar_hall">Seminar Halls</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg outline-none"
                >
                  <option value="all">All Statuses</option>
                  <option value="available">Available</option>
                  <option value="partial">Partially Occupied</option>
                  <option value="occupied">Occupied</option>
                  <option value="reserved">Reserved</option>
                </select>
              </div>

              <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-600">
                    <tr>
                      <th className="py-2.5 px-4">Room</th>
                      <th className="py-2.5 px-4">Building & Floor</th>
                      <th className="py-2.5 px-4">Type</th>
                      <th className="py-2.5 px-4">Occupancy</th>
                      <th className="py-2.5 px-4">Equipment</th>
                      <th className="py-2.5 px-4">Status</th>
                      <th className="py-2.5 px-4 text-right">3D View</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-xs">
                    {filteredRooms.map((r) => {
                      const b = buildingMap.get(r.buildingId);
                      const eq: string[] = [];
                      if (r.equipment.projector) eq.push('Projector');
                      if (r.equipment.ac) eq.push('AC');
                      if (r.equipment.computers > 0) eq.push(`${r.equipment.computers} PCs`);
                      return (
                        <tr key={r.id} className="hover:bg-blue-50/40 transition-colors">
                          <td className="py-2.5 px-4">
                            <div className="font-mono-num font-semibold text-slate-900">{r.number}</div>
                            <div className="text-[11px] text-slate-500">{r.name}</div>
                          </td>
                          <td className="py-2.5 px-4 text-slate-700">
                            {b?.shortName} · {b?.floorLabels[r.floorIndex]}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">{getRoomTypeLabel(r.type)}</td>
                          <td className="py-2.5 px-4 font-mono-num text-slate-900">
                            {r.occupancy}/{r.capacity}
                          </td>
                          <td className="py-2.5 px-4 text-slate-500">{eq.join(', ') || 'Basic'}</td>
                          <td className="py-2.5 px-4">
                            <span
                              className={`font-medium ${
                                r.status === 'available'
                                  ? 'text-emerald-700'
                                  : r.status === 'partial'
                                    ? 'text-amber-700'
                                    : r.status === 'reserved'
                                      ? 'text-violet-700'
                                      : 'text-red-700'
                              }`}
                            >
                              {getStatusLabel(r.status)}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => {
                                onJumpToRoom(r.id);
                                onClose();
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[#2563eb] hover:text-[#1d4ed8]"
                            >
                              Enter
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tab === 'simulation' && simRoom && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 bg-white border border-slate-200/80 rounded-xl p-5 space-y-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#2563eb]" />
                    <h3 className="font-display text-sm font-semibold text-slate-900">
                      Live Room Occupancy Simulator
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={onResetDemoData}
                    className="inline-flex items-center gap-1.5 text-xs text-slate-600 hover:text-slate-900"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Demo Data
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-600 mb-1">
                      Target Classroom
                    </label>
                    <select
                      value={simRoom.id}
                      onChange={(e) => setSimRoomId(e.target.value)}
                      className="w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg outline-none focus:border-[#2563eb]"
                    >
                      {rooms.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.number} — {r.name} ({buildingMap.get(r.buildingId)?.shortName})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex items-end">
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToRoom(simRoom.id);
                        onClose();
                      }}
                      className="w-full px-4 py-2 rounded-lg bg-[#2563eb] text-white text-xs font-medium hover:bg-[#1d4ed8] transition-colors"
                    >
                      Inspect {simRoom.number} in 3D Interior
                    </button>
                  </div>
                </div>

                {/* Occupancy slider */}
                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                  <div className="flex items-baseline justify-between">
                    <span className="text-xs font-medium text-slate-700">Students Present</span>
                    <span className="font-mono-num text-base font-bold text-slate-900">
                      {simRoom.occupancy} / {simRoom.capacity}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={simRoom.capacity}
                    value={simRoom.occupancy}
                    onChange={(e) => onUpdateOccupancy(simRoom.id, Number(e.target.value))}
                    className="w-full accent-[#2563eb]"
                  />
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onUpdateOccupancy(simRoom.id, 0)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100"
                    >
                      Mark Empty (0)
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateOccupancy(simRoom.id, Math.round(simRoom.capacity * 0.58))}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100"
                    >
                      Partially Occupied ({Math.round(simRoom.capacity * 0.58)})
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateOccupancy(simRoom.id, simRoom.capacity)}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-red-50 text-red-800 border border-red-200 hover:bg-red-100"
                    >
                      Mark Full ({simRoom.capacity})
                    </button>
                  </div>
                </div>

                {/* Equipment toggles */}
                <div>
                  <h4 className="text-xs font-medium text-slate-700 mb-2">Equipment Availability</h4>
                  <div className="flex flex-wrap gap-2">
                    {(['projector', 'ac', 'smartboard'] as const).map((eq) => {
                      const active = simRoom.equipment[eq];
                      return (
                        <button
                          key={eq}
                          type="button"
                          onClick={() => onToggleEquipment(simRoom.id, eq)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                            active
                              ? 'bg-[#eff6ff] border-[#2563eb] text-[#1d4ed8]'
                              : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {eq === 'ac' ? 'AC' : eq === 'projector' ? 'Projector' : 'Smartboard'}:{' '}
                          {active ? 'Available' : 'Off'}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Create Reservation */}
              <div className="bg-white border border-slate-200/80 rounded-xl p-5 space-y-4">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  Add Reservation
                </h3>
                <div className="space-y-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">Session Title</label>
                    <input
                      type="text"
                      value={resTitle}
                      onChange={(e) => setResTitle(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#2563eb]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">Department</label>
                    <input
                      type="text"
                      value={resDept}
                      onChange={(e) => setResDept(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none focus:border-[#2563eb]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-slate-600 mb-1">Time Slot</label>
                    <select
                      value={resSlot}
                      onChange={(e) => setResSlot(e.target.value as TimeSlot)}
                      className="w-full px-3 py-2 border border-slate-300 rounded-lg outline-none"
                    >
                      {TIME_SLOTS.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onReserveRoom({
                        roomId: simRoom.id,
                        slot: resSlot,
                        title: resTitle.trim() || 'Reserved Session',
                        department: resDept.trim() || 'General',
                        faculty: 'Campus Admin',
                        expectedStudents: Math.round(simRoom.capacity * 0.6),
                      });
                    }}
                    className="w-full py-2.5 rounded-lg bg-slate-900 text-white font-medium hover:bg-slate-800 transition-colors"
                  >
                    Reserve {simRoom.number}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
