'use client'

interface KLeagueLogoProps {
  className?: string
}

export default function KLeagueLogo({ className = "w-20 h-20" }: KLeagueLogoProps) {
  return (
    <div className={`${className} mx-auto mb-4`}>
      <img 
        src="/assets/images/kleague-logo.png" 
        alt="K LEAGUE" 
        className="w-full h-full object-contain"
        onError={(e) => {
          // 이미지 로딩 실패 시 텍스트로 대체
          e.currentTarget.style.display = 'none'
          const parent = e.currentTarget.parentElement
          if (parent) {
            parent.innerHTML = '<div class="w-full h-full bg-primary rounded-full flex items-center justify-center"><span class="text-white font-bold text-xl">K LEAGUE</span></div>'
          }
        }}
      />
    </div>
  )
}
