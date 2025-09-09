export interface TeamInfo {
  color: string
  emblem: string
}

export const teamInfo: { [key: string]: TeamInfo } = {
  '서울FC': { color: '#C60C30', emblem: '/assets/emblems/seoul.png' },
  '수원FC': { color: '#005BAC', emblem: '/assets/emblems/suwonfc.png' },
  '울산HD': { color: '#0054A6', emblem: '/assets/emblems/ulsan.png' },
  '전북현대모터스': { color: '#006A44', emblem: '/assets/emblems/jeonbuk.png' },
  '포항스틸러스': { color: '#E60026', emblem: '/assets/emblems/pohang.png' },
  '광주FC': { color: '#FFD400', emblem: '/assets/emblems/gwangju.png' },
  '강원FC': { color: '#FF7F00', emblem: '/assets/emblems/gangwon.png' },
  '대구FC': { color: '#00AEEF', emblem: '/assets/emblems/daegu.png' },
  '인천유나이티드': { color: '#003366', emblem: '/assets/emblems/incheon.png' },
  '제주유나이티드': { color: '#FF5A36', emblem: '/assets/emblems/jeju.png' },
  '대전하나시티즌': { color: '#7C2C8E', emblem: '/assets/emblems/daejeon.png' },
  '김천상무': { color: '#C8102E', emblem: '/assets/emblems/gimcheon.png' },
  '안양FC': { color: '#6A1B9A', emblem: '/assets/emblems/anyang.png' },
}