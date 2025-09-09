const express = require('express')
const bodyParser = require('body-parser')
const cors = require('cors')
const mongoose = require('mongoose')
const path = require('path')
const fs = require('fs')
const multer = require('multer')
require('dotenv').config({ path: '.env.local' })
const cheerio = require('cheerio')
const https = require('https')

const bcrypt = require('bcryptjs')
const cookieParser = require('cookie-parser')
const jwt = require('jsonwebtoken')

const app = express()
const PORT = process.env.PORT || 4000

// CORS 설정
const corsOptions = {
  origin: ['http://localhost:3000', 'http://127.0.0.1:3000'],
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}

// 미들웨어
app.use(cors(corsOptions))
app.use(bodyParser.json())
app.use(bodyParser.urlencoded({ extended: true }))
app.use(cookieParser())

// 업로드 디렉토리 준비 및 정적 제공
const UPLOAD_DIR = path.join(__dirname, 'uploads')
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR)
}
app.use('/uploads', express.static(UPLOAD_DIR))

// Multer 설정 (로컬 저장)
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9)
    const safeName = file.originalname.replace(/[^a-zA-Z0-9_.-]/g, '_')
    cb(null, unique + '-' + safeName)
  }
})
const upload = multer({
  storage,
  limits: { fileSize: 20 * 1024 * 1024 }, // 20MB
  fileFilter: (req, file, cb) => {
    const ok = /^image\//.test(file.mimetype) || /^video\//.test(file.mimetype)
    if (!ok) return cb(new Error('이미지/비디오만 업로드 가능합니다.'))
    cb(null, true)
  }
})

// JWT 시크릿 키
const JWT_SECRET = process.env.JWT_SECRET || 'your_jwt_secret_key'
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d'

// MongoDB 연결
const MONGODB_URI = process.env.MONGODB_URI

if (!MONGODB_URI) {
  console.error('MongoDB 연결 문자열이 없습니다. .env.local 파일을 확인해주세요.')
  process.exit(1)
}

// MongoDB 연결 이벤트 리스너 추가
mongoose.connection.on('connecting', () => console.log('MongoDB에 연결 중...'))
mongoose.connection.on('connected', () => console.log('MongoDB에 성공적으로 연결되었습니다.'))
mongoose.connection.on('error', (err) => console.error('MongoDB 연결 오류:', err))
mongoose.connection.on('disconnected', () => console.log('MongoDB 연결이 끊어졌습니다.'))

// MongoDB 연결
console.log('MongoDB 연결 시도 중...')
console.log('MongoDB URI:', MONGODB_URI.replace(/:[^:]*@/, ':***@'))

mongoose.connect(MONGODB_URI)
  .then(() => console.log('MongoDB 연결이 준비되었습니다.'))
  .catch(err => {
    console.error('MongoDB 연결 실패:', err)
    process.exit(1)
  })

// 사용자 스키마
const userSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true, select: false },
  preferredTeam: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
})

// 비밀번호 해싱 미들웨어
userSchema.pre('save', async function(next) {
  if (this.isModified('password')) {
    this.password = await bcrypt.hash(this.password, 10)
  }
  this.updatedAt = Date.now()
  next()
})

// 비밀번호 제외하고 반환
userSchema.methods.toJSON = function() {
  const user = this.toObject()
  delete user.password
  return user
}

const User = mongoose.model('User', userSchema)

// 경기 및 일기 스키마/모델
const matchSchema = new mongoose.Schema({
  date: { type: String, required: true }, // 'YYYY-MM-DD'
  time: { type: String }, // 'HH:mm'
  teamA: { type: String, required: true },
  teamB: { type: String, required: true },
  stadium: { type: String },
  note: { type: String },
}, { timestamps: true })

const entrySchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  date: { type: String, required: true }, // 'YYYY-MM-DD'
  text: { type: String },
  media: [{
    url: String, // /uploads/...
    originalName: String,
    mimeType: String,
    size: Number,
  }],
}, { timestamps: true })

const Match = mongoose.model('Match', matchSchema)
const Entry = mongoose.model('Entry', entrySchema)

// JWT 토큰 생성
const generateToken = (id) => {
  return jwt.sign({ id }, JWT_SECRET, {
    expiresIn: JWT_EXPIRES_IN
  })
}

// 인증 미들웨어
const protect = async (req, res, next) => {
  try {
    let token
    
    // 쿠키에서 토큰 가져오기
    if (req.cookies.token) {
      token = req.cookies.token
    }
    
    if (!token) {
      return res.status(401).json({ message: '로그인이 필요합니다.' })
    }

    // 토큰 검증
    const decoded = jwt.verify(token, JWT_SECRET)
    
    // 사용자 조회
    const user = await User.findById(decoded.id).select('-password')
    
    if (!user) {
      return res.status(401).json({ message: '사용자를 찾을 수 없습니다.' })
    }
    
    req.user = user
    next()
  } catch (error) {
    console.error('인증 오류:', error)
    return res.status(401).json({ message: '인증에 실패했습니다.' })
  }
}

// 회원가입 API
app.post('/api/signup', async (req, res) => {
  try {
    const { name, email, password, preferredTeam } = req.body

    // 필수 필드 확인
    if (!name || !email || !password || !preferredTeam) {
      return res.status(400).json({ message: '모든 필드를 입력해주세요.' })
    }

    // 이메일 중복 확인
    const existingUser = await User.findOne({ email })
    if (existingUser) {
      return res.status(400).json({ message: '이미 가입된 이메일입니다.' })
    }

    // 사용자 생성
    const user = new User({
      name,
      email,
      password,
      preferredTeam
    })

    await user.save()

    // JWT 토큰 생성
    const token = generateToken(user._id)

    // 쿠키 설정 (회원가입은 기본적으로 7일 유지)
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7일
      sameSite: 'lax',
      path: '/',
    })

    // 응답에서 비밀번호 제거
    user.password = undefined

    res.status(201).json({ success: true, user })
  } catch (error) {
    console.error('회원가입 오류:', error)
    res.status(500).json({ message: '서버 오류가 발생했습니다.' })
  }
})

// 로그인 API
app.post('/api/login', async (req, res) => {
  try {
    const { email, password, remember } = req.body

    // 필수 필드 확인
    if (!email || !password) {
      return res.status(400).json({ message: '이메일과 비밀번호를 입력해주세요.' })
    }

    // 사용자 조회
    const user = await User.findOne({ email }).select('+password')
    if (!user) {
      return res.status(401).json({ message: '이메일 또는 비밀번호가 일치하지 않습니다.' })
    }

    // 비밀번호 확인
    const isPasswordValid = await bcrypt.compare(password, user.password)
    if (!isPasswordValid) {
      return res.status(401).json({ message: '이메일 또는 비밀번호가 일치하지 않습니다.' })
    }

    // JWT 토큰 생성
    const token = generateToken(user._id)

    // remember에 따라 지속 쿠키/세션 쿠키 설정
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    }
    if (remember) {
      cookieOptions.maxAge = 7 * 24 * 60 * 60 * 1000 // 7일
    }
    res.cookie('token', token, cookieOptions)

    // 응답에서 비밀번호 제거
    user.password = undefined

    res.status(200).json({ success: true, user })
  } catch (error) {
    console.error('로그인 오류:', error)
    res.status(500).json({ message: '서버 오류가 발생했습니다.' })
  }
})

// 로그아웃
app.post('/api/logout', (req, res) => {
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  }
  res.clearCookie('token', cookieOptions)
  res.status(200).json({ success: true })
})

// 현재 사용자 정보 가져오기
app.get('/api/me', protect, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password')
    res.status(200).json({ success: true, user })
  } catch (error) {
    console.error('사용자 정보 조회 오류:', error)
    res.status(500).json({ message: '사용자 정보를 가져오는데 실패했습니다.' })
  }
})

// 보호된 라우트 예시
app.get('/api/protected', protect, (req, res) => {
  res.json({ message: '보호된 라우트에 접근했습니다.', user: req.user })
})

// =============================
// 경기 일정 API
// =============================

// 경기 생성 (MVP: 인증 없이, 필요시 protect 추가)
app.post('/api/matches', async (req, res) => {
  try {
    const { date, time, teamA, teamB, stadium, note } = req.body
    if (!date || !teamA || !teamB) {
      return res.status(400).json({ message: '필수 필드(date, teamA, teamB)가 필요합니다.' })
    }
    const match = await Match.create({ date, time, teamA, teamB, stadium, note })
    res.status(201).json({ success: true, match })
  } catch (e) {
    console.error('경기 생성 오류:', e)
    res.status(500).json({ message: '경기 생성 실패' })
  }
})

// 경기 목록 조회 (month=YYYY-MM 또는 date=YYYY-MM-DD)
app.get('/api/matches', async (req, res) => {
  try {
    const { month, date } = req.query
    let filter = {}
    if (month) {
      // 정규식으로 해당 월의 날짜 매칭
      filter.date = new RegExp('^' + String(month))
    }
    if (date) {
      filter.date = String(date)
    }
    const matches = await Match.find(filter).sort({ date: 1, time: 1 })
    res.json({ success: true, matches })
  } catch (e) {
    console.error('경기 조회 오류:', e)
    res.status(500).json({ message: '경기 조회 실패' })
  }
})

// =============================
// NAVER 스케줄 동기화 (월별)
// 예: GET /api/sync/naver?month=2025-09
// =============================
app.get('/api/sync/naver', async (req, res) => {
  try {
    const month = String(req.query.month || '') // 'YYYY-MM'
    if (!/^\d{4}-\d{2}$/.test(month)) {
      return res.status(400).json({ success: false, message: 'month=YYYY-MM 형태로 전달해주세요.' })
    }

    const [yyStr, mmStr] = month.split('-')
    const yy = parseInt(yyStr, 10)
    const mm = parseInt(mmStr, 10)
    const daysInMonth = new Date(yy, mm, 0).getDate()

    const toYYYYMMDD = (y, m, d) => `${y}${String(m).padStart(2,'0')}${String(d).padStart(2,'0')}`
    const toISO = (y, m, d) => `${y}-${String(m).padStart(2,'0')}-${String(d).padStart(2,'0')}`

    const fetchHtml = (url) => new Promise((resolve, reject) => {
      https.get(url, { headers: { 'User-Agent': 'Mozilla/5.0 ourk1-bot' } }, (resp) => {
        let data = ''
        resp.on('data', chunk => { data += chunk })
        resp.on('end', () => resolve(data))
      }).on('error', reject)
    })

    const upserts = []
    let parsedCount = 0

    for (let d = 1; d <= daysInMonth; d++) {
      const yyyymmdd = toYYYYMMDD(yy, mm, d)
      const dateISO = toISO(yy, mm, d)
      const url = `https://sports.news.naver.com/kfootball/schedule/index?category=k_league&date=${yyyymmdd}`
      try {
        const html = await fetchHtml(url)
        const $ = cheerio.load(html)

        // 가능한 다양한 마크업 변화에 대비하여 텍스트 스캔 방식 채택
        const texts = []
        $('body *').each((_, el) => {
          const txt = $(el).text().replace(/\s+/g, ' ').trim()
          if (txt) texts.push(txt)
        })

        // 예시 패턴: "19:00 수원FC vs 전북현대 @수원종합" 또는 "전북현대 vs 울산"
        const lineRe = /(?:(\d{1,2}:\d{2})\s*)?([\p{L}\p{N} .'-]+?)\s*vs\s*([\p{L}\p{N} .'-]+?)(?:\s*@\s*([\p{L}\p{N} .'-]+))?$/iu

        const seen = new Set()
        for (const line of texts) {
          if (!/vs/i.test(line)) continue
          const m = line.match(lineRe)
          if (!m) continue
          const time = (m[1] || '').trim()
          const teamA = m[2].trim()
          const teamB = m[3].trim()
          const stadium = (m[4] || '').trim()
          const key = `${dateISO}|${time}|${teamA}|${teamB}|${stadium}`
          if (seen.has(key)) continue
          seen.add(key)
          parsedCount++
          const filter = { date: dateISO, teamA, teamB, time }
          const doc = { date: dateISO, time, teamA, teamB, stadium }
          upserts.push(Match.updateOne(filter, { $set: doc }, { upsert: true }))
        }
      } catch (err) {
        console.warn('NAVER 일자 처리 실패:', yyyymmdd, err?.message || err)
        continue
      }
    }

    if (upserts.length) await Promise.all(upserts)
    res.json({ success: true, month, parsed: parsedCount, upserts: upserts.length })
  } catch (e) {
    console.error('NAVER 동기화 오류:', e)
    res.status(500).json({ success: false, message: '동기화 실패' })
  }
})

// 단건 조회 (선택 구현)
app.get('/api/matches/:id', async (req, res) => {
  const m = await Match.findById(req.params.id)
  if (!m) return res.status(404).json({ message: '경기를 찾을 수 없습니다.' })
  res.json({ success: true, match: m })
})

// 경기 수정 (보호)
app.put('/api/matches/:id', protect, async (req, res) => {
  try {
    const update = (({ date, time, teamA, teamB, stadium, note }) => ({ date, time, teamA, teamB, stadium, note }))(req.body)
    const m = await Match.findByIdAndUpdate(req.params.id, update, { new: true })
    if (!m) return res.status(404).json({ message: '경기를 찾을 수 없습니다.' })
    res.json({ success: true, match: m })
  } catch (e) {
    console.error('경기 수정 오류:', e)
    res.status(500).json({ message: '경기 수정 실패' })
  }
})

// 경기 삭제 (보호)
app.delete('/api/matches/:id', protect, async (req, res) => {
  try {
    const m = await Match.findByIdAndDelete(req.params.id)
    if (!m) return res.status(404).json({ message: '경기를 찾을 수 없습니다.' })
    res.json({ success: true })
  } catch (e) {
    console.error('경기 삭제 오류:', e)
    res.status(500).json({ message: '경기 삭제 실패' })
  }
})

// =============================
// 일기(Entry) API (보호)
// =============================

// 일기 생성: 텍스트 + 파일 업로드
app.post('/api/entries', protect, upload.array('media', 10), async (req, res) => {
  try {
    const { date, text } = req.body
    if (!date) return res.status(400).json({ message: 'date는 필수입니다.' })
    const files = (req.files || []).map(f => ({
      url: '/uploads/' + path.basename(f.path),
      originalName: f.originalname,
      mimeType: f.mimetype,
      size: f.size,
    }))
    const entry = await Entry.create({ userId: req.user._id, date, text, media: files })
    res.status(201).json({ success: true, entry })
  } catch (e) {
    console.error('일기 생성 오류:', e)
    res.status(500).json({ message: '일기 생성 실패' })
  }
})

// 일기 조회 (특정 날짜 or 월별)
app.get('/api/entries', protect, async (req, res) => {
  try {
    const { date, month } = req.query
    const filter = { userId: req.user._id }
    if (date) {
      filter.date = String(date)
    } else if (month) {
      // month: 'YYYY-MM'
      const m = String(month)
      // date가 문자열 'YYYY-MM-DD' 이므로 정규식으로 해당 월 필터링
      filter.date = { $regex: `^${m}-` }
    }
    const entries = await Entry.find(filter).sort({ createdAt: -1 })
    res.json({ success: true, entries })
  } catch (e) {
    console.error('일기 조회 오류:', e)
    res.status(500).json({ message: '일기 조회 실패' })
  }
})

// 일기 삭제
app.delete('/api/entries/:id', protect, async (req, res) => {
  try {
    const entry = await Entry.findOne({ _id: req.params.id, userId: req.user._id })
    if (!entry) return res.status(404).json({ message: '일기를 찾을 수 없습니다.' })
    await entry.deleteOne()
    res.json({ success: true })
  } catch (e) {
    console.error('일기 삭제 오류:', e)
    res.status(500).json({ message: '일기 삭제 실패' })
  }
})

// Health check endpoint
app.get('/api/health', (req, res) => {
  const dbStatus = mongoose.connection.readyState === 1 ? 'connected' : 'disconnected'
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    database: {
      status: dbStatus,
      name: mongoose.connection.name,
      host: mongoose.connection.host,
      port: mongoose.connection.port,
      version: mongoose.version
    },
    server: {
      node: process.version,
      platform: process.platform,
      memory: process.memoryUsage(),
      uptime: process.uptime()
    }
  })
})

// 서버 시작
const server = app.listen(PORT, () => {
  console.log(`\n=== 서버 시작 ===`)
  console.log(`서버 주소: http://localhost:${PORT}`)
  console.log(`API 엔드포인트: http://localhost:${PORT}/api`)
  console.log(`업로드 디렉토리: ${UPLOAD_DIR}`)
  console.log(`MongoDB: ${mongoose.connection.readyState === 1 ? '연결됨' : '연결 안됨'}`)
  console.log(`NODE_ENV: ${process.env.NODE_ENV || 'development'}`)
  console.log(`================\n`)
})

// 서버 오류 처리
server.on('error', (error) => {
  if (error.syscall !== 'listen') {
    throw error
  }
  console.error('서버 오류:', error)
})

// 애플리케이션 종료 시 MongoDB 연결 종료
process.on('SIGINT', () => {
  mongoose.connection.close(() => {
    console.log('MongoDB 연결이 종료되었습니다.')
    process.exit(0)
  })
})