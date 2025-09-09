'use client'

import { useEffect, useState } from 'react'
import useAuth from '../hooks/useAuth'
import { useRouter } from 'next/navigation'
import CalendarGrid from './CalendarGrid'
import { teamInfo } from '../data/teams'


interface HomeScreenProps {
  favoriteTeam: string // 로그인 시 받아온 선호 팀 (현재 화면에서는 사용하지 않음)
  onLogout?: () => void
}

export default function HomeScreen({ favoriteTeam, onLogout }: HomeScreenProps) {
  const { signOut } = useAuth()
  const router = useRouter()
  const API_URL = process.env.NEXT_PUBLIC_API_URL

  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth() + 1)
  const [matchDays, setMatchDays] = useState<Record<string, number>>({})
  const [matchCount, setMatchCount] = useState(0)
  const [entryCount, setEntryCount] = useState(0)
  const [isSyncing, setIsSyncing] = useState(false)

  // 월/년 선택 팝오버 상태
  const [pickerOpen, setPickerOpen] = useState(false)
  const [pickYear, setPickYear] = useState(year)
  const [pickMonth, setPickMonth] = useState(month)

  const teamColor = teamInfo[favoriteTeam]?.color || '#1f2937' // default gray-800
  const teamEmblem = teamInfo[favoriteTeam]?.emblem

  function pad(n: number) { return n < 10 ? `0${n}` : String(n) }

  const rgba = (hex: string, a: number) => {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
    if (!m) return `rgba(31, 41, 55, ${a})`
    const r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16)
    return `rgba(${r}, ${g}, ${b}, ${a})`
  }

  const loadMatches = async (y: number, m: number) => {
    const ym = `${y}-${pad(m)}`
    
    // 1) 월간 매치 조회
    setIsSyncing(true)
    try {
      const res = await fetch(`${API_URL}/matches?month=${ym}`, { credentials: 'include' })
      const data = await res.json()
      
      if (data?.success && Array.isArray(data.matches) && data.matches.length > 0) {
        const map: Record<string, number> = {}
        for (const match of data.matches) map[match.date] = (map[match.date] || 0) + 1
        setMatchDays(map)
        setMatchCount(data.matches.length)
        return
      }

      // 2) 비어있으면 NAVER 동기화 트리거 후 재조회
      try {
        await fetch(`${API_URL}/sync/naver?month=${ym}`)
        const res2 = await fetch(`${API_URL}/matches?month=${ym}`, { 
          credentials: 'include',
          headers: { 'Cache-Control': 'no-cache' } // 캐시 무시
        })
        const data2 = await res2.json()
        if (data2?.success && Array.isArray(data2.matches)) {
          const map: Record<string, number> = {}
          for (const match of data2.matches) map[match.date] = (map[match.date] || 0) + 1
          setMatchDays(map)
          setMatchCount(data2.matches.length)
        } else {
          setMatchDays({})
          setMatchCount(0)
        }
      } catch (e) {
        console.error('네이버 동기화 오류:', e)
        setMatchDays({})
        setMatchCount(0)
      }
    } finally {
      setIsSyncing(false)
    }
  }

  const loadEntries = async (y: number, m: number) => {
    const ym = `${y}-${pad(m)}`
    const res = await fetch(`${API_URL}/entries?month=${ym}`, { credentials: 'include' })
    const data = await res.json()
    if (data?.success) {
      setEntryCount((data.entries || []).length)
    } else {
      setEntryCount(0)
    }
  }

  useEffect(() => {
    loadMatches(year, month)
    loadEntries(year, month)
  }, [year, month])

  const onPrevMonth = () => {
    let y = year, m = month - 1
    if (m < 1) { m = 12; y -= 1 }
    setYear(y); setMonth(m)
  }

  const onNextMonth = () => {
    let y = year, m = month + 1
    if (m > 12) { m = 1; y += 1 }
    setYear(y); setMonth(m)
  }

  const openPicker = () => {
    setPickYear(year)
    setPickMonth(month)
    setPickerOpen(true)
  }

  const applyPicker = () => {
    setYear(pickYear)
    setMonth(pickMonth)
    setPickerOpen(false)
  }

  const goToday = () => {
    const t = new Date()
    setYear(t.getFullYear())
    setMonth(t.getMonth() + 1)
    setPickerOpen(false)
  }

  return (
    <div className="min-h-screen flex flex-col items-center px-4 py-8" style={{ backgroundColor: teamColor }}>
      <div className="flex items-center justify-between w-full max-w-3xl mb-3">
        <div className="flex items-center gap-3">
          {teamEmblem && (
            <img src={teamEmblem} alt={`${favoriteTeam} 엠블럼`} className="w-10 h-10 rounded" />
          )}
          <h1 className="text-2xl font-bold text-white">{favoriteTeam} 나의 직관 일지</h1>
        </div>
        <button
          type="button"
          onClick={async () => {
            try {
              await signOut()
            } finally {
              onLogout && onLogout()
            }
          }}
          className="px-4 py-2 bg-white/90 text-gray-800 rounded hover:bg-white"
        >
          로그아웃
        </button>
      </div>

      {/* 월 타이틀 (클릭 시 연/월 선택) */}
      <div className="relative w-full max-w-3xl mb-3 text-center">
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              if (!pickerOpen) { setPickYear(year); setPickMonth(month); }
              setPickerOpen(v => !v)
            }}
            className="text-2xl md:text-3xl font-extrabold tracking-tight text-white underline decoration-white/40 underline-offset-4 hover:decoration-white"
            aria-haspopup="menu"
            aria-expanded={pickerOpen}
          >
            {year}년 {month}월
          </button>
          <button
            type="button"
            onClick={goToday}
            className="px-3 py-1.5 rounded-full bg-amber-400 text-amber-900 font-semibold shadow hover:bg-amber-500"
            aria-label="오늘로 이동"
          >
            오늘로
          </button>
        </div>

        {pickerOpen && (
          <div className="mt-3 mx-auto w-full max-w-3xl text-left">
            <div className="bg-white/95 backdrop-blur rounded-xl shadow-xl p-4 border border-gray-200 animate-[dropdown_120ms_ease-out]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-base font-bold text-gray-900">연/월 선택</h3>
                <div className="flex gap-2">
                  <button className="px-3 py-1.5 rounded border border-gray-300 text-gray-700" onClick={() => setPickerOpen(false)}>취소</button>
                  <button className="px-3 py-1.5 rounded text-white" style={{ backgroundColor: teamColor }} onClick={applyPicker}>적용</button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* 연 선택 */}
                <div>
                  <div className="text-sm font-semibold text-gray-700 mb-2">연도</div>
                  <div className="grid grid-cols-7 gap-2">
                    {[...Array(7)].map((_, i) => {
                      const base = today.getFullYear();
                      const y = base - 3 + i;
                      const checked = pickYear === y;
                      return (
                        <label
                          key={y}
                          className={"flex items-center justify-center gap-2 py-2 px-3 rounded-full border cursor-pointer text-sm font-medium transition-colors border-gray-200 text-gray-700 hover:bg-gray-50"}
                          style={checked ? { borderColor: teamColor, backgroundColor: rgba(teamColor, 0.1), color: teamColor } : undefined}
                        >
                          <input className="sr-only" type="radio" name="year-picker" checked={checked} onChange={() => setPickYear(y)} />
                          <span>{y}</span>
                        </label>
                      )
                    })}
                  </div>
                </div>

                {/* 월 선택 */}
                <div>
                  <div className="text-sm font-semibold text-gray-700 mb-2">월</div>
                  <div className="grid grid-cols-6 gap-2">
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(m => {
                      const checked = pickMonth === m;
                      return (
                        <label
                          key={m}
                          className={"flex items-center justify-center gap-2 py-2 px-3 rounded-full border cursor-pointer text-sm font-medium transition-colors border-gray-200 text-gray-700 hover:bg-gray-50"}
                          style={checked ? { borderColor: teamColor, backgroundColor: rgba(teamColor, 0.1), color: teamColor } : undefined}
                        >
                          <input className="sr-only" type="radio" name="month-picker" checked={checked} onChange={() => setPickMonth(m)} />
                          <span>{m}</span>
                        </label>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="w-full max-w-3xl mb-6 grid grid-cols-2 gap-3">
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="text-sm text-gray-800 font-semibold">이번 달 경기 수</div>
          <div className="mt-1 text-2xl font-semibold flex items-center gap-2">
            {isSyncing ? (
              <svg className="animate-spin h-5 w-5 text-gray-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
            ) : null}
            {matchCount}
          </div>
        </div>
        <div className="rounded-lg border border-gray-200 bg-white p-4">
          <div className="text-sm text-gray-800 font-semibold">내 일기 수 (직관 기록)</div>
          <div className="mt-1 text-2xl font-semibold">{entryCount}</div>
        </div>
      </div>

      <CalendarGrid
        year={year}
        month={month}
        onPrevMonth={onPrevMonth}
        onNextMonth={onNextMonth}
        matchDays={matchDays}
        themeColor={teamColor}
      />

    </div>
  )
}