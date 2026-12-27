import type { Building, Room, RoomStatus, RoomType, TimeSlot } from '../types/campus';

export const CAMPUS_BUILDINGS: Building[] = [
  {
    id: 'main-academic',
    code: 'MAB',
    name: 'Main Academic Block',
    shortName: 'Main Block',
    department: 'Core Engineering & Administration',
    description:
      'Flagship four-storey academic block overlooking the central circular landmark, housing lecture halls, Classroom 203, faculty cabins, and the seminar hall.',
    floors: 4,
    floorLabels: ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor'],
    position: [0, 0, -24],
    size: [34, 13],
    rotationY: 0,
    wallColor: '#f6f2ea',
    accentColor: '#c98e68',
    roofColor: '#e4ddd2',
    pinColor: '#3b82f6',
  },
  {
    id: 'cse-it',
    code: 'CIT',
    name: 'CS & IT Innovation Block',
    shortName: 'CS & IT',
    department: 'Computer Science & Information Technology',
    description:
      'Modern four-storey computing center with dedicated AI, Systems, and Networking laboratories alongside smart lecture classrooms.',
    floors: 4,
    floorLabels: ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor'],
    position: [-29, 0, -2],
    size: [26, 12],
    rotationY: Math.PI / 2,
    wallColor: '#f2f4f7',
    accentColor: '#6d82b8',
    roofColor: '#d9dfe8',
    pinColor: '#7c6ee6',
  },
  {
    id: 'ece-eee',
    code: 'EEC',
    name: 'ECE & EEE Block',
    shortName: 'ECE & EEE',
    department: 'Electronics, Communication & Electrical Engineering',
    description:
      'Three-storey wing connected by palm-lined walkways, equipped with VLSI, Microprocessor, and Power Systems laboratories.',
    floors: 3,
    floorLabels: ['Ground Floor', 'First Floor', 'Second Floor'],
    position: [29, 0, -2],
    size: [26, 12],
    rotationY: -Math.PI / 2,
    wallColor: '#f7f1e7',
    accentColor: '#d09b6c',
    roofColor: '#e3d9cb',
    pinColor: '#0f9d78',
  },
  {
    id: 'science-humanities',
    code: 'SHB',
    name: 'Science & Humanities Block',
    shortName: 'Science Block',
    department: 'First Year Sciences & Languages',
    description:
      'Three-storey sunlit block next to the sports courts housing Physics, Chemistry, and Communication Skills laboratories.',
    floors: 3,
    floorLabels: ['Ground Floor', 'First Floor', 'Second Floor'],
    position: [-22, 0, 22],
    size: [22, 11],
    rotationY: 0,
    wallColor: '#f5f3ee',
    accentColor: '#7fa184',
    roofColor: '#dfe4db',
    pinColor: '#d97706',
  },
  {
    id: 'library-centre',
    code: 'CLC',
    name: 'Central Library & Seminar Centre',
    shortName: 'Library Centre',
    department: 'Knowledge Resource & Auditorium Wing',
    description:
      'Two-storey glazed architectural pavilion with the digital reading hall, quiet study rooms, and tiered auditorium.',
    floors: 2,
    floorLabels: ['Ground Floor', 'First Floor'],
    position: [21, 0, 21],
    size: [20, 12],
    rotationY: 0,
    wallColor: '#f4f6f9',
    accentColor: '#5d95b8',
    roofColor: '#dbe2ea',
    pinColor: '#0284c7',
  },
];

export function computeRoomStatus(occupancy: number, capacity: number, isReserved: boolean): RoomStatus {
  if (occupancy <= 0) {
    return isReserved ? 'reserved' : 'available';
  }
  const ratio = occupancy / Math.max(capacity, 1);
  if (ratio >= 0.72) return 'occupied';
  return 'partial';
}

interface RoomSeed {
  number: string;
  name: string;
  buildingId: string;
  floorIndex: number;
  type: RoomType;
  capacity: number;
  occupancy: number;
  projector?: boolean;
  ac?: boolean;
  smartboard?: boolean;
  computers?: number;
  micSystem?: boolean;
  fans?: number;
  corridorSide: 'north' | 'south';
  corridorSlot: number;
  subject?: string;
  department?: string;
  faculty?: string;
  slot?: TimeSlot;
  nextSlot?: TimeSlot;
  nextSubject?: string;
  reservedSlot?: TimeSlot;
  reservedTitle?: string;
  conflict?: boolean;
  conflictReason?: string;
}

const ROOM_SEEDS: RoomSeed[] = [
  // MAIN ACADEMIC BLOCK (4 floors, 6 rooms per floor = 24 rooms)
  { number: 'G01', name: 'Reception Seminar Hall', buildingId: 'main-academic', floorIndex: 0, type: 'seminar_hall', capacity: 80, occupancy: 0, projector: true, ac: true, smartboard: true, micSystem: true, fans: 6, corridorSide: 'north', corridorSlot: 0, nextSlot: '14:30 - 15:30', nextSubject: 'Faculty Colloquium' },
  { number: 'G02', name: 'Lecture Hall G02', buildingId: 'main-academic', floorIndex: 0, type: 'classroom', capacity: 60, occupancy: 52, projector: true, ac: false, smartboard: false, fans: 6, corridorSide: 'north', corridorSlot: 1, slot: '09:30 - 10:30', subject: 'Engineering Mathematics I', department: 'S&H', faculty: 'Dr. Kavitha R.', nextSlot: '11:30 - 12:30', nextSubject: 'Applied Physics' },
  { number: 'G03', name: 'Lecture Hall G03', buildingId: 'main-academic', floorIndex: 0, type: 'classroom', capacity: 60, occupancy: 0, projector: true, ac: true, smartboard: true, fans: 6, corridorSide: 'north', corridorSlot: 2, nextSlot: '13:30 - 14:30', nextSubject: 'Problem Solving in Python' },
  { number: 'G04', name: 'Faculty Cabin Wing', buildingId: 'main-academic', floorIndex: 0, type: 'faculty', capacity: 16, occupancy: 6, projector: false, ac: true, smartboard: false, fans: 2, corridorSide: 'south', corridorSlot: 0, slot: '09:30 - 10:30', subject: 'Department Consultation', department: 'Core Admin', faculty: 'HOD Office' },
  { number: 'G05', name: 'Lecture Hall G05', buildingId: 'main-academic', floorIndex: 0, type: 'classroom', capacity: 50, occupancy: 22, projector: false, ac: false, fans: 4, corridorSide: 'south', corridorSlot: 1, slot: '09:30 - 10:30', subject: 'Technical English', department: 'S&H', faculty: 'Prof. Meenakshi S.' },
  { number: 'G06', name: 'CAD & Graphics Studio', buildingId: 'main-academic', floorIndex: 0, type: 'computer_lab', capacity: 45, occupancy: 0, projector: true, ac: true, smartboard: true, computers: 45, fans: 4, corridorSide: 'south', corridorSlot: 2, nextSlot: '11:30 - 12:30', nextSubject: 'Engineering Graphics Lab' },

  { number: '101', name: 'Classroom 101', buildingId: 'main-academic', floorIndex: 1, type: 'classroom', capacity: 60, occupancy: 48, projector: true, ac: false, fans: 6, corridorSide: 'north', corridorSlot: 0, slot: '09:30 - 10:30', subject: 'Discrete Mathematics', department: 'CSE', faculty: 'Dr. Anitha M.', nextSlot: '11:30 - 12:30', nextSubject: 'Computer Architecture' },
  { number: '102', name: 'Classroom 102', buildingId: 'main-academic', floorIndex: 1, type: 'classroom', capacity: 60, occupancy: 0, projector: true, ac: true, smartboard: true, fans: 6, corridorSide: 'north', corridorSlot: 1, nextSlot: '14:30 - 15:30', nextSubject: 'Signals & Systems' },
  { number: '103', name: 'Classroom 103', buildingId: 'main-academic', floorIndex: 1, type: 'classroom', capacity: 50, occupancy: 18, projector: false, ac: false, fans: 4, corridorSide: 'north', corridorSlot: 2, slot: '09:30 - 10:30', subject: 'Probability & Statistics', department: 'IT', faculty: 'Prof. Nirmala V.' },
  { number: '104', name: 'Smart Hall 104', buildingId: 'main-academic', floorIndex: 1, type: 'classroom', capacity: 70, occupancy: 0, projector: true, ac: true, smartboard: true, micSystem: true, fans: 6, corridorSide: 'south', corridorSlot: 0, nextSlot: '13:30 - 14:30', nextSubject: 'Placement Training' },
  { number: '105', name: 'Classroom 105', buildingId: 'main-academic', floorIndex: 1, type: 'classroom', capacity: 60, occupancy: 55, projector: true, ac: true, fans: 6, corridorSide: 'south', corridorSlot: 1, slot: '09:30 - 10:30', subject: 'Operating Systems', department: 'CSE', faculty: 'Prof. Revathi P.', conflict: true, conflictReason: 'Double-booked with Guest Lecture in 09:30 slot' },
  { number: '106', name: 'Mathematics Faculty Room', buildingId: 'main-academic', floorIndex: 1, type: 'faculty', capacity: 12, occupancy: 4, ac: true, fans: 2, corridorSide: 'south', corridorSlot: 2, slot: '09:30 - 10:30', subject: 'Research Guidance', department: 'Mathematics', faculty: 'Dr. Lakshmi G.' },

  // Second Floor — includes Classroom 203 from the prompt example!
  { number: '201', name: 'Classroom 201', buildingId: 'main-academic', floorIndex: 2, type: 'classroom', capacity: 60, occupancy: 54, projector: true, ac: true, smartboard: true, fans: 6, corridorSide: 'north', corridorSlot: 0, slot: '09:30 - 10:30', subject: 'Database Management Systems', department: 'CSE', faculty: 'Dr. Selvi K.', nextSlot: '10:30 - 11:30', nextSubject: 'Software Engineering' },
  { number: '202', name: 'Classroom 202', buildingId: 'main-academic', floorIndex: 2, type: 'classroom', capacity: 60, occupancy: 0, projector: true, ac: true, smartboard: true, fans: 6, corridorSide: 'north', corridorSlot: 1, nextSlot: '13:30 - 14:30', nextSubject: 'Compiler Design' },
  { number: '203', name: 'Classroom 203', buildingId: 'main-academic', floorIndex: 2, type: 'classroom', capacity: 60, occupancy: 35, projector: true, ac: true, smartboard: true, fans: 6, corridorSide: 'north', corridorSlot: 2, slot: '09:30 - 10:30', subject: 'Machine Learning Foundations', department: 'CSE', faculty: 'Dr. Priya Narayanan', nextSlot: '14:30 - 15:30', nextSubject: 'Cloud Computing Architecture' },
  { number: '204', name: 'Classroom 204', buildingId: 'main-academic', floorIndex: 2, type: 'classroom', capacity: 60, occupancy: 0, projector: true, ac: false, fans: 6, corridorSide: 'south', corridorSlot: 0, reservedSlot: '10:30 - 11:30', reservedTitle: 'IEEE Student Chapter Meet' },
  { number: '205', name: 'Classroom 205', buildingId: 'main-academic', floorIndex: 2, type: 'classroom', capacity: 45, occupancy: 12, projector: false, ac: false, fans: 4, corridorSide: 'south', corridorSlot: 1, slot: '09:30 - 10:30', subject: 'Elective Tutorial', department: 'IT', faculty: 'Prof. Deepa L.' },
  { number: '206', name: 'Innovation Tutorial Room', buildingId: 'main-academic', floorIndex: 2, type: 'classroom', capacity: 35, occupancy: 0, projector: true, ac: true, smartboard: true, fans: 4, corridorSide: 'south', corridorSlot: 2, nextSlot: '11:30 - 12:30', nextSubject: 'Mini Project Review' },

  { number: '301', name: 'Auditorium Annex 301', buildingId: 'main-academic', floorIndex: 3, type: 'seminar_hall', capacity: 120, occupancy: 0, projector: true, ac: true, smartboard: true, micSystem: true, fans: 8, corridorSide: 'north', corridorSlot: 0, nextSlot: '15:30 - 16:30', nextSubject: 'Department Symposium' },
  { number: '302', name: 'Classroom 302', buildingId: 'main-academic', floorIndex: 3, type: 'classroom', capacity: 60, occupancy: 46, projector: true, ac: true, fans: 6, corridorSide: 'north', corridorSlot: 1, slot: '09:30 - 10:30', subject: 'Distributed Systems', department: 'CSE', faculty: 'Prof. Bhuvana T.' },
  { number: '303', name: 'Classroom 303', buildingId: 'main-academic', floorIndex: 3, type: 'classroom', capacity: 60, occupancy: 0, projector: true, ac: true, fans: 6, corridorSide: 'north', corridorSlot: 2, nextSlot: '14:30 - 15:30', nextSubject: 'Cyber Security' },
  { number: '304', name: 'PG Research Classroom 304', buildingId: 'main-academic', floorIndex: 3, type: 'classroom', capacity: 40, occupancy: 14, projector: true, ac: true, smartboard: true, fans: 4, corridorSide: 'south', corridorSlot: 0, slot: '09:30 - 10:30', subject: 'Advanced Algorithms', department: 'M.E. CSE', faculty: 'Dr. Sundari R.' },
  { number: '305', name: 'Classroom 305', buildingId: 'main-academic', floorIndex: 3, type: 'classroom', capacity: 60, occupancy: 0, projector: false, ac: false, fans: 6, corridorSide: 'south', corridorSlot: 1, nextSlot: '11:30 - 12:30', nextSubject: 'Engineering Ethics' },
  { number: '306', name: 'Placement Cell Lounge', buildingId: 'main-academic', floorIndex: 3, type: 'faculty', capacity: 20, occupancy: 5, ac: true, projector: true, fans: 2, corridorSide: 'south', corridorSlot: 2, slot: '09:30 - 10:30', subject: 'Aptitude Mentoring', department: 'Placement', faculty: 'Mrs. Shanthi D.' },

  // CS & IT INNOVATION BLOCK (4 floors, 4 rooms each = 16 rooms)
  { number: 'CS-G01', name: 'Systems Programming Lab', buildingId: 'cse-it', floorIndex: 0, type: 'computer_lab', capacity: 60, occupancy: 0, projector: true, ac: true, smartboard: true, computers: 60, fans: 4, corridorSide: 'north', corridorSlot: 0, nextSlot: '13:30 - 14:30', nextSubject: 'Data Structures Lab' },
  { number: 'CS-G02', name: 'CS Lecture Hall G02', buildingId: 'cse-it', floorIndex: 0, type: 'classroom', capacity: 60, occupancy: 49, projector: true, ac: true, fans: 6, corridorSide: 'north', corridorSlot: 1, slot: '09:30 - 10:30', subject: 'Object Oriented Programming', department: 'CSE', faculty: 'Prof. Saranya K.' },
  { number: 'CS-G03', name: 'Web Technologies Lab', buildingId: 'cse-it', floorIndex: 0, type: 'computer_lab', capacity: 50, occupancy: 24, projector: true, ac: true, computers: 50, fans: 4, corridorSide: 'south', corridorSlot: 0, slot: '09:30 - 10:30', subject: 'Full Stack Web Lab', department: 'IT', faculty: 'Prof. Vidhya R.' },
  { number: 'CS-G04', name: 'IT Faculty Studio', buildingId: 'cse-it', floorIndex: 0, type: 'faculty', capacity: 16, occupancy: 7, ac: true, fans: 2, corridorSide: 'south', corridorSlot: 1 },

  { number: 'CS-101', name: 'AI & Data Science Lab', buildingId: 'cse-it', floorIndex: 1, type: 'computer_lab', capacity: 45, occupancy: 0, projector: true, ac: true, smartboard: true, computers: 45, fans: 4, corridorSide: 'north', corridorSlot: 0, nextSlot: '14:30 - 15:30', nextSubject: 'Deep Learning Lab' },
  { number: 'CS-102', name: 'Smart Classroom 102', buildingId: 'cse-it', floorIndex: 1, type: 'classroom', capacity: 60, occupancy: 0, projector: true, ac: true, smartboard: true, fans: 6, corridorSide: 'north', corridorSlot: 1, nextSlot: '10:30 - 11:30', nextSubject: 'Cloud Natives' },
  { number: 'CS-103', name: 'Networks & Security Lab', buildingId: 'cse-it', floorIndex: 1, type: 'computer_lab', capacity: 40, occupancy: 34, projector: true, ac: true, computers: 40, fans: 4, corridorSide: 'south', corridorSlot: 0, slot: '09:30 - 10:30', subject: 'Computer Networks Lab', department: 'CSE', faculty: 'Dr. Malathi V.' },
  { number: 'CS-104', name: 'Classroom 104', buildingId: 'cse-it', floorIndex: 1, type: 'classroom', capacity: 55, occupancy: 20, projector: true, ac: false, fans: 4, corridorSide: 'south', corridorSlot: 1, slot: '09:30 - 10:30', subject: 'UI/UX Design Seminar', department: 'IT', faculty: 'Prof. Aarthi B.' },

  { number: 'CS-201', name: 'Cloud Computing Lab', buildingId: 'cse-it', floorIndex: 2, type: 'computer_lab', capacity: 50, occupancy: 0, projector: true, ac: true, computers: 50, fans: 4, corridorSide: 'north', corridorSlot: 0, nextSlot: '13:30 - 14:30', nextSubject: 'DevOps Workshop' },
  { number: 'CS-202', name: 'Classroom 202', buildingId: 'cse-it', floorIndex: 2, type: 'classroom', capacity: 60, occupancy: 51, projector: true, ac: true, fans: 6, corridorSide: 'north', corridorSlot: 1, slot: '09:30 - 10:30', subject: 'Theory of Computation', department: 'CSE', faculty: 'Prof. Janani S.' },
  { number: 'CS-203', name: 'Project Hub 203', buildingId: 'cse-it', floorIndex: 2, type: 'classroom', capacity: 35, occupancy: 11, projector: true, ac: true, smartboard: true, fans: 4, corridorSide: 'south', corridorSlot: 0, slot: '09:30 - 10:30', subject: 'Capstone Mentoring', department: 'CSE', faculty: 'Dr. Kalaivani M.' },
  { number: 'CS-204', name: 'Classroom 204', buildingId: 'cse-it', floorIndex: 2, type: 'classroom', capacity: 60, occupancy: 0, projector: true, ac: false, fans: 6, corridorSide: 'south', corridorSlot: 1, nextSlot: '11:30 - 12:30', nextSubject: 'Software Testing' },

  { number: 'CS-301', name: 'CS Seminar Suite', buildingId: 'cse-it', floorIndex: 3, type: 'seminar_hall', capacity: 90, occupancy: 0, projector: true, ac: true, smartboard: true, micSystem: true, fans: 6, corridorSide: 'north', corridorSlot: 0, reservedSlot: '14:30 - 15:30', reservedTitle: 'Hackathon Briefing' },
  { number: 'CS-302', name: 'GPU Computing Lab', buildingId: 'cse-it', floorIndex: 3, type: 'computer_lab', capacity: 32, occupancy: 18, projector: true, ac: true, computers: 32, fans: 4, corridorSide: 'north', corridorSlot: 1, slot: '09:30 - 10:30', subject: 'Computer Vision Lab', department: 'AI&DS', faculty: 'Dr. Geetha S.' },
  { number: 'CS-303', name: 'Classroom 303', buildingId: 'cse-it', floorIndex: 3, type: 'classroom', capacity: 60, occupancy: 0, projector: true, ac: true, fans: 6, corridorSide: 'south', corridorSlot: 0, nextSlot: '13:30 - 14:30', nextSubject: 'Big Data Analytics' },
  { number: 'CS-304', name: 'Faculty Lounge', buildingId: 'cse-it', floorIndex: 3, type: 'faculty', capacity: 14, occupancy: 3, ac: true, fans: 2, corridorSide: 'south', corridorSlot: 1 },

  // ECE & EEE BLOCK (3 floors, 4 rooms each = 12 rooms)
  { number: 'EC-G01', name: 'Analog Circuits Lab', buildingId: 'ece-eee', floorIndex: 0, type: 'electronics_lab', capacity: 40, occupancy: 28, projector: false, ac: true, fans: 4, corridorSide: 'north', corridorSlot: 0, slot: '09:30 - 10:30', subject: 'Linear Integrated Circuits', department: 'ECE', faculty: 'Dr. Uma M.' },
  { number: 'EC-G02', name: 'Electrical Machines Hall', buildingId: 'ece-eee', floorIndex: 0, type: 'electronics_lab', capacity: 50, occupancy: 0, projector: true, ac: false, fans: 6, corridorSide: 'north', corridorSlot: 1, nextSlot: '11:30 - 12:30', nextSubject: 'Power Systems Lab' },
  { number: 'EC-G03', name: 'Classroom G03', buildingId: 'ece-eee', floorIndex: 0, type: 'classroom', capacity: 60, occupancy: 45, projector: true, ac: false, fans: 6, corridorSide: 'south', corridorSlot: 0, slot: '09:30 - 10:30', subject: 'Circuit Theory', department: 'EEE', faculty: 'Prof. Nithya S.' },
  { number: 'EC-G04', name: 'ECE Faculty Room', buildingId: 'ece-eee', floorIndex: 0, type: 'faculty', capacity: 14, occupancy: 5, ac: true, fans: 2, corridorSide: 'south', corridorSlot: 1 },

  { number: 'EC-101', name: 'VLSI Design Lab', buildingId: 'ece-eee', floorIndex: 1, type: 'computer_lab', capacity: 40, occupancy: 0, projector: true, ac: true, computers: 40, fans: 4, corridorSide: 'north', corridorSlot: 0, nextSlot: '13:30 - 14:30', nextSubject: 'VLSI Simulation' },
  { number: 'EC-102', name: 'Classroom 102', buildingId: 'ece-eee', floorIndex: 1, type: 'classroom', capacity: 60, occupancy: 0, projector: true, ac: true, fans: 6, corridorSide: 'north', corridorSlot: 1, nextSlot: '10:30 - 11:30', nextSubject: 'Digital Signal Processing' },
  { number: 'EC-103', name: 'Microprocessors Lab', buildingId: 'ece-eee', floorIndex: 1, type: 'electronics_lab', capacity: 38, occupancy: 16, projector: true, ac: true, computers: 20, fans: 4, corridorSide: 'south', corridorSlot: 0, slot: '09:30 - 10:30', subject: 'Embedded Systems Lab', department: 'ECE', faculty: 'Prof. Ramya C.' },
  { number: 'EC-104', name: 'Classroom 104', buildingId: 'ece-eee', floorIndex: 1, type: 'classroom', capacity: 55, occupancy: 44, projector: false, ac: false, fans: 6, corridorSide: 'south', corridorSlot: 1, slot: '09:30 - 10:30', subject: 'Control Systems', department: 'EEE', faculty: 'Dr. Bhargavi P.', conflict: true, conflictReason: 'Lab batch overlap at 10:30 slot' },

  { number: 'EC-201', name: 'IoT & Robotics Studio', buildingId: 'ece-eee', floorIndex: 2, type: 'electronics_lab', capacity: 40, occupancy: 0, projector: true, ac: true, smartboard: true, computers: 25, fans: 4, corridorSide: 'north', corridorSlot: 0, nextSlot: '14:30 - 15:30', nextSubject: 'Smart Sensor Prototyping' },
  { number: 'EC-202', name: 'Classroom 202', buildingId: 'ece-eee', floorIndex: 2, type: 'classroom', capacity: 60, occupancy: 26, projector: true, ac: true, fans: 6, corridorSide: 'north', corridorSlot: 1, slot: '09:30 - 10:30', subject: 'Wireless Communication', department: 'ECE', faculty: 'Prof. Karpagam V.' },
  { number: 'EC-203', name: 'Classroom 203', buildingId: 'ece-eee', floorIndex: 2, type: 'classroom', capacity: 60, occupancy: 0, projector: true, ac: true, fans: 6, corridorSide: 'south', corridorSlot: 0, nextSlot: '13:30 - 14:30', nextSubject: 'Antenna & Wave Propagation' },
  { number: 'EC-204', name: 'Seminar Room 204', buildingId: 'ece-eee', floorIndex: 2, type: 'seminar_hall', capacity: 65, occupancy: 0, projector: true, ac: true, micSystem: true, fans: 4, corridorSide: 'south', corridorSlot: 1 },

  // SCIENCE & HUMANITIES BLOCK (3 floors, 3 rooms each = 9 rooms)
  { number: 'SH-G01', name: 'Applied Physics Lab', buildingId: 'science-humanities', floorIndex: 0, type: 'science_lab', capacity: 45, occupancy: 30, projector: false, ac: false, fans: 6, corridorSide: 'north', corridorSlot: 0, slot: '09:30 - 10:30', subject: 'Optics & Laser Lab', department: 'S&H', faculty: 'Dr. Vijayalakshmi N.' },
  { number: 'SH-G02', name: 'Chemistry Lab', buildingId: 'science-humanities', floorIndex: 0, type: 'science_lab', capacity: 45, occupancy: 0, projector: false, ac: false, fans: 6, corridorSide: 'north', corridorSlot: 1, nextSlot: '13:30 - 14:30', nextSubject: 'Water Analysis Lab' },
  { number: 'SH-G03', name: 'Freshmen Lecture Hall G03', buildingId: 'science-humanities', floorIndex: 0, type: 'classroom', capacity: 70, occupancy: 0, projector: true, ac: true, fans: 6, corridorSide: 'south', corridorSlot: 0, nextSlot: '11:30 - 12:30', nextSubject: 'Engineering Mechanics' },

  { number: 'SH-101', name: 'Language & Comm Lab', buildingId: 'science-humanities', floorIndex: 1, type: 'computer_lab', capacity: 40, occupancy: 20, projector: true, ac: true, computers: 40, micSystem: true, fans: 4, corridorSide: 'north', corridorSlot: 0, slot: '09:30 - 10:30', subject: 'Business Communication', department: 'S&H', faculty: 'Prof. Hemalatha D.' },
  { number: 'SH-102', name: 'Classroom 102', buildingId: 'science-humanities', floorIndex: 1, type: 'classroom', capacity: 60, occupancy: 50, projector: true, ac: false, fans: 6, corridorSide: 'north', corridorSlot: 1, slot: '09:30 - 10:30', subject: 'Matrices & Calculus', department: 'S&H', faculty: 'Dr. Renuka S.' },
  { number: 'SH-103', name: 'Classroom 103', buildingId: 'science-humanities', floorIndex: 1, type: 'classroom', capacity: 60, occupancy: 0, projector: true, ac: true, fans: 6, corridorSide: 'south', corridorSlot: 0, nextSlot: '14:30 - 15:30', nextSubject: 'Environmental Science' },

  { number: 'SH-201', name: 'Classroom 201', buildingId: 'science-humanities', floorIndex: 2, type: 'classroom', capacity: 60, occupancy: 0, projector: true, ac: false, fans: 6, corridorSide: 'north', corridorSlot: 0 },
  { number: 'SH-202', name: 'Tutorial Studio 202', buildingId: 'science-humanities', floorIndex: 2, type: 'classroom', capacity: 36, occupancy: 9, projector: false, ac: false, fans: 4, corridorSide: 'north', corridorSlot: 1, slot: '09:30 - 10:30', subject: 'Bridge Course Coaching', department: 'S&H', faculty: 'Prof. Subha K.' },
  { number: 'SH-203', name: 'Humanities Faculty Room', buildingId: 'science-humanities', floorIndex: 2, type: 'faculty', capacity: 12, occupancy: 4, ac: true, fans: 2, corridorSide: 'south', corridorSlot: 0 },

  // CENTRAL LIBRARY & SEMINAR CENTRE (2 floors, 3 rooms each = 6 rooms)
  { number: 'CL-G01', name: 'Main Reading Hall', buildingId: 'library-centre', floorIndex: 0, type: 'library_hall', capacity: 100, occupancy: 42, projector: false, ac: true, fans: 8, corridorSide: 'north', corridorSlot: 0, slot: '09:30 - 10:30', subject: 'Open Quiet Study', department: 'Library', faculty: 'Chief Librarian' },
  { number: 'CL-G02', name: 'Digital Reference Lab', buildingId: 'library-centre', floorIndex: 0, type: 'computer_lab', capacity: 35, occupancy: 0, projector: true, ac: true, computers: 35, fans: 4, corridorSide: 'north', corridorSlot: 1, nextSlot: '13:30 - 14:30', nextSubject: 'NPTEL Digital Access' },
  { number: 'CL-G03', name: 'Archive & Discussion Room', buildingId: 'library-centre', floorIndex: 0, type: 'classroom', capacity: 28, occupancy: 0, projector: true, ac: true, smartboard: true, fans: 2, corridorSide: 'south', corridorSlot: 0 },

  { number: 'CL-101', name: 'Arunachala Auditorium', buildingId: 'library-centre', floorIndex: 1, type: 'seminar_hall', capacity: 150, occupancy: 0, projector: true, ac: true, smartboard: true, micSystem: true, fans: 10, corridorSide: 'north', corridorSlot: 0, nextSlot: '15:30 - 16:30', nextSubject: 'Cultural Club Orientation' },
  { number: 'CL-102', name: 'Executive Conference Hall', buildingId: 'library-centre', floorIndex: 1, type: 'seminar_hall', capacity: 40, occupancy: 14, projector: true, ac: true, smartboard: true, micSystem: true, fans: 4, corridorSide: 'north', corridorSlot: 1, slot: '09:30 - 10:30', subject: 'IQAC Quality Review', department: 'Admin', faculty: 'Principal & Deans' },
  { number: 'CL-103', name: 'Multimedia Viewing Room', buildingId: 'library-centre', floorIndex: 1, type: 'classroom', capacity: 50, occupancy: 0, projector: true, ac: true, smartboard: true, fans: 4, corridorSide: 'south', corridorSlot: 0 },
];

export function createInitialRooms(): Room[] {
  return ROOM_SEEDS.map((seed) => {
    const timetable = [];
    if (seed.slot && seed.subject) {
      timetable.push({
        id: `${seed.number}-cur`,
        slot: seed.slot,
        subject: seed.subject,
        department: seed.department ?? 'General',
        faculty: seed.faculty ?? 'Faculty Member',
        expectedStudents: seed.occupancy || Math.round(seed.capacity * 0.7),
      });
    }
    if (seed.reservedSlot && seed.reservedTitle) {
      timetable.push({
        id: `${seed.number}-res`,
        slot: seed.reservedSlot,
        subject: seed.reservedTitle,
        department: 'Campus Event',
        faculty: 'Student Council',
        expectedStudents: Math.round(seed.capacity * 0.6),
        isReservation: true,
      });
    }
    if (seed.nextSlot && seed.nextSubject) {
      timetable.push({
        id: `${seed.number}-nxt`,
        slot: seed.nextSlot,
        subject: seed.nextSubject,
        department: seed.department ?? 'Academic',
        faculty: seed.faculty ?? 'Assigned Faculty',
        expectedStudents: Math.round(seed.capacity * 0.75),
      });
    }

    const isReserved = Boolean(seed.reservedSlot && seed.occupancy === 0);
    return {
      id: `${seed.buildingId}-${seed.number}`.toLowerCase(),
      number: seed.number,
      name: seed.name,
      buildingId: seed.buildingId,
      floorIndex: seed.floorIndex,
      type: seed.type,
      capacity: seed.capacity,
      occupancy: seed.occupancy,
      status: computeRoomStatus(seed.occupancy, seed.capacity, isReserved),
      equipment: {
        projector: Boolean(seed.projector),
        ac: Boolean(seed.ac),
        smartboard: Boolean(seed.smartboard),
        computers: seed.computers ?? 0,
        micSystem: Boolean(seed.micSystem),
        fans: seed.fans ?? 4,
      },
      timetable,
      corridorSide: seed.corridorSide,
      corridorSlot: seed.corridorSlot,
      hasConflict: Boolean(seed.conflict),
      conflictReason: seed.conflictReason,
    };
  });
}

export function getRoomTypeLabel(type: RoomType): string {
  switch (type) {
    case 'classroom':
      return 'Classroom';
    case 'computer_lab':
      return 'Computer Lab';
    case 'electronics_lab':
      return 'Electronics Lab';
    case 'science_lab':
      return 'Science Lab';
    case 'seminar_hall':
      return 'Seminar Hall';
    case 'library_hall':
      return 'Reading Hall';
    case 'faculty':
      return 'Faculty Room';
  }
}

export function getStatusLabel(status: RoomStatus): string {
  switch (status) {
    case 'available':
      return 'Available';
    case 'partial':
      return 'Partially Occupied';
    case 'occupied':
      return 'Occupied';
    case 'reserved':
      return 'Reserved';
  }
}

export function getBuildingById(id: string): Building | undefined {
  return CAMPUS_BUILDINGS.find((b) => b.id === id);
}
