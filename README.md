# 🚀 Tuslay App - Бодит Тусламжийн Marketplace

**"Нэг товших. Бодит тусламж."**

Tuslay бол бодит цаг хугацаанд ойр орчимд байгаа хүмүүсээс тусламж авах платформ юм.

---

## ✨ Онцлог Функцууд

### 🔐 Authentication
- ✅ SMS OTP ашиглан нэвтрэх (Mock - код: `123456`)
- ✅ Хэрэглэгчийн бүртгэл (Helper, Seeker, эсвэл хоёулаа)
- ✅ JWT token authentication

### 📝 Task Management
- ✅ Тусламж хүсэх хүсэлт үүсгэх
- ✅ Категори: Худалдаа, Нүүлгэн шилжүүлэлт, Цэвэрлэгээ, Хүргэлт, Бусад
- ✅ Төлбөртэй эсвэл сайн дурын тусламж
- ✅ Task-ын төлөв: Нээлттэй, Хүлээн авсан, Дууссан, Цуцлагдсан
- ✅ GPS байршил (Mock - API key дараа нэмэгдэнэ)
- ✅ Task авах, дуусгах, цуцлах

### 💬 Real-time Chat
- ✅ WebSocket ашиглан real-time харилцаа
- ✅ Task үүсгэгч болон helper хооронд чат
- ✅ Түүх хадгалах

### ⭐ Rating & Review System
- ✅ Дууссан task-д үнэлгээ өгөх
- ✅ 1-5 оны систем
- ✅ Текст сэтгэгдэл
- ✅ Хэрэглэгчийн дундаж үнэлгээ

### 💳 Payment (Mock)
- ✅ QPay UI готов (API credentials дараа холбогдоно)
- ✅ Төлбөртэй task-ын үнэ харуулах

### 👤 User Profile
- ✅ Хэрэглэгчийн мэдээлэл
- ✅ Үнэлгээний түүх
- ✅ Баталгаажуулалт (verification)

---

## 🏗️ Техник Stack

### Backend
- **FastAPI** (Python) - REST API
- **MongoDB** - Database
- **Motor** - Async MongoDB driver
- **JWT** - Authentication
- **WebSocket** - Real-time chat
- **Pydantic** - Data validation

### Frontend
- **React 19** - UI Library
- **React Router** - Navigation
- **Axios** - HTTP client
- **CSS3** - Styling
- **WebSocket API** - Real-time updates

---

## 📁 Төслийн Бүтэц

```
/app/
├── backend/
│   ├── server.py          # Main FastAPI application
│   ├── requirements.txt   # Python dependencies
│   └── .env              # Environment variables
├── frontend/
│   ├── src/
│   │   ├── App.js         # Main app component
│   │   ├── pages/         # Page components
│   │   │   ├── AuthPage.js
│   │   │   ├── DashboardPage.js
│   │   │   ├── CreateTaskPage.js
│   │   │   ├── TaskDetailPage.js
│   │   │   ├── ChatPage.js
│   │   │   └── ProfilePage.js
│   │   └── components/    # Reusable components
│   │       ├── TaskCard.js
│   │       └── RatingModal.js
│   ├── package.json
│   └── .env              # Frontend env variables
└── README.md
```

---

## 🚀 Хэрхэн Ажиллуулах

### Prerequisites
- MongoDB ажиллаж байх
- Node.js & Yarn
- Python 3.8+

### Backend эхлүүлэх
```bash
cd /app/backend
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Frontend эхлүүлэх
```bash
cd /app/frontend
yarn install
yarn start
```

### Supervisor ашиглах (Production)
```bash
sudo supervisorctl restart all
sudo supervisorctl status
```

---

## 🔑 API Endpoints

### Authentication
- `POST /api/auth/request-otp` - OTP код хүсэх
- `POST /api/auth/verify-otp` - OTP баталгаажуулах
- `POST /api/auth/register` - Шинэ хэрэглэгч бүртгэх
- `GET /api/auth/me` - Одоогийн хэрэглэгч

### Tasks
- `POST /api/tasks` - Task үүсгэх
- `GET /api/tasks` - Task-ууд авах (filters)
- `GET /api/tasks/{id}` - Task-ын дэлгэрэнгүй
- `PUT /api/tasks/{id}/accept` - Task авах
- `PUT /api/tasks/{id}/complete` - Task дуусгах
- `PUT /api/tasks/{id}/cancel` - Task цуцлах
- `GET /api/tasks/{id}/chat-room` - Chat room авах

### Chat
- `GET /api/chat/{room_id}/messages` - Зурвас авах
- `POST /api/chat/{room_id}/messages` - Зурвас илгээх
- `WebSocket /ws/chat/{room_id}` - Real-time chat

### Reviews
- `POST /api/reviews` - Үнэлгээ өгөх
- `GET /api/users/{id}/reviews` - Хэрэглэгчийн үнэлгээ

### Users
- `GET /api/users/{id}` - Хэрэглэгчийн профайл

---

## 🧪 Тестлэх

### Manual Testing

1. **Нэвтрэх:**
   - Утасны дугаар оруулна (ямар ч дугаар)
   - OTP код: `123456`
   - Нэр болон role сонгоно

2. **Task үүсгэх:**
   - Dashboard -> "Тусламж хүсэх" дарна
   - Мэдээллээ оруулна
   - Төлбөртэй эсвэл сайн дурын сонгоно

3. **Task авах:**
   - Өөр хэрэглэгч байгуулна
   - Task дээр дарж "Тусламж авах" дарна

4. **Chat:**
   - Task авсны дараа "Чат" дарна
   - Real-time зурвас солилцоно

5. **Task дуусгах & Үнэлгээ:**
   - "Дуусгах" дарна
   - Үнэлгээний цонх гарна
   - Од болон сэтгэгдэл өгнө

### Backend API Test (curl)
```bash
# Health check
curl http://localhost:8001/api/health

# Request OTP
curl -X POST http://localhost:8001/api/auth/request-otp \
  -H "Content-Type: application/json" \
  -d '{"phone": "99119911"}'

# Verify OTP
curl -X POST http://localhost:8001/api/auth/verify-otp \
  -H "Content-Type: application/json" \
  -d '{"phone": "99119911", "otp": "123456"}'
```

---

## 🔮 Дараа Нэмэгдэх Функцууд (API Keys шаардлагатай)

### 📱 SMS Integration
- **Twilio** эсвэл Монголын SMS Gateway
- Credentials:
  - Account SID
  - Auth Token
  - Phone Number

### 🗺️ Google Maps Integration
- Google Maps JavaScript API
- Geocoding API
- Places API
- **API Key шаардлагатай**

### 💳 QPay Payment Integration
- QPay Merchant Account
- **Credentials:**
  - Username
  - Password
  - Invoice Code

### 🔔 Push Notifications (Optional)
- Firebase Cloud Messaging
- Real-time notification system

---

## 📱 Хэрхэн Ашиглах

1. **Нэвтрэх:**
   - Утасны дугаараа оруулна
   - OTP код `123456` оруулна
   - Эхний удаа бол бүртгүүлнэ

2. **Тусламж хүсэх:**
   - "Тусламж хүсэх" дарна
   - Дэлгэрэнгүй бичнэ
   - Төлбөртэй эсвэл сайн дурыг сонгоно

3. **Тусламж үзүүлэх:**
   - Dashboard дээрх task-уудыг харна
   - Сонирхсон task-аа сонгоно
   - "Тусламж авах" дарна

4. **Харилцах:**
   - Chat ашиглан дэлгэрэнгүй ярилцана
   - Уулзах газар, цаг тохироно

5. **Үнэлгээ өгөх:**
   - Task дууссаны дараа
   - Од болон сэтгэгдэл үлдээнэ

---

## 🛡️ Security Features

- ✅ JWT Token authentication
- ✅ Password-less login (SMS OTP)
- ✅ User verification system
- ✅ Rating system (trust building)
- ✅ CORS configured
- 🔄 API rate limiting (дараа нэмэгдэнэ)
- 🔄 Data encryption (production ready)

---

## 🌍 Environment Variables

### Backend (.env)
```env
MONGO_URL=mongodb://localhost:27017
DB_NAME=tuslay_db
CORS_ORIGINS=*
JWT_SECRET_KEY=your-secret-key-here
```

### Frontend (.env)
```env
REACT_APP_BACKEND_URL=https://your-domain.com
```

---

## 📊 Database Collections

### users
```javascript
{
  id: string,
  phone: string,
  name: string,
  role: "helper" | "seeker" | "both",
  rating: number,
  total_reviews: number,
  verified: boolean,
  created_at: datetime
}
```

### tasks
```javascript
{
  id: string,
  title: string,
  description: string,
  category: string,
  location: {lat, lng, address},
  status: "open" | "accepted" | "completed" | "cancelled",
  is_paid: boolean,
  price: number,
  creator_id: string,
  helper_id: string,
  created_at: datetime
}
```

### messages
```javascript
{
  id: string,
  room_id: string,
  task_id: string,
  sender_id: string,
  sender_name: string,
  message: string,
  timestamp: datetime
}
```

### reviews
```javascript
{
  id: string,
  task_id: string,
  reviewer_id: string,
  reviewed_user_id: string,
  rating: number (1-5),
  comment: string,
  created_at: datetime
}
```

---

## 🐛 Troubleshooting

### Backend асуудал
```bash
# Логуудыг харах
tail -f /var/log/supervisor/backend.*.log

# Дахин эхлүүлэх
sudo supervisorctl restart backend
```

### Frontend асуудал
```bash
# Логуудыг харах
tail -f /var/log/supervisor/frontend.*.log

# Dependencies дахин суулгах
cd /app/frontend && yarn install

# Дахин эхлүүлэх
sudo supervisorctl restart frontend
```

### MongoDB асуудал
```bash
# MongoDB статус шалгах
sudo systemctl status mongodb

# Logs харах
sudo journalctl -u mongodb
```

---

## 📝 Development Notes

### Mock Features (API keys дараа солигдоно)
- ✅ SMS OTP: Код `123456` үргэлж ажиллана
- ✅ GPS Location: Mock coordinates (47.9184, 106.9177)
- ✅ Google Maps: Placeholder UI
- ✅ QPay: Payment UI бэлэн, integration хийгдээгүй

### Production Ready Features
- ✅ User authentication
- ✅ Task CRUD operations
- ✅ Real-time chat
- ✅ Rating system
- ✅ Database setup
- ✅ API endpoints
- ✅ Frontend UI

---

## 👨‍💻 Хөгжүүлэгч

**Emergent AI** ашиглан бүтээгдсэн

---

## 📄 License

MIT License

---

## 🎯 Next Steps

1. **API Keys нэмэх:**
   - SMS Gateway (Twilio эсвэл Mongolian provider)
   - Google Maps API
   - QPay Merchant

2. **Production Deploy:**
   - Environment variables тохируулах
   - HTTPS идэвхжүүлэх
   - Database backup system
   - Error monitoring (Sentry)

3. **Testing:**
   - Unit tests нэмэх
   - Integration tests
   - E2E testing

4. **Features Enhancement:**
   - Photo upload for tasks
   - Task history
   - Favorite helpers
   - Notification preferences
   - Multiple payment methods

---

## 📞 Холбоо Барих

Асуулт, санал байвал холбогдоорой!

**Tuslay - Нэг товших. Бодит тусламж.** 🚀
