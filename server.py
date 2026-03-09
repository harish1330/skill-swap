from fastapi import FastAPI, APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from jose import JWTError, jwt
import bcrypt
from enum import Enum

# Bcrypt only supports passwords up to 72 bytes
BCRYPT_MAX_PASSWORD_BYTES = 72


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Auth / JWT settings
JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY", "CHANGE_ME_IN_PRODUCTION")
JWT_ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_MINUTES = 60 * 24 * 7  # 7 days

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# Define Models
class StatusCheck(BaseModel):
    model_config = ConfigDict(extra="ignore")  # Ignore MongoDB's _id field
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    client_name: str
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class StatusCheckCreate(BaseModel):
    client_name: str


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    user_id: Optional[str] = None


class UserBase(BaseModel):
    name: str
    email: EmailStr
    location: Optional[str] = None
    bio: Optional[str] = None
    skills_offer: List[str] = []
    skills_wanted: List[str] = []
    avatar_url: Optional[str] = None


class UserCreate(UserBase):
    password: str


class UserInDB(UserBase):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    password_hash: str
    is_bot: bool = False
    rating: float = 0.0
    rating_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class UserPublic(UserBase):
    id: str
    is_bot: bool = False
    rating: float
    rating_count: int


class SwapStatus(str, Enum):
    pending = "pending"
    accepted = "accepted"
    rejected = "rejected"
    completed = "completed"


class SwapRequestBase(BaseModel):
    skill_offered: str
    skill_requested: str
    message: Optional[str] = None


class SwapRequestCreate(SwapRequestBase):
    receiver_id: str


class SwapRequestInDB(SwapRequestBase):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    sender_id: str
    receiver_id: str
    status: SwapStatus = SwapStatus.pending
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class SwapRequestPublic(SwapRequestBase):
    id: str
    sender_id: str
    receiver_id: str
    status: SwapStatus
    created_at: datetime
    updated_at: datetime


class MessageCreate(BaseModel):
    swap_id: str
    content: str


class MessageInDB(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    swap_id: str
    sender_id: str
    receiver_id: str
    content: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class MessagePublic(BaseModel):
    id: str
    swap_id: str
    sender_id: str
    receiver_id: str
    content: str
    created_at: datetime


class SessionStatus(str, Enum):
    scheduled = "scheduled"
    done = "done"
    cancelled = "cancelled"


class SessionCreate(BaseModel):
    swap_id: str
    scheduled_at: datetime
    meeting_link: str


class SessionInDB(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    swap_id: str
    scheduled_at: datetime
    meeting_link: str
    status: SessionStatus = SessionStatus.scheduled
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class SessionPublic(BaseModel):
    id: str
    swap_id: str
    scheduled_at: datetime
    meeting_link: str
    status: SessionStatus
    created_at: datetime
    updated_at: datetime


def _truncate_password_for_bcrypt(password: str) -> bytes:
    """Bcrypt accepts at most 72 bytes; truncate to avoid ValueError."""
    pw_bytes = password.encode("utf-8")
    if len(pw_bytes) > BCRYPT_MAX_PASSWORD_BYTES:
        pw_bytes = pw_bytes[:BCRYPT_MAX_PASSWORD_BYTES]
    return pw_bytes


def verify_password(plain_password: str, hashed_password: str) -> bool:
    pw_bytes = _truncate_password_for_bcrypt(plain_password)
    return bcrypt.checkpw(pw_bytes, hashed_password.encode("utf-8"))


def get_password_hash(password: str) -> str:
    pw_bytes = _truncate_password_for_bcrypt(password)
    return bcrypt.hashpw(pw_bytes, bcrypt.gensalt()).decode("utf-8")


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES))
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, JWT_SECRET_KEY, algorithm=JWT_ALGORITHM)
    return encoded_jwt


async def get_user_by_email(email: str) -> Optional[dict]:
    return await db.users.find_one({"email": email})


async def get_user_by_id(user_id: str) -> Optional[dict]:
    return await db.users.find_one({"id": user_id})


async def authenticate_user(email: str, password: str) -> Optional[dict]:
    user = await get_user_by_email(email)
    if not user:
        return None
    if not verify_password(password, user["password_hash"]):
        return None
    return user


async def get_current_user(token: str = Depends(oauth2_scheme)) -> dict:
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, JWT_SECRET_KEY, algorithms=[JWT_ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
        token_data = TokenData(user_id=user_id)
    except JWTError:
        raise credentials_exception
    user = await get_user_by_id(token_data.user_id)
    if user is None:
        raise credentials_exception
    return user


def user_doc_to_public(doc: dict) -> UserPublic:
    return UserPublic(
        id=doc["id"],
        name=doc["name"],
        email=doc["email"],
        location=doc.get("location"),
        bio=doc.get("bio"),
        skills_offer=doc.get("skills_offer", []),
        skills_wanted=doc.get("skills_wanted", []),
        avatar_url=doc.get("avatar_url"),
        is_bot=doc.get("is_bot", False),
        rating=doc.get("rating", 0.0),
        rating_count=doc.get("rating_count", 0),
    )

@api_router.get("/")
async def root():
    return {"message": "Hello World"}


# Auth routes
@api_router.post("/auth/register", response_model=UserPublic)
async def register_user(payload: UserCreate):
    existing = await get_user_by_email(payload.email)
    if existing:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

    user_in_db = UserInDB(
        name=payload.name,
        email=payload.email,
        location=payload.location,
        bio=payload.bio,
        skills_offer=payload.skills_offer,
        skills_wanted=payload.skills_wanted,
        avatar_url=payload.avatar_url,
        password_hash=get_password_hash(payload.password),
    )

    await db.users.insert_one(user_in_db.model_dump())
    return user_doc_to_public(user_in_db.model_dump())


@api_router.post("/auth/login", response_model=Token)
async def login_for_access_token(form_data: OAuth2PasswordRequestForm = Depends()):
    user = await authenticate_user(form_data.username, form_data.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = create_access_token(data={"sub": user["id"]})
    return Token(access_token=access_token, token_type="bearer")


@api_router.get("/auth/me", response_model=UserPublic)
async def read_users_me(current_user: dict = Depends(get_current_user)):
    return user_doc_to_public(current_user)


# User profile routes
@api_router.get("/users/{user_id}", response_model=UserPublic)
async def get_user(user_id: str):
    user = await get_user_by_id(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
    return user_doc_to_public(user)


class UserUpdate(BaseModel):
    name: Optional[str] = None
    location: Optional[str] = None
    bio: Optional[str] = None
    skills_offer: Optional[List[str]] = None
    skills_wanted: Optional[List[str]] = None
    avatar_url: Optional[str] = None


@api_router.put("/users/me", response_model=UserPublic)
async def update_user_me(update: UserUpdate, current_user: dict = Depends(get_current_user)):
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    if not update_data:
        return user_doc_to_public(current_user)

    update_data["updated_at"] = datetime.now(timezone.utc)
    await db.users.update_one({"id": current_user["id"]}, {"$set": update_data})
    updated = await get_user_by_id(current_user["id"])
    return user_doc_to_public(updated)


@api_router.get("/users/search", response_model=List[UserPublic])
async def search_users(
    offer: Optional[str] = None,
    want: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    query: dict = {"id": {"$ne": current_user["id"]}}
    if offer:
        query["skills_offer"] = {"$in": [offer]}
    if want:
        query["skills_wanted"] = {"$in": [want]}

    cursor = db.users.find(query)
    users = await cursor.to_list(100)
    return [user_doc_to_public(u) for u in users]


@api_router.get("/users/browse", response_model=List[UserPublic])
async def browse_all_users(current_user: dict = Depends(get_current_user)):
    """Return all users except self for Browse Skills page."""
    cursor = db.users.find({"id": {"$ne": current_user["id"]}})
    users = await cursor.to_list(200)
    return [user_doc_to_public(u) for u in users]


@api_router.get("/matches/suggestions", response_model=List[UserPublic])
async def get_match_suggestions(current_user: dict = Depends(get_current_user)):
    my_offer = set(current_user.get("skills_offer", []))
    my_want = set(current_user.get("skills_wanted", []))

    if not my_offer and not my_want:
        return []

    query = {
        "id": {"$ne": current_user["id"]},
        "skills_offer": {"$in": list(my_want)} if my_want else {"$exists": True},
    }

    candidates = await db.users.find(query).to_list(200)

    scored = []
    for c in candidates:
        their_offer = set(c.get("skills_offer", []))
        their_want = set(c.get("skills_wanted", []))

        offer_match = len(their_offer & my_want)
        want_match = len(their_want & my_offer)
        if offer_match == 0 and want_match == 0:
            continue

        score = offer_match * 2 + want_match + float(c.get("rating", 0)) * 0.5
        scored.append((score, c))

    scored.sort(key=lambda x: x[0], reverse=True)
    top = [user_doc_to_public(c) for _, c in scored[:20]]
    return top


# Swap requests
@api_router.post("/swaps", response_model=SwapRequestPublic)
async def create_swap_request(
    payload: SwapRequestCreate,
    current_user: dict = Depends(get_current_user),
):
    receiver = await get_user_by_id(payload.receiver_id)
    if not receiver:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Receiver not found")

    swap_in_db = SwapRequestInDB(
        sender_id=current_user["id"],
        receiver_id=payload.receiver_id,
        skill_offered=payload.skill_offered,
        skill_requested=payload.skill_requested,
        message=payload.message,
    )
    await db.swap_requests.insert_one(swap_in_db.model_dump())
    # If receiver is a bot, auto-accept and send an automatic message
    if receiver.get("is_bot"):
        now = datetime.now(timezone.utc)
        await db.swap_requests.update_one(
            {"id": swap_in_db.id},
            {"$set": {"status": SwapStatus.accepted, "updated_at": now}},
        )
        bot_reply = MessageInDB(
            swap_id=swap_in_db.id,
            sender_id=receiver["id"],
            receiver_id=current_user["id"],
            content=(
                f"Hi {current_user.get('name') or ''}! I accepted your request. "
                f"When would you like to start exchanging {payload.skill_requested} ↔ {payload.skill_offered}?"
            ).strip(),
        )
        await db.messages.insert_one(bot_reply.model_dump())
        updated = await db.swap_requests.find_one({"id": swap_in_db.id})
        return SwapRequestPublic(**updated)

    return SwapRequestPublic(**swap_in_db.model_dump())


@api_router.post("/dev/seed-bots", response_model=dict)
async def seed_bots():
    """
    Seed a few bot users into MongoDB for demos.
    Enabled only when ALLOW_DEV_SEED=true is set in environment variables.
    """
    if os.environ.get("ALLOW_DEV_SEED", "false").lower() != "true":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Seeding disabled")

    bots = [
        {
            "name": "Alice Johnson",
            "email": "alice.bot@skillswap.local",
            "location": "San Francisco, CA",
            "bio": "Experienced web developer and designer",
            "skills_offer": ["React Development", "UI/UX Design"],
            "skills_wanted": ["Digital Marketing"],
            "rating": 5.0,
            "rating_count": 1,
        },
        {
            "name": "Bob Smith",
            "email": "bob.bot@skillswap.local",
            "location": "New York, NY",
            "bio": "Marketing expert and content creator",
            "skills_offer": ["Digital Marketing", "Content Writing"],
            "skills_wanted": ["React Development"],
            "rating": 5.0,
            "rating_count": 1,
        },
        {
            "name": "Charlie Brown",
            "email": "charlie.bot@skillswap.local",
            "location": "Austin, TX",
            "bio": "Data scientist and Python developer",
            "skills_offer": ["Python Programming", "Data Analysis"],
            "skills_wanted": ["UI/UX Design"],
            "rating": 0.0,
            "rating_count": 0,
        },
    ]

    created = 0
    for b in bots:
        existing = await get_user_by_email(b["email"])
        if existing:
            continue
        user_in_db = UserInDB(
            name=b["name"],
            email=b["email"],
            location=b["location"],
            bio=b["bio"],
            skills_offer=b["skills_offer"],
            skills_wanted=b["skills_wanted"],
            avatar_url=None,
            is_bot=True,
            rating=b["rating"],
            rating_count=b["rating_count"],
            password_hash=get_password_hash("bot-password"),
        )
        await db.users.insert_one(user_in_db.model_dump())
        created += 1

    return {"ok": True, "created": created}


@api_router.post("/dev/seed-test-users", response_model=dict)
async def seed_test_users():
    """
    Seed a few non-bot test users into MongoDB with known credentials.
    Enabled only when ALLOW_DEV_SEED=true is set in environment variables.

    Password for all seeded users: Test@123
    """
    if os.environ.get("ALLOW_DEV_SEED", "false").lower() != "true":
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Seeding disabled")

    password = "Test@123"
    users = [
        {
            "name": "Test User",
            "email": "test.user1@skillswap.local",
            "location": "Coimbatore, IN",
            "bio": "Frontend learner. Looking to swap skills and collaborate.",
            "skills_offer": ["HTML", "CSS", "JavaScript"],
            "skills_wanted": ["React Development", "UI/UX Design"],
        },
        {
            "name": "Arun Kumar",
            "email": "arun.kumar@skillswap.local",
            "location": "Chennai, IN",
            "bio": "Backend developer. Happy to teach APIs and databases.",
            "skills_offer": ["Python", "FastAPI", "MongoDB"],
            "skills_wanted": ["Digital Marketing", "Content Writing"],
        },
        {
            "name": "Meena S",
            "email": "meena.s@skillswap.local",
            "location": "Bengaluru, IN",
            "bio": "Designer and product thinker. I love clean UI.",
            "skills_offer": ["UI/UX Design", "Figma", "Wireframing"],
            "skills_wanted": ["Python Programming", "Data Analysis"],
        },
        {
            "name": "Rahul V",
            "email": "rahul.v@skillswap.local",
            "location": "Hyderabad, IN",
            "bio": "Content creator and SEO consultant.",
            "skills_offer": ["Content Writing", "SEO", "Digital Marketing"],
            "skills_wanted": ["JavaScript", "Node.js"],
        },
    ]

    created = 0
    for u in users:
        existing = await get_user_by_email(u["email"])
        if existing:
            continue

        user_in_db = UserInDB(
            name=u["name"],
            email=u["email"],
            location=u.get("location"),
            bio=u.get("bio"),
            skills_offer=u.get("skills_offer", []),
            skills_wanted=u.get("skills_wanted", []),
            avatar_url=None,
            is_bot=False,
            password_hash=get_password_hash(password),
        )
        await db.users.insert_one(user_in_db.model_dump())
        created += 1

    return {"ok": True, "created": created, "password": password}


@api_router.get("/swaps", response_model=List[SwapRequestPublic])
async def list_swaps(current_user: dict = Depends(get_current_user)):
    query = {
        "$or": [
            {"sender_id": current_user["id"]},
            {"receiver_id": current_user["id"]},
        ]
    }
    swaps = await db.swap_requests.find(query).to_list(200)
    return [SwapRequestPublic(**s) for s in swaps]


class SwapStatusUpdate(BaseModel):
    status: SwapStatus


@api_router.patch("/swaps/{swap_id}", response_model=SwapRequestPublic)
async def update_swap_status(
    swap_id: str,
    payload: SwapStatusUpdate,
    current_user: dict = Depends(get_current_user),
):
    swap = await db.swap_requests.find_one({"id": swap_id})
    if not swap:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Swap not found")

    if payload.status in {SwapStatus.accepted, SwapStatus.rejected} and swap["receiver_id"] != current_user["id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only receiver can accept/reject")

    if payload.status == SwapStatus.completed and current_user["id"] not in [swap["sender_id"], swap["receiver_id"]]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Only participants can complete swap")

    await db.swap_requests.update_one(
        {"id": swap_id},
        {"$set": {"status": payload.status.value, "updated_at": datetime.now(timezone.utc)}},
    )
    updated = await db.swap_requests.find_one({"id": swap_id})
    return SwapRequestPublic(**updated)


# Messages
@api_router.post("/messages", response_model=MessagePublic)
async def create_message(
    payload: MessageCreate,
    current_user: dict = Depends(get_current_user),
):
    swap = await db.swap_requests.find_one({"id": payload.swap_id})
    if not swap:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Swap not found")
    if current_user["id"] not in [swap["sender_id"], swap["receiver_id"]]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a participant in this swap")

    receiver_id = swap["receiver_id"] if current_user["id"] == swap["sender_id"] else swap["sender_id"]

    msg_in_db = MessageInDB(
        swap_id=payload.swap_id,
        sender_id=current_user["id"],
        receiver_id=receiver_id,
        content=payload.content,
    )
    await db.messages.insert_one(msg_in_db.model_dump())
    return MessagePublic(**msg_in_db.model_dump())


@api_router.get("/messages", response_model=List[MessagePublic])
async def list_messages(
    swap_id: str,
    current_user: dict = Depends(get_current_user),
):
    swap = await db.swap_requests.find_one({"id": swap_id})
    if not swap:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Swap not found")
    if current_user["id"] not in [swap["sender_id"], swap["receiver_id"]]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a participant in this swap")

    msgs = (
        await db.messages.find({"swap_id": swap_id}).sort("created_at", 1).to_list(500)
    )
    return [MessagePublic(**m) for m in msgs]


# Sessions
@api_router.post("/sessions", response_model=SessionPublic)
async def create_session(
    payload: SessionCreate,
    current_user: dict = Depends(get_current_user),
):
    swap = await db.swap_requests.find_one({"id": payload.swap_id})
    if not swap:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Swap not found")
    if current_user["id"] not in [swap["sender_id"], swap["receiver_id"]]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a participant in this swap")

    session_in_db = SessionInDB(
        swap_id=payload.swap_id,
        scheduled_at=payload.scheduled_at,
        meeting_link=payload.meeting_link,
    )
    await db.sessions.insert_one(session_in_db.model_dump())
    return SessionPublic(**session_in_db.model_dump())


@api_router.get("/sessions", response_model=List[SessionPublic])
async def list_sessions(
    swap_id: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    swap_query = {
        "$or": [
            {"sender_id": current_user["id"]},
            {"receiver_id": current_user["id"]},
        ]
    }
    user_swaps = await db.swap_requests.find(swap_query, {"id": 1}).to_list(500)
    allowed_swap_ids = {s["id"] for s in user_swaps}

    if swap_id and swap_id not in allowed_swap_ids:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a participant in this swap")

    query: dict = {}
    if swap_id:
        query["swap_id"] = swap_id
    else:
        query["swap_id"] = {"$in": list(allowed_swap_ids)}

    sessions = await db.sessions.find(query).to_list(200)
    return [SessionPublic(**s) for s in sessions]


class SessionStatusUpdate(BaseModel):
    status: SessionStatus


@api_router.patch("/sessions/{session_id}", response_model=SessionPublic)
async def update_session_status(
    session_id: str,
    payload: SessionStatusUpdate,
    current_user: dict = Depends(get_current_user),
):
    session = await db.sessions.find_one({"id": session_id})
    if not session:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Session not found")

    swap = await db.swap_requests.find_one({"id": session["swap_id"]})
    if not swap or current_user["id"] not in [swap["sender_id"], swap["receiver_id"]]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Not a participant in this swap")

    await db.sessions.update_one(
        {"id": session_id},
        {"$set": {"status": payload.status.value, "updated_at": datetime.now(timezone.utc)}},
    )
    updated = await db.sessions.find_one({"id": session_id})
    return SessionPublic(**updated)

@api_router.post("/status", response_model=StatusCheck)
async def create_status_check(input: StatusCheckCreate):
    status_dict = input.model_dump()
    status_obj = StatusCheck(**status_dict)

    # Convert to dict and serialize datetime to ISO string for MongoDB
    doc = status_obj.model_dump()
    doc['timestamp'] = doc['timestamp'].isoformat()

    _ = await db.status_checks.insert_one(doc)
    return status_obj


@api_router.get("/status", response_model=List[StatusCheck])
async def get_status_checks():
    # Exclude MongoDB's _id field from the query results
    status_checks = await db.status_checks.find({}, {"_id": 0}).to_list(1000)

    # Convert ISO string timestamps back to datetime objects
    for check in status_checks:
        if isinstance(check['timestamp'], str):
            check['timestamp'] = datetime.fromisoformat(check['timestamp'])

    return status_checks

# Include the router in the main app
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

