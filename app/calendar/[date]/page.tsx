'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import DiaryForm from '../../components/DiaryForm'
import EntryList from '../../components/EntryList'
import useAuth from '../../hooks/useAuth'
import { teamInfo } from '../../data/teams'

export default function CalendarDatePage() {
  const API_URL = process.env.NEXT_PUBLIC_API_URL
  const params = useParams()
  const router = useRouter()
  const date = (params?.date as string) || ''
  const { user, loading } = useAuth()

  const teamColor = teamInfo[user?.preferredTeam || '']?.color || '#2563eb'
  const rgba = (hex: string, a: number) => {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex)
    if (!m) return `rgba(37,99,235,${a})`
    const r = parseInt(m[1], 16), g = parseInt(m[2], 16), b = parseInt(m[3], 16)
    return `rgba(${r}, ${g}, ${b}, ${a})`
  }

  const [matches, setMatches] = useState<any[]>([])
  const [entries, setEntries] = useState<any[]>([])

  const load = async () => {
    // 경기
    const mr = await fetch(`${API_URL}/matches?date=${date}`, { credentials: 'include' })
    const md = await mr.json()
    if (md?.success) setMatches(md.matches); else setMatches([])
    // 일기
    const er = await fetch(`${API_URL}/entries?date=${date}`, { credentials: 'include' })
    const ed = await er.json()
    if (ed?.success) setEntries(ed.entries); else setEntries([])
  }

  // 인증 가드
  useEffect(() => {
    if (!loading && !user) router.push('/')
  }, [loading, user, router])

  useEffect(() => { if (date && user) load() }, [date, user])

  const onDelete = async (id: string) => {
    if (!confirm('삭제하시겠습니까?')) return
    const r = await fetch(`${API_URL}/entries/${id}`, { method: 'DELETE', credentials: 'include' })
    if (r.ok) load(); else alert('삭제 실패')
  }

  if (loading || !user) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <div className="text-gray-600">로딩 중...</div>
      </main>
    )
  }

  return (
    <main className="min-h-screen flex flex-col items-center py-8" style={{ backgroundColor: teamColor }}>
      <div className="w-full max-w-3xl flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">{date} 경기/일기</h1>
        <button onClick={() => history.back()} className="px-3 py-1 rounded border hover:shadow text-white" style={{ borderColor: 'rgba(255,255,255,0.8)' }}>
          뒤로
        </button>
      </div>

      <section className="w-full max-w-3xl mb-6 bg-white rounded-lg shadow p-4">
        <h2 className="text-lg font-bold mb-2" style={{ color: teamColor }}>경기 일정</h2>
        {matches.length === 0 ? (
          <div className="text-gray-500">등록된 경기가 없습니다.</div>
        ) : (
          <ul className="list-disc pl-5">
            {matches.map((m: any) => (
              <li key={m._id} className="py-1">{m.time ? `${m.time} ` : ''}{m.teamA} vs {m.teamB}{m.stadium ? ` @${m.stadium}` : ''}</li>
            ))}
          </ul>
        )}
      </section>

      <DiaryForm date={date} onSubmitted={load} themeColor={teamColor} />

      <section className="mt-6 w-full flex flex-col items-center">
        <EntryList entries={entries} onDelete={onDelete} />
      </section>
    </main>
  )
}
