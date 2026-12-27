export type RoomType =
  | 'classroom'
  | 'computer_lab'
  | 'electronics_lab'
  | 'science_lab'
  | 'seminar_hall'
  | 'library_hall'
  | 'faculty';

export type RoomStatus = 'available' | 'partial' | 'occupied' | 'reserved';

export type TimeSlot =
  | '08:30 - 09:30'
  | '09:30 - 10:30'
  | '10:30 - 11:30'
  | '11:30 - 12:30'
  | '13:30 - 14:30'
  | '14:30 - 15:30'
  | '15:30 - 16:30';

export const TIME_SLOTS: TimeSlot[] = [
  '08:30 - 09:30',
  '09:30 - 10:30',
  '10:30 - 11:30',
  '11:30 - 12:30',
  '13:30 - 14:30',
  '14:30 - 15:30',
  '15:30 - 16:30',
];

export interface Equipment {
  projector: boolean;
  ac: boolean;
  smartboard: boolean;
  computers: number;
  micSystem: boolean;
  fans: number;
}

export interface TimetableEntry {
  id: string;
  slot: TimeSlot;
  subject: string;
  department: string;
  faculty: string;
  expectedStudents: number;
  isReservation?: boolean;
}

export interface Room {
  id: string;
  number: string;
  name: string;
  buildingId: string;
  floorIndex: number; // 0 = Ground, 1 = First, 2 = Second, 3 = Third
  type: RoomType;
  capacity: number;
  occupancy: number;
  status: RoomStatus;
  equipment: Equipment;
  timetable: TimetableEntry[];
  /** Relative slot along the corridor on that floor */
  corridorSide: 'north' | 'south';
  corridorSlot: number; // 0..N along corridor length
  hasConflict?: boolean;
  conflictReason?: string;
}

export interface Building {
  id: string;
  code: string;
  name: string;
  shortName: string;
  department: string;
  description: string;
  floors: number;
  floorLabels: string[];
  /** World-space position of building footprint center */
  position: [number, number, number];
  /** Footprint width (X) and depth (Z) in world units */
  size: [number, number];
  rotationY: number;
  /** Primary architectural palette inspired by Arunachala campus */
  wallColor: string;
  accentColor: string;
  roofColor: string;
  pinColor: string;
}

export type SceneMode = 'campus' | 'building' | 'corridor' | 'classroom';

export type LightingMood = 'daylight' | 'golden' | 'morning';

export interface AllocationConstraints {
  minCapacity?: number | null;
  buildingId?: string | null;
  roomType?: RoomType | null;
  floorIndex?: number | null;
  requiredEquipment?: Array<'projector' | 'ac' | 'smartboard' | 'computers' | 'micSystem'>;
  timeSlots?: TimeSlot[];
  intent?: 'find_empty' | 'find_available' | 'underutilized' | 'equipment_search' | 'lab_search' | 'general_info';
  limit?: number;
  preferUnderutilized?: boolean;
}

export interface RoomRecommendation {
  roomId: string;
  roomNumber: string;
  roomName: string;
  buildingId: string;
  buildingName: string;
  floorIndex: number;
  floorLabel: string;
  capacity: number;
  occupancy: number;
  availableSeats: number;
  status: RoomStatus;
  score: number;
  reasons: string[];
  equipmentSummary: string[];
}

export interface CopilotMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  recommendations?: RoomRecommendation[];
  constraints?: AllocationConstraints;
  error?: string;
}

export interface ReservationRequest {
  roomId: string;
  slot: TimeSlot;
  title: string;
  department: string;
  faculty: string;
  expectedStudents: number;
}
