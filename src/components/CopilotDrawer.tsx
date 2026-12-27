import { useState, useRef, useEffect } from 'react';
import { ArrowRight, Compass, Loader2, Send, X } from 'lucide-react';
import type { CopilotMessage, Room, RoomRecommendation } from '../types/campus';
import { getStatusLabel } from '../data/campusData';

interface CopilotDrawerProps {
  open: boolean;
  onClose: () => void;
  rooms: Room[];
  onNavigateToRoom: (rec: RoomRecommendation) => void;
  onHighlightRooms: (roomIds: string[]) => void;
}

const SUGGESTIONS = [
  'Find an empty classroom for 50 students',
  'Show available classrooms in the main building',
  'Find a computer lab available between 10 AM and 12 PM',
  'Which classrooms are currently underutilized?',
  'Find three classrooms with projectors',
];

export function CopilotDrawer({
  open,
  onClose,
  rooms,
  onNavigateToRoom,
  onHighlightRooms,
}: CopilotDrawerProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<CopilotMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      timestamp: 'Now',
      text: 'Ask for empty classrooms, labs, seating capacity, or equipment. I check live simulation constraints and highlight matching rooms directly in 3D.',
    },
  ]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, loading]);

  if (!open) return null;

  const submitQuery = async (queryText: string) => {
    const trimmed = queryText.trim();
    if (!trimmed || loading) return;

    const userMsg: CopilotMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const response = await fetch('/api/copilot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, rooms }),
      });

      const data = (await response.json()) as {
        reply?: string;
        recommendations?: RoomRecommendation[];
        constraints?: CopilotMessage['constraints'];
        error?: string;
      };

      if (!response.ok || data.error) {
        const errText = data.error ?? `Request failed (${response.status}).`;
        setMessages((prev) => [
          ...prev,
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: errText,
            error: errText,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          },
        ]);
        return;
      }

      const recs = data.recommendations ?? [];
      onHighlightRooms(recs.map((r) => r.roomId));

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: data.reply ?? 'Here are the best matching rooms.',
          recommendations: recs,
          constraints: data.constraints,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } catch {
      const errText = 'Could not reach the Campus Copilot service. Verify the app server is running.';
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: errText,
          error: errText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed right-5 bottom-24 z-40 w-[min(390px,calc(100vw-2.5rem))] h-[min(560px,calc(100vh-140px))] bg-[rgba(255,253,249,0.98)] border border-slate-900/12 rounded-2xl shadow-xl flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-4 py-3 border-b border-slate-200/80 flex items-center justify-between bg-[#f4f7fc]">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900">Campus Copilot</h2>
          <p className="text-[11px] text-slate-500">AI constraint-based room finder</p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors"
          aria-label="Close Campus Copilot"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto thin-scroll p-3.5 space-y-3">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            <div
              className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-[#2563eb] text-white'
                  : msg.error
                    ? 'bg-red-50 text-red-900 border border-red-200'
                    : 'bg-[#f1f5f9] text-slate-800'
              }`}
            >
              {msg.text}
            </div>

            {msg.recommendations && msg.recommendations.length > 0 && (
              <div className="mt-2 w-full space-y-2">
                {msg.recommendations.map((rec) => (
                  <button
                    key={rec.roomId}
                    type="button"
                    onClick={() => onNavigateToRoom(rec)}
                    className="w-full text-left bg-white border border-slate-200 hover:border-[#2563eb] rounded-xl p-3 transition-all shadow-xs hover:shadow-sm group"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono-num text-sm font-semibold text-slate-900">
                            {rec.roomNumber}
                          </span>
                          <span className="text-xs text-slate-500 truncate">
                            {rec.roomName}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {rec.buildingName} · {rec.floorLabel}
                        </p>
                      </div>
                      <span
                        className={`text-[11px] font-medium whitespace-nowrap ${
                          rec.status === 'available'
                            ? 'text-emerald-700'
                            : rec.status === 'partial'
                              ? 'text-amber-700'
                              : rec.status === 'reserved'
                                ? 'text-violet-700'
                                : 'text-red-700'
                        }`}
                      >
                        {getStatusLabel(rec.status)}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center justify-between text-[11px] text-slate-600 tabular-nums">
                      <span>
                        {rec.availableSeats} free / {rec.capacity} seats
                        {rec.equipmentSummary.length > 0
                          ? ` · ${rec.equipmentSummary.slice(0, 2).join(', ')}`
                          : ''}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[#2563eb] font-medium group-hover:translate-x-0.5 transition-transform whitespace-nowrap">
                        Enter
                        <ArrowRight className="w-3 h-3" />
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-2 text-xs text-slate-500 px-1 py-1">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563eb]" />
            <span>Checking capacity, equipment, and timetable constraints...</span>
          </div>
        )}
      </div>

      {/* Quick Prompts */}
      {messages.length <= 2 && (
        <div className="px-3.5 pb-2 flex gap-1.5 overflow-x-auto thin-scroll">
          {SUGGESTIONS.slice(0, 3).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => submitQuery(s)}
              className="shrink-0 text-[11px] px-2.5 py-1.5 rounded-lg bg-[#eff6ff] text-[#1d4ed8] hover:bg-[#dbeafe] transition-colors whitespace-nowrap"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submitQuery(input);
        }}
        className="p-3 border-t border-slate-200/80 bg-white flex items-center gap-2"
      >
        <Compass className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask for a classroom or lab..."
          className="flex-1 text-[13px] bg-transparent text-slate-900 placeholder:text-slate-400 outline-none"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="px-3 py-1.5 rounded-lg bg-[#2563eb] text-white text-xs font-medium hover:bg-[#1d4ed8] disabled:opacity-40 transition-colors flex items-center gap-1"
        >
          <Send className="w-3.5 h-3.5" />
          Ask
        </button>
      </form>
    </div>
  );
}
