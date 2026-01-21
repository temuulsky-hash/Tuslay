from fastapi import FastAPI, APIRouter, HTTPException, WebSocket, WebSocketDisconnect, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Literal
import uuid
from datetime import datetime, timezone, timedelta
import jwt
from jwt.exceptions import PyJWTError

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Settings
SECRET_KEY = os.environ.get('JWT_SECRET_KEY', 'tuslay-secret-key-change-in-production')
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 30  # 30 days

# Create the main app
app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

# WebSocket connection manager
class ConnectionManager:
    def __init__(self):
        self.active_connections: dict[str, list[WebSocket]] = {}

    async def connect(self, room_id: str, websocket: WebSocket):
        await websocket.accept()
        if room_id not in self.active_connections:
            self.active_connections[room_id] = []
        self.active_connections[room_id].append(websocket)

    def disconnect(self, room_id: str, websocket: WebSocket):
        if room_id in self.active_connections:
            self.active_connections[room_id].remove(websocket)
            if not self.active_connections[room_id]:
                del self.active_connections[room_id]

    async def broadcast(self, room_id: str, message: dict):
        if room_id in self.active_connections:
            for connection in self.active_connections[room_id]:
                try:
                    await connection.send_json(message)
                except:
                    pass

manager = ConnectionManager()

# ===================== MODELS =====================

class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    phone: str
    name: str
    role: Literal["helper", "seeker", "both"] = "both"
    helper_categories: List[str] = []  # Categories helper can assist with
    rating: float = 0.0
    total_reviews: int = 0
    verified: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    task_id: str
    task_title: str
    category: str
    message: str
    is_read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Task(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    title: str
    description: str
    category: str  # Main category
    subcategory: str  # Subcategory within main category
    location: dict  # {"lat": 0.0, "lng": 0.0, "address": "", "from_address": "", "to_address": ""}
    status: Literal["open", "accepted", "in_progress", "completed", "cancelled"] = "open"
    is_paid: bool
    price: Optional[float] = None
    original_price: Optional[float] = None
    tip_amount: Optional[float] = None
    payment_status: Literal["pending", "paid", "confirmed"] = "pending"
    payment_request: Optional[dict] = None
    urgency: Optional[Literal["urgent", "soon", "scheduled", "flexible"]] = "flexible"
    scheduled_start_time: Optional[datetime] = None
    scheduled_end_time: Optional[datetime] = None
    duration_hours: Optional[float] = None
    creator_id: str
    creator_name: str
    creator_phone: str
    helper_id: Optional[str] = None
    helper_name: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    accepted_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    paid_at: Optional[datetime] = None
    payment_confirmed_at: Optional[datetime] = None

class Review(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    task_id: str
    reviewer_id: str
    reviewer_name: str
    reviewed_user_id: str
    rating: int  # 1-5
    comment: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    room_id: str
    task_id: str
    sender_id: str
    sender_name: str
    message: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# ===================== REQUEST MODELS =====================

class OTPRequest(BaseModel):
    phone: str

class OTPVerify(BaseModel):
    phone: str
    otp: str

class RegisterRequest(BaseModel):
    phone: str
    name: str
    role: Literal["helper", "seeker", "both"] = "both"
    helper_categories: List[str] = []

class UpdateHelperCategories(BaseModel):
    helper_categories: List[str]

class TaskCreate(BaseModel):
    title: str
    description: str
    category: str
    subcategory: str
    location: dict
    is_paid: bool
    price: Optional[float] = None
    urgency: Optional[str] = "flexible"
    scheduled_start_time: Optional[str] = None
    scheduled_end_time: Optional[str] = None

class PaymentRequestCreate(BaseModel):
    amount: float
    reason: str

class TipCreate(BaseModel):
    amount: float

class ReviewCreate(BaseModel):
    task_id: str
    reviewed_user_id: str
    rating: int
    comment: str

class MessageCreate(BaseModel):
    message: str

# ===================== AUTH HELPERS =====================

def create_access_token(data: dict):
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        token = credentials.credentials
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id: str = payload.get("user_id")
        if user_id is None:
            raise HTTPException(status_code=401, detail="Invalid token")
        
        user = await db.users.find_one({"id": user_id}, {"_id": 0})
        if user is None:
            raise HTTPException(status_code=401, detail="User not found")
        return User(**user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ===================== AUTH ENDPOINTS =====================

@api_router.post("/auth/request-otp")
async def request_otp(request: OTPRequest):
    return {
        "success": True,
        "message": "OTP илгээгдлээ (Demo: 123456)",
        "phone": request.phone
    }

@api_router.post("/auth/verify-otp")
async def verify_otp(request: OTPVerify):
    if request.otp != "123456":
        raise HTTPException(status_code=400, detail="Буруу OTP код")
    
    user = await db.users.find_one({"phone": request.phone}, {"_id": 0})
    
    if user:
        token = create_access_token({"user_id": user["id"]})
        return {
            "success": True,
            "token": token,
            "user": user,
            "is_new_user": False
        }
    else:
        return {
            "success": True,
            "is_new_user": True,
            "phone": request.phone
        }

@api_router.post("/auth/register")
async def register(request: RegisterRequest):
    existing = await db.users.find_one({"phone": request.phone})
    if existing:
        raise HTTPException(status_code=400, detail="Энэ дугаар бүртгэлтэй байна")
    
    user = User(
        phone=request.phone,
        name=request.name,
        role=request.role,
        helper_categories=request.helper_categories if request.role in ["helper", "both"] else []
    )
    
    user_dict = user.model_dump()
    user_dict['created_at'] = user_dict['created_at'].isoformat()
    
    await db.users.insert_one(user_dict)
    
    token = create_access_token({"user_id": user.id})
    
    return {
        "success": True,
        "token": token,
        "user": user.model_dump()
    }

@api_router.get("/auth/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@api_router.put("/auth/helper-categories")
async def update_helper_categories(request: UpdateHelperCategories, current_user: User = Depends(get_current_user)):
    """Update helper's preferred categories"""
    await db.users.update_one(
        {"id": current_user.id},
        {"$set": {"helper_categories": request.helper_categories}}
    )
    return {"success": True, "message": "Категориуд шинэчлэгдлээ", "helper_categories": request.helper_categories}

# ===================== NOTIFICATION ENDPOINTS =====================

@api_router.get("/notifications")
async def get_notifications(current_user: User = Depends(get_current_user)):
    """Get user's notifications"""
    notifications = await db.notifications.find(
        {"user_id": current_user.id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(50)
    
    for notif in notifications:
        if isinstance(notif.get('created_at'), str):
            notif['created_at'] = datetime.fromisoformat(notif['created_at'])
    
    return notifications

@api_router.get("/notifications/unread-count")
async def get_unread_count(current_user: User = Depends(get_current_user)):
    """Get count of unread notifications"""
    count = await db.notifications.count_documents({
        "user_id": current_user.id,
        "is_read": False
    })
    return {"count": count}

@api_router.put("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, current_user: User = Depends(get_current_user)):
    """Mark a notification as read"""
    await db.notifications.update_one(
        {"id": notification_id, "user_id": current_user.id},
        {"$set": {"is_read": True}}
    )
    return {"success": True}

@api_router.put("/notifications/read-all")
async def mark_all_notifications_read(current_user: User = Depends(get_current_user)):
    """Mark all notifications as read"""
    await db.notifications.update_many(
        {"user_id": current_user.id, "is_read": False},
        {"$set": {"is_read": True}}
    )
    return {"success": True}

# ===================== TASK ENDPOINTS =====================

@api_router.post("/tasks", response_model=Task)
async def create_task(task: TaskCreate, current_user: User = Depends(get_current_user)):
    duration_hours = None
    scheduled_start = None
    scheduled_end = None
    
    if task.scheduled_start_time:
        scheduled_start = datetime.fromisoformat(task.scheduled_start_time.replace('Z', '+00:00'))
    
    if task.scheduled_end_time:
        scheduled_end = datetime.fromisoformat(task.scheduled_end_time.replace('Z', '+00:00'))
    
    if scheduled_start and scheduled_end:
        duration = scheduled_end - scheduled_start
        duration_hours = duration.total_seconds() / 3600
    
    task_obj = Task(
        **task.model_dump(exclude={'scheduled_start_time', 'scheduled_end_time', 'urgency'}),
        creator_id=current_user.id,
        creator_name=current_user.name,
        creator_phone=current_user.phone,
        original_price=task.price,
        scheduled_start_time=scheduled_start,
        scheduled_end_time=scheduled_end,
        duration_hours=duration_hours,
        urgency=task.urgency or "flexible"
    )
    
    task_dict = task_obj.model_dump()
    task_dict['created_at'] = task_dict['created_at'].isoformat()
    if task_dict.get('scheduled_start_time'):
        task_dict['scheduled_start_time'] = task_dict['scheduled_start_time'].isoformat()
    if task_dict.get('scheduled_end_time'):
        task_dict['scheduled_end_time'] = task_dict['scheduled_end_time'].isoformat()
    
    await db.tasks.insert_one(task_dict)
    
    # Send notifications to helpers who have this category
    helpers = await db.users.find({
        "role": {"$in": ["helper", "both"]},
        "helper_categories": task.category,
        "id": {"$ne": current_user.id}  # Don't notify task creator
    }, {"_id": 0}).to_list(1000)
    
    for helper in helpers:
        notification = Notification(
            user_id=helper["id"],
            task_id=task_obj.id,
            task_title=task_obj.title,
            category=task.category,
            message=f"Шинэ тусламжийн хүсэлт: {task_obj.title}"
        )
        notif_dict = notification.model_dump()
        notif_dict['created_at'] = notif_dict['created_at'].isoformat()
        await db.notifications.insert_one(notif_dict)
    
    return task_obj

@api_router.get("/tasks", response_model=List[Task])
async def get_tasks(
    status: Optional[str] = None,
    category: Optional[str] = None,
    is_paid: Optional[bool] = None,
    current_user: User = Depends(get_current_user)
):
    query = {}
    
    if status:
        query["status"] = status
    if category:
        query["category"] = category
    if is_paid is not None:
        query["is_paid"] = is_paid
    
    tasks = await db.tasks.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    for task in tasks:
        if isinstance(task.get('created_at'), str):
            task['created_at'] = datetime.fromisoformat(task['created_at'])
        if task.get('accepted_at') and isinstance(task['accepted_at'], str):
            task['accepted_at'] = datetime.fromisoformat(task['accepted_at'])
        if task.get('completed_at') and isinstance(task['completed_at'], str):
            task['completed_at'] = datetime.fromisoformat(task['completed_at'])
        
        if task['status'] == 'open' and task['creator_id'] != current_user.id:
            task['creator_phone'] = '***-****'
    
    return tasks

@api_router.get("/tasks/{task_id}", response_model=Task)
async def get_task(task_id: str, current_user: User = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id}, {"_id": 0})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    datetime_fields = ['created_at', 'accepted_at', 'completed_at', 'paid_at', 
                       'payment_confirmed_at', 'scheduled_start_time', 'scheduled_end_time']
    for field in datetime_fields:
        if task.get(field) and isinstance(task[field], str):
            task[field] = datetime.fromisoformat(task[field])
    
    if task['status'] == 'open' and task['creator_id'] != current_user.id:
        task['creator_phone'] = '***-****'
    
    return Task(**task)

@api_router.put("/tasks/{task_id}/accept")
async def accept_task(task_id: str, current_user: User = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task["status"] != "open":
        raise HTTPException(status_code=400, detail="Энэ task-ыг аль хэдийн авсан байна")
    
    if task["creator_id"] == current_user.id:
        raise HTTPException(status_code=400, detail="Өөрийнхөө task-ыг авч болохгүй")
    
    await db.tasks.update_one(
        {"id": task_id},
        {
            "$set": {
                "status": "accepted",
                "helper_id": current_user.id,
                "helper_name": current_user.name,
                "accepted_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    return {"success": True, "message": "Task амжилттай авлаа"}

@api_router.put("/tasks/{task_id}/complete")
async def complete_task(task_id: str, current_user: User = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task["creator_id"] != current_user.id and task.get("helper_id") != current_user.id:
        raise HTTPException(status_code=403, detail="Зөвхөн task үүсгэгч эсвэл helper дуусгаж болно")
    
    await db.tasks.update_one(
        {"id": task_id},
        {
            "$set": {
                "status": "completed",
                "completed_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    return {"success": True, "message": "Task дууслаа"}

@api_router.put("/tasks/{task_id}/cancel")
async def cancel_task(task_id: str, current_user: User = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task["creator_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Зөвхөн task үүсгэгч цуцлах эрхтэй")
    
    await db.tasks.update_one(
        {"id": task_id},
        {"$set": {"status": "cancelled"}}
    )
    
    return {"success": True, "message": "Task цуцлагдлаа"}

@api_router.put("/tasks/{task_id}/mark-paid")
async def mark_task_paid(task_id: str, current_user: User = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task["status"] != "completed":
        raise HTTPException(status_code=400, detail="Зөвхөн дууссан task-д төлбөр баталгаажуулах боломжтой")
    
    if task["creator_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Зөвхөн task үүсгэгч төлбөр баталгаажуулах эрхтэй")
    
    if not task["is_paid"]:
        raise HTTPException(status_code=400, detail="Энэ task төлбөргүй байна")
    
    await db.tasks.update_one(
        {"id": task_id},
        {
            "$set": {
                "payment_status": "paid",
                "paid_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    return {"success": True, "message": "Төлбөр баталгаажлаа"}

@api_router.put("/tasks/{task_id}/confirm-payment")
async def confirm_payment(task_id: str, current_user: User = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task.get("helper_id") != current_user.id:
        raise HTTPException(status_code=403, detail="Зөвхөн helper төлбөр баталгаажуулах эрхтэй")
    
    if task.get("payment_status") != "paid":
        raise HTTPException(status_code=400, detail="Creator эхлээд төлсөн гэж баталгаажуулах ёстой")
    
    await db.tasks.update_one(
        {"id": task_id},
        {
            "$set": {
                "payment_status": "confirmed",
                "payment_confirmed_at": datetime.now(timezone.utc).isoformat()
            }
        }
    )
    
    return {"success": True, "message": "Төлбөр хүлээн авсныг баталгаажууллаа"}

@api_router.post("/tasks/{task_id}/request-additional-payment")
async def request_additional_payment(task_id: str, request: PaymentRequestCreate, current_user: User = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task.get("helper_id") != current_user.id:
        raise HTTPException(status_code=403, detail="Зөвхөн helper нэмэлт хөлс хүсэх эрхтэй")
    
    if task["status"] not in ["accepted", "in_progress"]:
        raise HTTPException(status_code=400, detail="Зөвхөн ажил хийж байх үед нэмэлт хөлс хүсэж болно")
    
    if task.get("payment_request"):
        raise HTTPException(status_code=400, detail="Та аль хэдийн нэмэлт хөлс хүссэн байна")
    
    payment_request = {
        "amount": request.amount,
        "reason": request.reason,
        "status": "pending",
        "requested_at": datetime.now(timezone.utc).isoformat()
    }
    
    await db.tasks.update_one(
        {"id": task_id},
        {"$set": {"payment_request": payment_request}}
    )
    
    return {"success": True, "message": "Нэмэлт хөлсний хүсэлт илгээгдлээ"}

@api_router.put("/tasks/{task_id}/approve-payment-request")
async def approve_payment_request(task_id: str, current_user: User = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task["creator_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Зөвхөн task үүсгэгч батлах эрхтэй")
    
    payment_request = task.get("payment_request")
    if not payment_request or payment_request["status"] != "pending":
        raise HTTPException(status_code=400, detail="Нэмэлт хөлсний хүсэлт байхгүй эсвэл аль хэдийн шийдэгдсэн")
    
    new_price = task.get("price", 0) + payment_request["amount"]
    payment_request["status"] = "approved"
    
    await db.tasks.update_one(
        {"id": task_id},
        {
            "$set": {
                "payment_request": payment_request,
                "price": new_price
            }
        }
    )
    
    return {"success": True, "message": f"Нэмэлт хөлс батлагдлаа. Шинэ үнэ: {new_price:,.0f}₮"}

@api_router.put("/tasks/{task_id}/reject-payment-request")
async def reject_payment_request(task_id: str, current_user: User = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task["creator_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Зөвхөн task үүсгэгч татгалзах эрхтэй")
    
    payment_request = task.get("payment_request")
    if not payment_request or payment_request["status"] != "pending":
        raise HTTPException(status_code=400, detail="Нэмэлт хөлсний хүсэлт байхгүй эсвэл аль хэдийн шийдэгдсэн")
    
    payment_request["status"] = "rejected"
    
    await db.tasks.update_one(
        {"id": task_id},
        {"$set": {"payment_request": payment_request}}
    )
    
    return {"success": True, "message": "Нэмэлт хөлсний хүсэлт татгалзагдлаа"}

@api_router.post("/tasks/{task_id}/add-tip")
async def add_tip(task_id: str, tip: TipCreate, current_user: User = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task["creator_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Зөвхөн task үүсгэгч тип өгөх эрхтэй")
    
    if task["status"] != "completed":
        raise HTTPException(status_code=400, detail="Зөвхөн дууссан task-д тип өгч болно")
    
    new_price = task.get("price", 0) + tip.amount
    
    await db.tasks.update_one(
        {"id": task_id},
        {
            "$set": {
                "tip_amount": tip.amount,
                "price": new_price
            }
        }
    )
    
    return {"success": True, "message": f"Тип нэмэгдлээ! Нийт: {new_price:,.0f}₮"}

@api_router.get("/tasks/{task_id}/chat-room")
async def get_chat_room(task_id: str, current_user: User = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task["creator_id"] != current_user.id and task.get("helper_id") != current_user.id:
        raise HTTPException(status_code=403, detail="Зөвхөн task-ын оролцогчид чат үзэх эрхтэй")
    
    room_id = f"task_{task_id}"
    return {"room_id": room_id, "task_id": task_id}

# ===================== CHAT ENDPOINTS =====================

@api_router.get("/chat/{room_id}/messages")
async def get_messages(room_id: str, current_user: User = Depends(get_current_user)):
    messages = await db.messages.find({"room_id": room_id}, {"_id": 0}).sort("timestamp", 1).to_list(1000)
    
    for msg in messages:
        if isinstance(msg.get('timestamp'), str):
            msg['timestamp'] = datetime.fromisoformat(msg['timestamp'])
    
    return messages

@api_router.post("/chat/{room_id}/messages")
async def send_message(room_id: str, msg: MessageCreate, current_user: User = Depends(get_current_user)):
    task_id = room_id.replace("task_", "")
    
    message = ChatMessage(
        room_id=room_id,
        task_id=task_id,
        sender_id=current_user.id,
        sender_name=current_user.name,
        message=msg.message
    )
    
    msg_dict = message.model_dump()
    msg_dict['timestamp'] = msg_dict['timestamp'].isoformat()
    
    await db.messages.insert_one(msg_dict)
    
    await manager.broadcast(room_id, message.model_dump(mode='json'))
    
    return message

# ===================== REVIEW ENDPOINTS =====================

@api_router.post("/reviews")
async def create_review(review: ReviewCreate, current_user: User = Depends(get_current_user)):
    task = await db.tasks.find_one({"id": review.task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task["status"] != "completed":
        raise HTTPException(status_code=400, detail="Зөвхөн дууссан task-д үнэлгээ өгч болно")
    
    if task.get("is_paid") and task.get("payment_status") != "confirmed":
        raise HTTPException(
            status_code=400, 
            detail="Төлбөртэй task-д үнэлгээ өгөхийн өмнө төлбөр баталгаажсан байх ёстой"
        )
    
    existing = await db.reviews.find_one({"task_id": review.task_id, "reviewer_id": current_user.id})
    if existing:
        raise HTTPException(status_code=400, detail="Та аль хэдийн үнэлгээ өгсөн байна")
    
    review_obj = Review(
        **review.model_dump(),
        reviewer_id=current_user.id,
        reviewer_name=current_user.name
    )
    
    review_dict = review_obj.model_dump()
    review_dict['created_at'] = review_dict['created_at'].isoformat()
    
    await db.reviews.insert_one(review_dict)
    
    user_reviews = await db.reviews.find({"reviewed_user_id": review.reviewed_user_id}).to_list(1000)
    if user_reviews:
        avg_rating = sum(r["rating"] for r in user_reviews) / len(user_reviews)
        await db.users.update_one(
            {"id": review.reviewed_user_id},
            {"$set": {"rating": round(avg_rating, 1), "total_reviews": len(user_reviews)}}
        )
    
    return {"success": True, "message": "Үнэлгээ амжилттай өгөгдлөө"}

@api_router.get("/users/{user_id}/reviews")
async def get_user_reviews(user_id: str):
    reviews = await db.reviews.find({"reviewed_user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    for review in reviews:
        if isinstance(review.get('created_at'), str):
            review['created_at'] = datetime.fromisoformat(review['created_at'])
    
    return reviews

@api_router.get("/users/{user_id}")
async def get_user(user_id: str):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="Хэрэглэгч олдсонгүй")
    
    if isinstance(user.get('created_at'), str):
        user['created_at'] = datetime.fromisoformat(user['created_at'])
    
    return user

# ===================== WEBSOCKET =====================

@app.websocket("/ws/chat/{room_id}")
async def websocket_chat(websocket: WebSocket, room_id: str):
    await manager.connect(room_id, websocket)
    try:
        while True:
            data = await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(room_id, websocket)

# ===================== CATEGORIES =====================

@api_router.get("/categories")
async def get_categories():
    """Get all available service categories - Clean 2-level structure"""
    categories = {
        "home_repair": {
            "name": "Байр, гэрийн засвар",
            "icon": "Home",
            "color": "#0F766E",
            "image": "https://images.pexels.com/photos/5691640/pexels-photo-5691640.jpeg",
            "subcategories": [
                {"value": "carpentry", "label": "Мужааны ажил"},
                {"value": "electrical", "label": "Цахилгааны ажил"},
                {"value": "plumbing", "label": "Сантехникийн ажил"},
                {"value": "wall_repair", "label": "Ханын засвар (шпаклёвк, будаг)"},
                {"value": "small_repair", "label": "Жижиг засвар үйлчилгээ"},
                {"value": "other_repair", "label": "Бусад засвар"}
            ]
        },
        "delivery": {
            "name": "Хүргэлт, зөөвөр",
            "icon": "Truck",
            "color": "#EA580C",
            "image": "https://images.pexels.com/photos/7363082/pexels-photo-7363082.jpeg",
            "subcategories": [
                {"value": "light_cargo", "label": "Хөнгөн ачаа зөөвөр"},
                {"value": "furniture_moving", "label": "Тавилга өргөх, шилжүүлэх"},
                {"value": "order_delivery", "label": "Захиалгын бараа хүргэлт"},
                {"value": "construction_materials", "label": "Барилгын материал зөөвөр"},
                {"value": "distance_moving", "label": "Алсын / ойрын зөөвөр"},
                {"value": "other_transport", "label": "Бусад тээвэр, зөөвөр"}
            ]
        },
        "cleaning": {
            "name": "Цэвэрлэгээ, ариутгал",
            "icon": "Sparkles",
            "color": "#3B82F6",
            "image": "https://images.pexels.com/photos/6195276/pexels-photo-6195276.jpeg",
            "subcategories": [
                {"value": "carpet_cleaning", "label": "Хивс угаалга"},
                {"value": "furniture_cleaning", "label": "Буйдан, тавилга цэвэрлэгээ"},
                {"value": "chemical_cleaning", "label": "Хими цэвэрлэгээ"},
                {"value": "window_cleaning", "label": "Цонх угаах"},
                {"value": "deep_cleaning", "label": "Их цэвэрлэгээ (нүүхийн өмнө/дараа)"},
                {"value": "disinfection", "label": "Ариутгал, халдваргүйжүүлэлт"},
                {"value": "other_cleaning", "label": "Бусад цэвэрлэгээ"}
            ]
        },
        "auto_help": {
            "name": "Авто замын тусламж",
            "icon": "Car",
            "color": "#10B981",
            "image": "https://images.pexels.com/photos/3807517/pexels-photo-3807517.jpeg",
            "subcategories": [
                {"value": "battery_jump", "label": "Аккумлятороор асаах"},
                {"value": "tire_change", "label": "Дугуй хийлэх, солих"},
                {"value": "car_unlock", "label": "Машин онгойлгох"},
                {"value": "roadside_repair", "label": "Жижиг эвдрэл засвар (зам дээр)"},
                {"value": "towing", "label": "Чирэх, ачих"},
                {"value": "other_auto", "label": "Бусад авто тусламж"}
            ]
        },
        "store_pickup": {
            "name": "Дэлгүүр бараа авчирах",
            "icon": "ShoppingBag",
            "color": "#8B5CF6",
            "image": "https://images.pexels.com/photos/9811694/pexels-photo-9811694.jpeg",
            "subcategories": [
                {"value": "supermarket", "label": "Супермаркет (хүнс, ахуйн бараа)"},
                {"value": "pharmacy", "label": "Эмийн сан"},
                {"value": "construction_store", "label": "Барилгын материал"},
                {"value": "household_items", "label": "Гэр ахуйн жижиг хэрэгсэл"},
                {"value": "documents", "label": "Бичиг баримт"}
            ]
        },
        "hourly_jobs": {
            "name": "Цагийн ажилууд",
            "icon": "Clock",
            "color": "#F59E0B",
            "image": "https://images.pexels.com/photos/3184465/pexels-photo-3184465.jpeg",
            "subcategories": [
                {"value": "hourly_manual", "label": "Хүнд хүчний (барилга, агуулах, нүүдэл)"},
                {"value": "hourly_service", "label": "Худалдаа, үйлчилгээ (касс, гал тогоо)"},
                {"value": "hourly_event", "label": "Эвент (тайз угсрах, зочин угтах)"},
                {"value": "hourly_outdoor", "label": "Гадаа ажил (цас цэвэрлэх, зүлэг)"},
                {"value": "hourly_office", "label": "Офис / Digital (мэдээлэл шивэх, баримт)"}
            ]
        }
    }
    return categories

@api_router.get("/")
async def root():
    return {"message": "Tuslay24 API - Real help marketplace", "version": "2.0.0"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

# Include the router
app.include_router(api_router)

# Root level health check for Kubernetes
@app.get("/health")
async def root_health():
    return {"status": "healthy"}

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
