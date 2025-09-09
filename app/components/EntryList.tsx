'use client'

interface EntryListProps {
  entries: Array<{
    _id: string
    date: string
    text?: string
    media?: Array<{ url: string; originalName?: string }>
  }>
  onDelete: (id: string) => void
  themeColor?: string
}

export default function EntryList({ entries, onDelete, themeColor = '#2563eb' }: EntryListProps) {
  if (!entries?.length) return (
    <div className="w-full max-w-2xl text-gray-500">작성된 일기가 없습니다.</div>
  )
  return (
    <div className="w-full max-w-2xl space-y-4">
      {entries.map(en => (
        <div key={en._id} className="bg-white rounded-lg shadow p-4">
          <div className="text-sm text-gray-500">{en.date}</div>
          {en.text && <p className="mt-2 whitespace-pre-wrap">{en.text}</p>}
          {en.media && en.media.length > 0 && (
            <div className="mt-3 grid grid-cols-3 gap-2">
              {en.media.map((m, i) => (
                <a
                  key={i}
                  href={m.url}
                  target="_blank"
                  className="block underline truncate"
                  style={{ color: themeColor }}
                >
                  {m.originalName || m.url}
                </a>
              ))}
            </div>
          )}
          <div className="mt-3 text-right">
            <button
              onClick={() => onDelete(en._id)}
              className="px-3 py-1 rounded hover:shadow"
              style={{ color: themeColor, borderColor: themeColor, borderWidth: 1, borderStyle: 'solid' }}
            >
              삭제
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
