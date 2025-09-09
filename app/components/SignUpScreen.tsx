'use client'

import { useState } from 'react'
import useAuth from '../hooks/useAuth'
import KLeagueLogo from './KLeagueLogo'

// K리그 팀 데이터
const teams = [
  { name: '전북현대모터스', emblem: '/assets/emblems/jeonbuk.png' },
  { name: '서울FC', emblem: '/assets/emblems/seoul.png' },
  { name: '포항스틸러스', emblem: '/assets/emblems/pohang.png' },
  { name: '수원FC', emblem: '/assets/emblems/suwonfc.png' },
  { name: '광주FC', emblem: '/assets/emblems/gwangju.png' },
  { name: '강원FC', emblem: '/assets/emblems/gangwon.png' },
  { name: '대구FC', emblem: '/assets/emblems/daegu.png' },
  { name: '대전하나시티즌', emblem: '/assets/emblems/daejeon.png' },
  { name: '김천상무', emblem: '/assets/emblems/gimcheon.png' },
  { name: '안양FC', emblem: '/assets/emblems/anyang.png' },
  { name: '제주유나이티드', emblem: '/assets/emblems/jeju.png' },
  { name: '울산HD', emblem: '/assets/emblems/ulsan.png' },
]

interface SignUpScreenProps {
  onNavigateToLogin: () => void
}

export default function SignUpScreen({ onNavigateToLogin }: SignUpScreenProps) {
  const { signUp } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [preferredTeam, setPreferredTeam] = useState(teams[0].name)
  const [showTeamModal, setShowTeamModal] = useState(false)
  const [isLoading, setIsLoading] = useState(false)

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault()
    
    // 입력 검증
    if (!name.trim()) {
      alert('이름을 입력해주세요.')
      return
    }
    
    if (!email.trim()) {
      alert('이메일을 입력해주세요.')
      return
    }
    
    if (password.length < 6) {
      alert('비밀번호는 6자 이상이어야 합니다.')
      return
    }
    
    if (password !== confirmPassword) {
      alert('비밀번호가 일치하지 않습니다.')
      return
    }

    setIsLoading(true)

    try {
      const result = await signUp(
        name.trim(),
        email.trim(),
        password,
        preferredTeam
      )
      
      if (result.success) {
        alert('회원가입 성공! ourK1 앱에 가입되었습니다.')
        onNavigateToLogin()
      } else {
        alert(`회원가입 실패: ${result.message || '알 수 없는 오류'}`)
      }
    } catch (error) {
      alert('회원가입 중 문제가 발생했습니다.')
      console.error('회원가입 오류:', error)
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-secondary flex items-center justify-center px-4">
      <div className="max-w-md w-full bg-dark rounded-lg shadow-md p-6">
        <div className="text-center mb-6">
          <KLeagueLogo />
          <h1 className="text-2xl font-bold text-white mb-2">ourK1 회원가입</h1>
          <p className="text-light">K리그 팬 커뮤니티에 참여하세요</p>
        </div>

        {/* 회원가입 폼 */}
        <form className="mt-8 space-y-6" onSubmit={handleSignUp}>
          <div className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-white mb-1">
                이름
              </label>
              <input
                id="name"
                name="name"
                type="text"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary bg-white text-black"
                placeholder="이름을 입력해주세요"
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div>
              <label htmlFor="email" className="block text-sm font-medium text-white mb-1">
                이메일
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary bg-white text-black"
                placeholder="이메일을 입력해주세요"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div>
              <label htmlFor="password" className="block text-sm font-medium text-white mb-1">
                비밀번호
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary bg-white text-black"
                placeholder="비밀번호를 입력해주세요 (6자 이상)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div>
              <label htmlFor="confirmPassword" className="block text-sm font-medium text-white mb-1">
                비밀번호 확인
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary bg-white text-black"
                placeholder="비밀번호를 다시 입력해주세요"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isLoading}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-white mb-2">
                응원하는 팀
              </label>
              <button
                type="button"
                onClick={() => setShowTeamModal(true)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-left bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-primary text-black"
                disabled={isLoading}
              >
                <div className="flex items-center justify-between">
                  <span>{preferredTeam}</span>
                  <span className="text-gray-400">▼</span>
                </div>
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-primary text-white py-3 px-4 rounded-md hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-bold text-lg mt-6"
          >
            {isLoading ? '가입 중...' : '가입하기'}
          </button>

          <div className="mt-6 text-center">
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-600" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-2 bg-dark text-light">또는</span>
              </div>
            </div>
            <button
              type="button"
              onClick={onNavigateToLogin}
              className="mt-4 w-full bg-transparent border-2 border-white text-white py-3 px-4 rounded-md hover:bg-white hover:text-dark font-bold text-lg"
            >
              이미 계정이 있나요? 로그인
            </button>
          </div>
        </form>

        {/* 팀 선택 모달 */}
        {showTeamModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <div className="bg-dark rounded-lg max-w-sm w-full max-h-96 overflow-y-auto border border-gray-600">
              <div className="p-4 border-b border-gray-600">
                <h3 className="text-lg font-medium text-white">응원하는 팀을 선택하세요</h3>
              </div>
              <div className="p-2">
                {teams.map((team) => (
                  <button
                    key={team.name}
                    onClick={() => {
                      setPreferredTeam(team.name)
                      setShowTeamModal(false)
                    }}
                    className="w-full text-left px-3 py-2 hover:bg-secondary rounded flex items-center space-x-3 text-white"
                  >
                    {team.emblem.startsWith('/assets') ? (
                      <img src={team.emblem} alt={team.name} className="w-6 h-6" onError={(e) => {e.currentTarget.style.display = 'none'}} />
                    ) : (
                      <span className="text-xl">{team.emblem}</span>
                    )}
                    <span>{team.name}</span>
                  </button>
                ))}
              </div>
              <div className="p-4 border-t border-gray-600">
                <button
                  onClick={() => setShowTeamModal(false)}
                  className="w-full py-2 px-4 border border-white rounded-md text-white hover:bg-white hover:text-dark"
                >
                  취소
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
