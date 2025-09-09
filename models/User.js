const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, '이름을 입력해주세요.'],
    trim: true,
  },
  email: {
    type: String,
    required: [true, '이메일을 입력해주세요.'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [/^\S+@\S+\.\S+$/, '유효한 이메일 주소를 입력해주세요.'],
  },
  password: {
    type: String,
    required: [true, '비밀번호를 입력해주세요.'],
    minlength: [6, '비밀번호는 6자 이상이어야 합니다.'],
    select: false,
  },
  preferredTeam: {
    type: String,
    required: [true, '선호하는 팀을 선택해주세요.'],
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
  },
});

// 비밀번호는 JSON으로 변환할 때 제외
userSchema.set('toJSON', {
  transform: function (doc, ret) {
    delete ret.password;
    return ret;
  },
});

// updatedAt 자동 갱신
userSchema.pre('save', function(next) {
  this.updatedAt = new Date();
  next();
});

// 비밀번호 해싱 (나중에 추가할 수 있음)
// userSchema.pre('save', async function(next) {
//   if (!this.isModified('password')) return next();
//   this.password = await bcrypt.hash(this.password, 10);
//   next();
// });

// 비밀번호 확인 메서드 (나중에 추가할 수 있음)
// userSchema.methods.comparePassword = async function(candidatePassword) {
//   return await bcrypt.compare(candidatePassword, this.password);
// };

module.exports = mongoose.models.User || mongoose.model('User', userSchema);
