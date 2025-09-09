'use client'

import { useState } from 'react'

interface DiaryFormProps {
  date: string // YYYY-MM-DD
  onSubmitted: () => void
  themeColor?: string
}

export default function DiaryForm({ date, onSubmitted, themeColor = '#2563eb' }: DiaryFormProps) {
  const API_URL = process.env.NEXT_PUBLIC_API_URL
  const [text, setText] = useState('')
  const [files, setFiles] = useState<FileList | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSubmitting(true)
    try {
      const fd = new FormData()
      fd.append('date', date)
      fd.append('text', text)
      if (files) {
        Array.from(files).forEach(f => fd.append('media', f))
      }
      const res = await fetch(`${API_URL}/entries`, {
        method: 'POST',
        body: fd,
        credentials: 'include',
      })
      if (!res.ok) throw new Error('등록 실패')
      setText('')
      setFiles(null)
      onSubmitted()
      alert('일기가 저장되었습니다.')
    } catch (e) {
      alert('저장 중 오류가 발생했습니다.')
      console.error(e)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={submit} className="w-full max-w-2xl bg-white rounded-lg shadow p-4 space-y-3">
      <h3 className="text-lg font-bold">일기 작성 ({date})</h3>
      <textarea
        value={text}
        onChange={e => setText(e.target.value)}
        placeholder="경기 관전기, 느낌, 메모를 적어주세요"
        className="w-full min-h-[120px] p-2 border rounded focus:outline-none"
        style={{ boxShadow: `0 0 0 0px transparent` }}
      />
      <input type="file" multiple accept="image/*,video/*" onChange={e => setFiles(e.target.files)} />
      <button
        type="submit"
        disabled={submitting}
        className="px-4 py-2 text-white rounded disabled:opacity-50"
        style={{ backgroundColor: themeColor }}
      >
        {submitting ? '등록 중...' : '저장'}
      </button>
    </form>
  )
}
