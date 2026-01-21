from fastapi import FastAPI, APIRouter, HTTPException, WebSocket, WebSocketDisconnect, Depends, Header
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
import json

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
    rating: float = 0.0
    total_reviews: int = 0
    verified: bool = False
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
    original_price: Optional[float] = None  # Original agreed price
    tip_amount: Optional[float] = None  # Tip from creator
    payment_status: Literal["pending", "paid", "confirmed"] = "pending"  # Payment confirmation
    payment_request: Optional[dict] = None  # {"amount": float, "reason": str, "status": "pending/approved/rejected", "requested_at": str}
    urgency: Optional[Literal["urgent", "soon", "scheduled", "flexible"]] = "flexible"  # Task urgency
    scheduled_start_time: Optional[datetime] = None  # When task should start
    scheduled_end_time: Optional[datetime] = None  # When task should end
    duration_hours: Optional[float] = None  # Duration in hours
    creator_id: str
    creator_name: str
    creator_phone: str
    helper_id: Optional[str] = None
    helper_name: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    accepted_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    paid_at: Optional[datetime] = None  # When creator marked as paid
    payment_confirmed_at: Optional[datetime] = None  # When helper confirmed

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

class TaskCreate(BaseModel):
    title: str
    description: str
    category: str
    subcategory: str
    location: dict
    is_paid: bool
    price: Optional[float] = None
    urgency: Optional[str] = "flexible"  # urgent, soon, scheduled, flexible
    scheduled_start_time: Optional[str] = None  # ISO format datetime string
    scheduled_end_time: Optional[str] = None  # ISO format datetime string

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
    except jwt.JWTError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ===================== AUTH ENDPOINTS =====================

@api_router.post("/auth/request-otp")
async def request_otp(request: OTPRequest):
    """Mock SMS OTP - Always returns success"""
    # In production, integrate with Twilio or local SMS gateway
    # For now, we mock it and always accept "123456" as valid OTP
    return {
        "success": True,
        "message": "OTP илгээгдлээ (Mock: 123456 ашиглана уу)",
        "phone": request.phone
    }

@api_router.post("/auth/verify-otp")
async def verify_otp(request: OTPVerify):
    """Verify OTP - Mock accepts '123456'"""
    if request.otp != "123456":
        raise HTTPException(status_code=400, detail="Буруу OTP код")
    
    # Check if user exists
    user = await db.users.find_one({"phone": request.phone}, {"_id": 0})
    
    if user:
        # Existing user - return token
        token = create_access_token({"user_id": user["id"]})
        return {
            "success": True,
            "token": token,
            "user": user,
            "is_new_user": False
        }
    else:
        # New user - needs to register
        return {
            "success": True,
            "is_new_user": True,
            "phone": request.phone
        }

@api_router.post("/auth/register")
async def register(request: RegisterRequest):
    """Register new user"""
    # Check if user already exists
    existing = await db.users.find_one({"phone": request.phone})
    if existing:
        raise HTTPException(status_code=400, detail="Энэ дугаар бүртгэлтэй байна")
    
    user = User(
        phone=request.phone,
        name=request.name,
        role=request.role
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
    """Get current user"""
    return current_user

# ===================== TASK ENDPOINTS =====================

@api_router.post("/tasks", response_model=Task)
async def create_task(task: TaskCreate, current_user: User = Depends(get_current_user)):
    """Create a new task"""
    
    # Calculate duration if both times provided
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
        **task.model_dump(exclude={'scheduled_start_time', 'scheduled_end_time'}),
        creator_id=current_user.id,
        creator_name=current_user.name,
        creator_phone=current_user.phone,
        original_price=task.price,  # Save original price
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
    return task_obj

@api_router.get("/tasks", response_model=List[Task])
async def get_tasks(
    status: Optional[str] = None,
    category: Optional[str] = None,
    is_paid: Optional[bool] = None,
    current_user: User = Depends(get_current_user)
):
    """Get tasks with filters"""
    query = {}
    
    if status:
        query["status"] = status
    if category:
        query["category"] = category
    if is_paid is not None:
        query["is_paid"] = is_paid
    
    tasks = await db.tasks.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    # Convert ISO strings back to datetime and hide phone numbers
    for task in tasks:
        if isinstance(task.get('created_at'), str):
            task['created_at'] = datetime.fromisoformat(task['created_at'])
        if task.get('accepted_at') and isinstance(task['accepted_at'], str):
            task['accepted_at'] = datetime.fromisoformat(task['accepted_at'])
        if task.get('completed_at') and isinstance(task['completed_at'], str):
            task['completed_at'] = datetime.fromisoformat(task['completed_at'])
        
        # Hide phone number if task is not accepted yet and user is not the creator
        if task['status'] == 'open' and task['creator_id'] != current_user.id:
            task['creator_phone'] = '***-****'
    
    return tasks

@api_router.get("/tasks/{task_id}", response_model=Task)
async def get_task(task_id: str, current_user: User = Depends(get_current_user)):
    """Get task by ID"""
    task = await db.tasks.find_one({"id": task_id}, {"_id": 0})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    # Convert ISO strings back to datetime
    if isinstance(task.get('created_at'), str):
        task['created_at'] = datetime.fromisoformat(task['created_at'])
    if task.get('accepted_at') and isinstance(task['accepted_at'], str):
        task['accepted_at'] = datetime.fromisoformat(task['accepted_at'])
    if task.get('completed_at') and isinstance(task['completed_at'], str):
        task['completed_at'] = datetime.fromisoformat(task['completed_at'])
    if task.get('paid_at') and isinstance(task['paid_at'], str):
        task['paid_at'] = datetime.fromisoformat(task['paid_at'])
    if task.get('payment_confirmed_at') and isinstance(task['payment_confirmed_at'], str):
        task['payment_confirmed_at'] = datetime.fromisoformat(task['payment_confirmed_at'])
    if task.get('scheduled_start_time') and isinstance(task['scheduled_start_time'], str):
        task['scheduled_start_time'] = datetime.fromisoformat(task['scheduled_start_time'])
    if task.get('scheduled_end_time') and isinstance(task['scheduled_end_time'], str):
        task['scheduled_end_time'] = datetime.fromisoformat(task['scheduled_end_time'])
    
    # Hide phone number if task is not accepted yet and user is not the creator or helper
    if task['status'] == 'open' and task['creator_id'] != current_user.id:
        task['creator_phone'] = '***-****'
    
    return Task(**task)

@api_router.put("/tasks/{task_id}/accept")
async def accept_task(task_id: str, current_user: User = Depends(get_current_user)):
    """Accept a task as helper"""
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
    """Mark task as completed"""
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
    """Cancel a task"""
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
    """Creator marks task as paid"""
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
    """Helper confirms payment received"""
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
    """Helper requests additional payment"""
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task.get("helper_id") != current_user.id:
        raise HTTPException(status_code=403, detail="Зөвхөн helper нэмэлт хөлс хүсэх эрхтэй")
    
    if task["status"] not in ["accepted", "in_progress"]:
        raise HTTPException(status_code=400, detail="Зөвхөн ажил хийж байх үед нэмэлт хөлс хүсэж болно")
    
    # Check if already requested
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
    """Creator approves additional payment request"""
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task["creator_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Зөвхөн task үүсгэгч батлах эрхтэй")
    
    payment_request = task.get("payment_request")
    if not payment_request or payment_request["status"] != "pending":
        raise HTTPException(status_code=400, detail="Нэмэлт хөлсний хүсэлт байхгүй эсвэл аль хэдийн шийдэгдсэн")
    
    # Update payment request status and add to price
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
    """Creator rejects additional payment request"""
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
    
    return {"success": True, "message": "Нэмэлт хөлсний хүсэлт татгалзагдлаа. Task үргэлжилнэ."}

@api_router.post("/tasks/{task_id}/add-tip")
async def add_tip(task_id: str, tip: TipCreate, current_user: User = Depends(get_current_user)):
    """Creator adds a tip"""
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task["creator_id"] != current_user.id:
        raise HTTPException(status_code=403, detail="Зөвхөн task үүсгэгч тип өгөх эрхтэй")
    
    if task["status"] != "completed":
        raise HTTPException(status_code=400, detail="Зөвхөн дууссан task-д тип өгч болно")
    
    # Add tip to price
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
    """Get or create chat room for a task"""
    task = await db.tasks.find_one({"id": task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    # Check if user is part of this task
    if task["creator_id"] != current_user.id and task.get("helper_id") != current_user.id:
        raise HTTPException(status_code=403, detail="Зөвхөн task-ын оролцогчид чат үзэх эрхтэй")
    
    room_id = f"task_{task_id}"
    return {"room_id": room_id, "task_id": task_id}

# ===================== CHAT ENDPOINTS =====================

@api_router.get("/chat/{room_id}/messages")
async def get_messages(room_id: str, current_user: User = Depends(get_current_user)):
    """Get chat messages"""
    messages = await db.messages.find({"room_id": room_id}, {"_id": 0}).sort("timestamp", 1).to_list(1000)
    
    for msg in messages:
        if isinstance(msg.get('timestamp'), str):
            msg['timestamp'] = datetime.fromisoformat(msg['timestamp'])
    
    return messages

@api_router.post("/chat/{room_id}/messages")
async def send_message(room_id: str, msg: MessageCreate, current_user: User = Depends(get_current_user)):
    """Send a chat message"""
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
    
    # Broadcast to WebSocket connections
    await manager.broadcast(room_id, message.model_dump(mode='json'))
    
    return message

# ===================== REVIEW ENDPOINTS =====================

@api_router.post("/reviews")
async def create_review(review: ReviewCreate, current_user: User = Depends(get_current_user)):
    """Create a review"""
    task = await db.tasks.find_one({"id": review.task_id})
    if not task:
        raise HTTPException(status_code=404, detail="Task олдсонгүй")
    
    if task["status"] != "completed":
        raise HTTPException(status_code=400, detail="Зөвхөн дууссан task-д үнэлгээ өгч болно")
    
    # Check if task is paid and payment is confirmed
    if task.get("is_paid") and task.get("payment_status") != "confirmed":
        raise HTTPException(
            status_code=400, 
            detail="Төлбөртэй task-д үнэлгээ өгөхийн өмнө төлбөр баталгаажсан байх ёстой"
        )
    
    # Check if already reviewed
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
    
    # Update user rating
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
    """Get reviews for a user"""
    reviews = await db.reviews.find({"reviewed_user_id": user_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    
    for review in reviews:
        if isinstance(review.get('created_at'), str):
            review['created_at'] = datetime.fromisoformat(review['created_at'])
    
    return reviews

@api_router.get("/users/{user_id}")
async def get_user(user_id: str):
    """Get user profile"""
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
            # Messages are sent via REST API, WebSocket is only for receiving
    except WebSocketDisconnect:
        manager.disconnect(room_id, websocket)

# ===================== ROOT & HEALTH =====================

@api_router.get("/")
async def root():
    return {"message": "Tuslay API - Real help marketplace", "version": "1.0.0"}

@api_router.get("/health")
async def health():
    return {"status": "healthy"}

@api_router.get("/categories")
async def get_categories():
    """Get all available service categories - 3 level structure"""
    categories = {
        "daily_urgent": {
            "name": "Өдөр тутмын яаралтай хэрэгцээ",
            "icon": "🚨",
            "description": "Яаралтай шийдвэрлэх шаардлагатай үйлчилгээнүүд",
            "sub_scopes": {
                "roadside": {
                    "name": "Зам дээрх тусламж",
                    "icon": "🚗",
                    "services": [
                        {"value": "battery_jump", "label": "Машин асаах (battery jump)"},
                        {"value": "tire_change", "label": "Дугуй солих"},
                        {"value": "fuel_delivery", "label": "Түлш хүргэлт"},
                        {"value": "tow_truck", "label": "Чирэх (tow truck)"},
                        {"value": "cold_start", "label": "Хүйтэнд асаалт"}
                    ]
                },
                "home_repair": {
                    "name": "Гэрийн жижиг засвар",
                    "icon": "🔧",
                    "services": [
                        {"value": "electrical", "label": "Цахилгаан (унтраалга, гэрэл)"},
                        {"value": "plumbing", "label": "Ус, сантехник"},
                        {"value": "lock_door", "label": "Хаалга, цоож"},
                        {"value": "glass_replace", "label": "Шил солих"}
                    ]
                },
                "cleaning": {
                    "name": "Цэвэрлэгээ",
                    "icon": "🧹",
                    "services": [
                        {"value": "apartment", "label": "Орон сууц"},
                        {"value": "office", "label": "Оффис"},
                        {"value": "rental", "label": "Түрээсийн байр"},
                        {"value": "commercial", "label": "Үйлчилгээний газрууд"}
                    ]
                }
            }
        },
        "urban_services": {
            "name": "Хотын амьдралтай холбоотой үйлчилгээ",
            "icon": "🏙️",
            "description": "Хотод амьдрахад хэрэгтэй үйлчилгээнүүд",
            "sub_scopes": {
                "moving_delivery": {
                    "name": "Нүүлгэлт, ачаа зөөвөр",
                    "icon": "📦",
                    "services": [
                        {"value": "small_moving", "label": "Жижиг нүүлгэлт"},
                        {"value": "furniture_moving", "label": "Тавилга зөөх"},
                        {"value": "marketplace_delivery", "label": "Marketplace delivery helper"}
                    ]
                },
                "handyman": {
                    "name": "Гар ур чадварын үйлчилгээ",
                    "icon": "🛠️",
                    "services": [
                        {"value": "furniture_assembly", "label": "Тавилга угсралт"},
                        {"value": "curtain_rod", "label": "Хөшиг, карниз"},
                        {"value": "tv_router_install", "label": "TV, router суурилуулалт"},
                        {"value": "wall_mounting", "label": "Хана таазанд юм тогтоох"}
                    ]
                },
                "childcare": {
                    "name": "Хүүхэд асрах / асрагч",
                    "icon": "👶",
                    "services": [
                        {"value": "hourly", "label": "Цагаар"},
                        {"value": "daily", "label": "Өдөр өнжүүлэх маягаар"}
                    ]
                }
            }
        },
        "health_safety": {
            "name": "Эрүүл мэнд, аюулгүй байдал",
            "icon": "🏥",
            "description": "Эрүүл мэндтэй холбоотой тусламж",
            "sub_scopes": {
                "elderly_care": {
                    "name": "Асаргаа, сувилахуйн тусламж",
                    "icon": "👵",
                    "services": [
                        {"value": "elderly_care", "label": "Ахмад настны асаргаа"},
                        {"value": "temp_caregiver", "label": "Түр сувилагч"},
                        {"value": "medicine_pickup", "label": "Эм тариа авч өгөх"}
                    ]
                },
                "hospital_transport": {
                    "name": "Эмнэлэгт хүргэх / хамт явах",
                    "icon": "🚑",
                    "services": [
                        {"value": "elderly_disabled", "label": "Хөгшид, хөгжлийн бэрхшээлтэй иргэд"},
                        {"value": "countryside_visitor", "label": "Хөдөө орон нутгаас хотод ирсэн хүмүүс"}
                    ]
                }
            }
        },
        "business_b2b": {
            "name": "Бизнес & B2B туслах үйлчилгээ",
            "icon": "💼",
            "description": "Бизнест зориулсан үйлчилгээнүүд",
            "sub_scopes": {
                "temp_staff": {
                    "name": "Бизнесийн \"түр туслах\"",
                    "icon": "👷",
                    "services": [
                        {"value": "packing", "label": "Бараа савлах"},
                        {"value": "inventory", "label": "Тооллого"},
                        {"value": "event_staff", "label": "Event staff"},
                        {"value": "warehouse", "label": "Warehouse helper"}
                    ]
                },
                "documentation": {
                    "name": "Баримт бичиг, бичиг цаас",
                    "icon": "📋",
                    "services": [
                        {"value": "queue_waiting", "label": "Төрийн байгууллагын дараалалд зогсох"},
                        {"value": "document_prep", "label": "Материал бүрдүүлэх"}
                    ]
                }
            }
        },
        "digital_youth": {
            "name": "Дижитал & залууст зориулсан",
            "icon": "💻",
            "description": "Технологи болон залууст зориулсан",
            "sub_scopes": {
                "it_help": {
                    "name": "IT жижиг тусламж",
                    "icon": "🖥️",
                    "services": [
                        {"value": "printer_setup", "label": "Printer тохируулах"},
                        {"value": "wifi_fix", "label": "Wi-Fi засах"},
                        {"value": "software_install", "label": "Программ хангамж суулгах"},
                        {"value": "app_email_setup", "label": "App / email тохируулах"}
                    ]
                },
                "online_help": {
                    "name": "Онлайн туслах",
                    "icon": "✍️",
                    "services": [
                        {"value": "cv_writing", "label": "CV бичих"},
                        {"value": "form_filling", "label": "Form бөглөх"},
                        {"value": "translation", "label": "Орчуулга, бичвэр"}
                    ]
                }
            }
        }
    }
    return categories

# Include the router
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
