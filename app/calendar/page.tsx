
'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import CalendarGrid from '../components/CalendarGrid'
import useAuth from '../hooks/useAuth'

function pad(n: number) { return n < 10 ? `0${n}` : String(n) }

export default function CalendarPage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL
  const router = useRouter()
  const { user, loading } = useAuth()
  const today = new Date()
  const [year, setYear] = useState(today.getFullYear())
  const [month, setMonth] = useState(today.getMonth() + 1) // 1-12
  const [matchDays, setMatchDays] = useState<Record<string, number>>({})

  // 인증 가드
  useEffect(() => {
    if (!loading && !user) {
      router.push('/')
    }
  }, [loading, user, router])

  const loadMatches = async (y: number, m: number) => {
    const ym = `${y}-${pad(m)}`
    const res = await fetch(`${API_URL}/matches?month=${ym}`, { credentials: 'include' })
    const data = await res.json()
    if (data?.success) {
      const map: Record<string, number> = {}
      for (const match of data.matches) {
        map[match.date] = (map[match.date] || 0) + 1
      }
      setMatchDays(map)
    } else {
      setMatchDays({})
    }
  }

  useEffect(() => { if (user) loadMatches(year, month) }, [year, month, user])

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

  if (loading || !user) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-gray-600">로딩 중...</div>
      </main>
    )
  }

  return (
    <main className="min-h-screen flex flex-col items-center py-8 bg-gradient-to-b from-blue-50 to-white">
      <h1 className="text-2xl font-bold mb-6">경기 일정 캘린더</h1>
      <CalendarGrid year={year} month={month} onPrevMonth={onPrevMonth} onNextMonth={onNextMonth} matchDays={matchDays} />
    </main>
  )
}
