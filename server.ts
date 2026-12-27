import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { CAMPUS_BUILDINGS } from './src/data/campusData.ts';
import { allocateRooms } from './src/lib/allocator.ts';
import type { AllocationConstraints, Room, TimeSlot } from './src/types/campus.ts';
import { TIME_SLOTS } from './src/types/campus.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const VALID_BUILDING_IDS = new Set(CAMPUS_BUILDINGS.map((b) => b.id));
const VALID_ROOM_TYPES = new Set([
  'classroom',
  'computer_lab',
  'electronics_lab',
  'science_lab',
  'seminar_hall',
  'library_hall',
  'faculty',
]);
const VALID_EQUIPMENT = new Set(['projector', 'ac', 'smartboard', 'computers', 'micSystem']);
const VALID_SLOTS = new Set<string>(TIME_SLOTS);

function sanitizeRoom(raw: unknown): Room | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.number !== 'string' || typeof r.buildingId !== 'string') {
    return null;
  }
  const capacity = Number(r.capacity);
  const occupancy = Number(r.occupancy);
  const floorIndex = Number(r.floorIndex);
  if (!Number.isFinite(capacity) || !Number.isFinite(occupancy) || !Number.isFinite(floorIndex)) {
    return null;
  }
  const eq = (r.equipment && typeof r.equipment === 'object' ? r.equipment : {}) as Record<string, unknown>;
  const tt = Array.isArray(r.timetable) ? r.timetable : [];
  return {
    id: r.id,
    number: r.number,
    name: typeof r.name === 'string' ? r.name : r.number,
    buildingId: r.buildingId,
    floorIndex: Math.max(0, Math.min(10, Math.round(floorIndex))),
    type: typeof r.type === 'string' && VALID_ROOM_TYPES.has(r.type) ? (r.type as Room['type']) : 'classroom',
    capacity: Math.max(1, Math.min(500, Math.round(capacity))),
    occupancy: Math.max(0, Math.min(500, Math.round(occupancy))),
    status:
      r.status === 'available' || r.status === 'partial' || r.status === 'occupied' || r.status === 'reserved'
        ? r.status
        : occupancy === 0
          ? 'available'
          : 'partial',
    equipment: {
      projector: Boolean(eq.projector),
      ac: Boolean(eq.ac),
      smartboard: Boolean(eq.smartboard),
      computers: Number.isFinite(Number(eq.computers)) ? Math.max(0, Math.round(Number(eq.computers))) : 0,
      micSystem: Boolean(eq.micSystem),
      fans: Number.isFinite(Number(eq.fans)) ? Math.max(0, Math.round(Number(eq.fans))) : 4,
    },
    timetable: tt
      .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
      .map((t, i) => ({
        id: typeof t.id === 'string' ? t.id : `${r.id}-tt-${i}`,
        slot: typeof t.slot === 'string' && VALID_SLOTS.has(t.slot) ? (t.slot as TimeSlot) : '09:30 - 10:30',
        subject: typeof t.subject === 'string' ? t.subject.slice(0, 120) : 'Class',
        department: typeof t.department === 'string' ? t.department.slice(0, 60) : 'General',
        faculty: typeof t.faculty === 'string' ? t.faculty.slice(0, 80) : 'Faculty',
        expectedStudents: Number.isFinite(Number(t.expectedStudents)) ? Math.max(0, Math.round(Number(t.expectedStudents))) : 0,
        isReservation: Boolean(t.isReservation),
      })),
    corridorSide: r.corridorSide === 'south' ? 'south' : 'north',
    corridorSlot: Number.isFinite(Number(r.corridorSlot)) ? Math.max(0, Math.round(Number(r.corridorSlot))) : 0,
    hasConflict: Boolean(r.hasConflict),
    conflictReason: typeof r.conflictReason === 'string' ? r.conflictReason.slice(0, 200) : undefined,
  };
}

function sanitizeConstraints(raw: Record<string, unknown>): AllocationConstraints {
  const out: AllocationConstraints = {
    requiredEquipment: [],
    timeSlots: [],
    limit: 5,
  };

  if (typeof raw.minCapacity === 'number' && Number.isFinite(raw.minCapacity) && raw.minCapacity > 0) {
    out.minCapacity = Math.min(300, Math.round(raw.minCapacity));
  }
  if (typeof raw.buildingId === 'string' && VALID_BUILDING_IDS.has(raw.buildingId)) {
    out.buildingId = raw.buildingId;
  }
  if (typeof raw.roomType === 'string' && VALID_ROOM_TYPES.has(raw.roomType)) {
    out.roomType = raw.roomType as Room['type'];
  }
  if (typeof raw.floorIndex === 'number' && Number.isFinite(raw.floorIndex) && raw.floorIndex >= 0 && raw.floorIndex <= 3) {
    out.floorIndex = Math.round(raw.floorIndex);
  }
  if (Array.isArray(raw.requiredEquipment)) {
    out.requiredEquipment = raw.requiredEquipment.filter(
      (item): item is NonNullable<AllocationConstraints['requiredEquipment']>[number] =>
        typeof item === 'string' && VALID_EQUIPMENT.has(item),
    );
  }
  if (Array.isArray(raw.timeSlots)) {
    out.timeSlots = raw.timeSlots.filter(
      (slot): slot is TimeSlot => typeof slot === 'string' && VALID_SLOTS.has(slot),
    );
  }
  const validIntents = ['find_empty', 'find_available', 'underutilized', 'equipment_search', 'lab_search', 'general_info'];
  if (typeof raw.intent === 'string' && validIntents.includes(raw.intent)) {
    out.intent = raw.intent as AllocationConstraints['intent'];
  }
  if (typeof raw.limit === 'number' && Number.isFinite(raw.limit)) {
    out.limit = Math.max(1, Math.min(10, Math.round(raw.limit)));
  }
  if (typeof raw.preferUnderutilized === 'boolean') {
    out.preferUnderutilized = raw.preferUnderutilized;
  }
  return out;
}

const CONSTRAINT_SCHEMA = {
  type: 'object',
  properties: {
    minCapacity: { type: 'integer', description: 'Minimum seat capacity requested, or 0 if unspecified.' },
    buildingId: {
      type: 'string',
      description: 'One of: main-academic, cse-it, ece-eee, science-humanities, library-centre, or empty string if any building.',
    },
    roomType: {
      type: 'string',
      description: 'One of: classroom, computer_lab, electronics_lab, science_lab, seminar_hall, library_hall, faculty, or empty string if unspecified.',
    },
    floorIndex: {
      type: 'integer',
      description: '0 for Ground, 1 for First, 2 for Second, 3 for Third, or -1 if unspecified.',
    },
    requiredEquipment: {
      type: 'array',
      items: { type: 'string' },
      description: 'Subset of: projector, ac, smartboard, computers, micSystem.',
    },
    timeSlots: {
      type: 'array',
      items: { type: 'string' },
      description: 'Subset of: 08:30 - 09:30, 09:30 - 10:30, 10:30 - 11:30, 11:30 - 12:30, 13:30 - 14:30, 14:30 - 15:30, 15:30 - 16:30.',
    },
    intent: {
      type: 'string',
      description: 'One of: find_empty, find_available, underutilized, equipment_search, lab_search, general_info.',
    },
    limit: {
      type: 'integer',
      description: 'How many rooms to recommend (1-10). Default 5.',
    },
    preferUnderutilized: {
      type: 'boolean',
      description: 'True if user asks for underutilized or least-occupied rooms.',
    },
    assistantIntro: {
      type: 'string',
      description: 'A brief 1-2 sentence helpful explanation summarizing what you are searching for, in plain natural language.',
    },
  },
  required: ['intent', 'limit', 'assistantIntro'],
} as const;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', hasGeminiKey: Boolean(getGeminiClient()) });
  });

  app.post('/api/copilot', async (req: Request, res: Response) => {
    try {
      const body = req.body as Record<string, unknown> | undefined;
      const query = typeof body?.query === 'string' ? body.query.trim().slice(0, 500) : '';
      if (!query) {
        res.status(400).json({ error: 'Please enter a campus question or room request.' });
        return;
      }

      const rawRooms = Array.isArray(body?.rooms) ? body.rooms : [];
      const rooms: Room[] = rawRooms.map(sanitizeRoom).filter((r): r is Room => r !== null);
      if (rooms.length === 0) {
        res.status(400).json({ error: 'Campus room dataset is missing from the request.' });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error:
            'Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to enable natural-language allocation with Campus Copilot.',
        });
        return;
      }

      const systemInstruction = `You are Campus Copilot for Arunachala College of Engineering for Women.
Your job is to convert the user's natural-language room request into structured allocation constraints.
Available buildings:
- main-academic (Main Academic Block, 4 floors: 0-3)
- cse-it (CS & IT Innovation Block, 4 floors: 0-3)
- ece-eee (ECE & EEE Block, 3 floors: 0-2)
- science-humanities (Science & Humanities Block, 3 floors: 0-2)
- library-centre (Central Library & Seminar Centre, 2 floors: 0-1)

Available room types: classroom, computer_lab, electronics_lab, science_lab, seminar_hall, library_hall, faculty.
Available equipment keys: projector, ac, smartboard, computers, micSystem.
Available time slots: ${TIME_SLOTS.join(', ')}.
Map phrases like "10 AM to 12 PM" to ["10:30 - 11:30", "11:30 - 12:30"].
Map "empty" requests to intent "find_empty".
Map "underutilized" or "low occupancy" requests to intent "underutilized" and preferUnderutilized true.
Do NOT invent room numbers; our constraint solver will select and score the best matching rooms.`;

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: query,
        system_instruction: systemInstruction,
        store: false,
        generation_config: {
          thinking_level: 'low',
        },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: CONSTRAINT_SCHEMA,
        },
      });

      const rawJson = interaction.output_text?.trim();
      if (!rawJson) {
        res.status(502).json({ error: 'Gemini returned an empty response. Please try rephrasing your request.' });
        return;
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawJson) as Record<string, unknown>;
      } catch {
        res.status(502).json({ error: 'Could not parse structured constraints from the AI response.' });
        return;
      }

      const normalizedInput: Record<string, unknown> = {
        ...parsed,
        minCapacity: typeof parsed.minCapacity === 'number' && parsed.minCapacity > 0 ? parsed.minCapacity : undefined,
        buildingId: typeof parsed.buildingId === 'string' && parsed.buildingId !== '' ? parsed.buildingId : undefined,
        roomType: typeof parsed.roomType === 'string' && parsed.roomType !== '' ? parsed.roomType : undefined,
        floorIndex: typeof parsed.floorIndex === 'number' && parsed.floorIndex >= 0 ? parsed.floorIndex : undefined,
      };

      const constraints = sanitizeConstraints(normalizedInput);
      const recommendations = allocateRooms(rooms, CAMPUS_BUILDINGS, constraints);

      const intro =
        typeof parsed.assistantIntro === 'string' && parsed.assistantIntro.trim()
          ? parsed.assistantIntro.trim()
          : 'I evaluated capacity, equipment, and timetable constraints across campus.';

      const replyText =
        recommendations.length > 0
          ? `${intro} Found ${recommendations.length} matching ${recommendations.length === 1 ? 'room' : 'rooms'} ranked by capacity fit, availability, and conflict-free schedule.`
          : `${intro} No rooms strictly matched every constraint right now. Try relaxing the capacity, equipment, or building filter.`;

      res.json({
        reply: replyText,
        constraints,
        recommendations,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Unexpected server error while querying Campus Copilot.';
      console.error('[/api/copilot error]', message);
      if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(message)) {
        res.status(401).json({
          error: 'Please check your GEMINI_API_KEY in the Settings > Secrets panel.',
        });
        return;
      }
      if (/RESOURCE_EXHAUSTED|429/i.test(message)) {
        res.status(429).json({
          error: 'API quota reached. Please wait a moment or check your billing-enabled API key in Settings > Secrets.',
        });
        return;
      }
      res.status(500).json({ error: `Campus Copilot encountered an error: ${message}` });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Campus Copilot server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
