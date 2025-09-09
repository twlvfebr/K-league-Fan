"use client";

import { useMemo } from "react";
import { useRouter } from "next/navigation";

type MatchDayMap = Record<string, number>; // 'YYYY-MM-DD' -> count

interface CalendarGridProps {
  year: number;
  month: number; // 1-12
  onPrevMonth: () => void;
  onNextMonth: () => void;
  matchDays?: MatchDayMap;
  themeColor?: string; // 팀 컬러로 강조
}

function pad(n: number) {
  return n < 10 ? `0${n}` : String(n);
}

export default function CalendarGrid({ year, month, onPrevMonth, onNextMonth, matchDays = {}, themeColor = '#2563eb' }: CalendarGridProps) {
  const router = useRouter();
  const today = new Date();

  const weeks = useMemo(() => {
    const first = new Date(year, month - 1, 1);
    const last = new Date(year, month, 0);
    const firstWeekday = first.getDay(); // 0(Sun)~6(Sat)
    const daysInMonth = last.getDate();

    const cells: Array<{ date: Date | null; inMonth: boolean }>[] = [];
    let week: Array<{ date: Date | null; inMonth: boolean }> = [];

    // leading blanks
    for (let i = 0; i < firstWeekday; i++) week.push({ date: null, inMonth: false });

    // month days
    for (let d = 1; d <= daysInMonth; d++) {
      week.push({ date: new Date(year, month - 1, d), inMonth: true });
      if (week.length === 7) {
        cells.push(week);
        week = [];
      }
    }

    // trailing blanks
    if (week.length) {
      while (week.length < 7) week.push({ date: null, inMonth: false });
      cells.push(week);
    }

    return cells;
  }, [year, month]);

  const yyyymm = `${year}-${pad(month)}`;
  const rgba = (hex: string, a: number) => {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!m) return `rgba(37, 99, 235, ${a})`; // default blue-600
    const r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16);
    return `rgba(${r}, ${g}, ${b}, ${a})`;
  }

  return (
    <div className="w-full max-w-3xl bg-white rounded-lg shadow p-4">
      <div className="grid grid-cols-3 items-center mb-4">
        <div className="justify-self-start">
          <button onClick={onPrevMonth} className="px-3 py-1 bg-gray-100 rounded hover:bg-gray-200">이전</button>
        </div>
        <h2 className="justify-self-center text-2xl md:text-3xl font-extrabold tracking-tight">{year}년 {month}월</h2>
        <div className="justify-self-end">
          <button onClick={onNextMonth} className="px-3 py-1 bg-gray-100 rounded hover:bg-gray-200">다음</button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-2 text-center text-sm font-semibold mb-2">
        <div style={{ color: themeColor }}>일</div>
        <div className="text-gray-600">월</div>
        <div className="text-gray-600">화</div>
        <div className="text-gray-600">수</div>
        <div className="text-gray-600">목</div>
        <div className="text-gray-600">금</div>
        <div style={{ color: themeColor }}>토</div>
      </div>

      <div className="grid grid-cols-7 gap-2">
        {weeks.map((w, wi) => (
          <div key={`w-${wi}`} className="contents">
            {w.map((cell, ci) => {
              if (!cell.date) return (
                <div key={`b-${wi}-${ci}`} className="h-14 md:h-20 bg-gray-50 rounded" />
              );
              const d = cell.date.getDate();
              const dateStr = `${yyyymm}-${pad(d)}`;
              const count = matchDays[dateStr] || 0;
              const has = count > 0;
              const isToday = (
                cell.date.getFullYear() === today.getFullYear() &&
                cell.date.getMonth() === today.getMonth() &&
                cell.date.getDate() === today.getDate()
              );
              const dow = cell.date.getDay(); // 0=Sun,6=Sat
              const dayColor = dow === 0 ? 'text-red-600' : (dow === 6 ? 'text-blue-600' : 'text-gray-700');
              return (
                <button
                  key={`d-${wi}-${ci}`}
                  onClick={() => router.push(`/calendar/${dateStr}`)}
                  className={`relative h-14 md:h-20 rounded border p-1.5 md:p-2 text-center focus:outline-none`}
                  style={{
                    borderColor: has ? themeColor : '#e5e7eb',
                    backgroundColor: has ? rgba(themeColor, 0.18) : '#ffffff'
                  }}
                >
                  <div
                    className={`inline-flex items-center justify-center w-7 h-7 md:w-8 md:h-8 rounded-full ${!isToday ? dayColor : ''} text-base md:text-lg font-semibold`}
                    style={isToday ? { backgroundColor: themeColor, color: '#fff' } : undefined}
                  >
                    {d}
                  </div>
                  {has && (
                    <div
                      className="absolute top-1 right-1 md:top-1.5 md:right-1.5 text-[10px] md:text-[11px] px-1.5 py-0.5 rounded-full text-white font-bold shadow"
                      style={{ backgroundColor: themeColor }}
                    >
                      {count}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
