import type {
  AllocationConstraints,
  Building,
  Room,
  RoomRecommendation,
  TimeSlot,
} from '../types/campus';

/**
 * Constraint-based room allocation and scoring algorithm.
 * Works deterministically on top of Gemini-extracted structured constraints
 * so scheduling decisions are always capacity-accurate and conflict-free.
 */
export function allocateRooms(
  rooms: Room[],
  buildings: Building[],
  constraints: AllocationConstraints,
): RoomRecommendation[] {
  const buildingMap = new Map(buildings.map((b) => [b.id, b]));
  const limit = Math.min(Math.max(constraints.limit ?? 5, 1), 10);
  const reqEq = constraints.requiredEquipment ?? [];
  const requestedSlots: TimeSlot[] = constraints.timeSlots ?? [];
  const minCapacity = constraints.minCapacity ?? 0;

  const scored: Array<{ room: Room; score: number; reasons: string[]; eqList: string[] }> = [];

  for (const room of rooms) {
    // Hard constraints
    if (constraints.buildingId && room.buildingId !== constraints.buildingId) continue;
    if (constraints.floorIndex !== undefined && constraints.floorIndex !== null && room.floorIndex !== constraints.floorIndex) continue;
    if (constraints.roomType && room.type !== constraints.roomType) continue;
    if (constraints.intent === 'lab_search' && !room.type.includes('lab')) continue;
    if (minCapacity > 0 && room.capacity < minCapacity) continue;

    // Exclude faculty cabins for general room searches unless explicitly requested
    if (!constraints.roomType && room.type === 'faculty') continue;

    // Required equipment check
    let missingEq = false;
    for (const eq of reqEq) {
      if (eq === 'computers' && room.equipment.computers <= 0) missingEq = true;
      else if (eq !== 'computers' && !room.equipment[eq]) missingEq = true;
    }
    if (missingEq) continue;

    // Timetable conflict check for requested slots
    const hasSlotConflict =
      requestedSlots.length > 0 &&
      room.timetable.some((entry) => requestedSlots.includes(entry.slot));
    if (hasSlotConflict) continue;

    const availableSeats = Math.max(room.capacity - room.occupancy, 0);
    const utilization = room.capacity > 0 ? room.occupancy / room.capacity : 0;

    // Strict empty/available filters
    if (constraints.intent === 'find_empty' && room.occupancy > 0) continue;
    if (
      constraints.intent === 'find_available' &&
      room.occupancy > 0 &&
      availableSeats < (minCapacity || 1)
    ) {
      continue;
    }
    if (
      (constraints.intent === 'underutilized' || constraints.preferUnderutilized) &&
      utilization > 0.45
    ) {
      continue;
    }

    // Multi-objective scoring
    let score = 50;
    const reasons: string[] = [];

    if (room.status === 'available' && room.occupancy === 0) {
      score += 28;
      reasons.push('Currently empty');
    } else if (room.status === 'partial') {
      score += 12;
      reasons.push(`${availableSeats} seats free`);
    } else if (room.status === 'reserved') {
      score -= 8;
      reasons.push('Reserved for an upcoming slot');
    } else if (room.status === 'occupied') {
      score -= 22;
      reasons.push('Currently occupied');
    }

    if (minCapacity > 0) {
      // Reward tight capacity fit so we don't waste huge auditoriums on small groups
      const waste = Math.max(room.capacity - minCapacity, 0);
      const fitBonus = Math.max(20 - waste * 0.35, 2);
      score += fitBonus;
      reasons.push(`Fits ${minCapacity} (capacity ${room.capacity})`);
    } else {
      score += Math.min(room.capacity * 0.1, 8);
    }

    if (constraints.intent === 'underutilized' || constraints.preferUnderutilized) {
      score += (1 - utilization) * 25;
      reasons.push(`${Math.round(utilization * 100)}% utilized`);
    }

    if (requestedSlots.length > 0 && !hasSlotConflict) {
      score += 14;
      reasons.push(`No conflict during ${requestedSlots.join(', ')}`);
    }

    if (room.hasConflict) {
      score -= 18;
    }

    const eqList: string[] = [];
    if (room.equipment.projector) eqList.push('Projector');
    if (room.equipment.ac) eqList.push('AC');
    if (room.equipment.smartboard) eqList.push('Smartboard');
    if (room.equipment.computers > 0) eqList.push(`${room.equipment.computers} PCs`);
    if (room.equipment.micSystem) eqList.push('Audio System');

    if (reqEq.length > 0) {
      score += 10 * reqEq.length;
      reasons.push(`Matches ${reqEq.join(', ')}`);
    }

    scored.push({ room, score, reasons: reasons.slice(0, 3), eqList });
  }

  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map(({ room, score, reasons, eqList }) => {
    const bldg = buildingMap.get(room.buildingId);
    return {
      roomId: room.id,
      roomNumber: room.number,
      roomName: room.name,
      buildingId: room.buildingId,
      buildingName: bldg?.name ?? room.buildingId,
      floorIndex: room.floorIndex,
      floorLabel: bldg?.floorLabels[room.floorIndex] ?? `Floor ${room.floorIndex}`,
      capacity: room.capacity,
      occupancy: room.occupancy,
      availableSeats: Math.max(room.capacity - room.occupancy, 0),
      status: room.status,
      score: Math.round(score),
      reasons,
      equipmentSummary: eqList,
    };
  });
}

/**
 * Lightweight heuristic parser used if the server asks for fallback parsing
 * or offline preview parsing of constraints — never replaces Gemini error feedback.
 */
export function parseBasicConstraints(query: string): AllocationConstraints {
  const q = query.toLowerCase();
  const c: AllocationConstraints = {
    requiredEquipment: [],
    timeSlots: [],
    intent: 'find_available',
    limit: 5,
  };

  const capMatch = q.match(/\b(\d{2,3})\s*(students|people|seats|capacity|girls|attendees)?\b/);
  if (capMatch) {
    const n = parseInt(capMatch[1], 10);
    if (n >= 10 && n <= 200) c.minCapacity = n;
  }

  if (q.includes('three ') || q.includes('3 ')) c.limit = 3;
  else if (q.includes('five ') || q.includes('5 ')) c.limit = 5;

  if (q.includes('empty')) c.intent = 'find_empty';
  else if (q.includes('underutil') || q.includes('low occupancy') || q.includes('least used')) {
    c.intent = 'underutilized';
    c.preferUnderutilized = true;
  } else if (q.includes('lab')) {
    c.intent = 'lab_search';
  } else if (q.includes('projector') || q.includes('ac') || q.includes('smartboard')) {
    c.intent = 'equipment_search';
  }

  if (q.includes('computer lab') || q.includes('coding lab') || q.includes('pc lab')) {
    c.roomType = 'computer_lab';
  } else if (q.includes('electronics lab') || q.includes('vlsi') || q.includes('circuit')) {
    c.roomType = 'electronics_lab';
  } else if (q.includes('science lab') || q.includes('physics') || q.includes('chemistry')) {
    c.roomType = 'science_lab';
  } else if (q.includes('seminar') || q.includes('auditorium') || q.includes('conference')) {
    c.roomType = 'seminar_hall';
  } else if (q.includes('classroom')) {
    c.roomType = 'classroom';
  }

  if (q.includes('main')) c.buildingId = 'main-academic';
  else if (q.includes('cs') || q.includes('it ') || q.includes('computer')) {
    if (q.includes('block') || q.includes('building')) c.buildingId = 'cse-it';
  } else if (q.includes('ece') || q.includes('eee')) c.buildingId = 'ece-eee';
  else if (q.includes('science') || q.includes('humanities')) c.buildingId = 'science-humanities';
  else if (q.includes('library')) c.buildingId = 'library-centre';

  if (q.includes('ground')) c.floorIndex = 0;
  else if (q.includes('first floor') || q.includes('1st floor')) c.floorIndex = 1;
  else if (q.includes('second floor') || q.includes('2nd floor')) c.floorIndex = 2;
  else if (q.includes('third floor') || q.includes('3rd floor')) c.floorIndex = 3;

  if (q.includes('projector')) c.requiredEquipment?.push('projector');
  if (/\bac\b|air condition/.test(q)) c.requiredEquipment?.push('ac');
  if (q.includes('smartboard') || q.includes('smart board')) c.requiredEquipment?.push('smartboard');
  if (q.includes('computer') || q.includes('pc')) c.requiredEquipment?.push('computers');
  if (q.includes('mic') || q.includes('audio')) c.requiredEquipment?.push('micSystem');

  if (q.includes('10') && q.includes('12')) {
    c.timeSlots = ['10:30 - 11:30', '11:30 - 12:30'];
  } else if (q.includes('2') && q.includes('pm')) {
    c.timeSlots = ['14:30 - 15:30'];
  } else if (q.includes('9:30') || q.includes('morning')) {
    c.timeSlots = ['09:30 - 10:30'];
  } else if (q.includes('afternoon')) {
    c.timeSlots = ['13:30 - 14:30', '14:30 - 15:30'];
  }

  return c;
}
