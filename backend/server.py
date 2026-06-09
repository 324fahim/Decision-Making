from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response
from fastapi.security import HTTPBearer
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
import jwt
import bcrypt
import httpx
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_SECRET = os.environ.get('JWT_SECRET_KEY', 'clarity-engine-secret')
JWT_ALGORITHM = "HS256"
JWT_EXPIRATION_HOURS = 168  # 7 days

# LLM Config
EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY')

# Create the main app
app = FastAPI()

# Create router with /api prefix
api_router = APIRouter(prefix="/api")

# Security
security = HTTPBearer(auto_error=False)

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# ================== HEALTH CHECK ==================

@api_router.get("/")
async def health_check():
    return {"status": "ok", "service": "Clarity Engine API"}

# ================== MODELS ==================

class UserCreate(BaseModel):
    email: str
    password: str
    name: str

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    values: Optional[Dict[str, int]] = None
    created_at: Optional[str] = None

class ValuesUpdate(BaseModel):
    values: Dict[str, int]  # e.g., {"Freedom": 8, "Stability": 6, ...}

class DecisionOption(BaseModel):
    name: str
    pros: List[str] = []
    cons: List[str] = []

class DecisionCreate(BaseModel):
    title: str
    decision_type: str  # Career, Business, Relationship, Money
    options: List[DecisionOption]
    fears: List[str] = []
    non_negotiables: List[str] = []
    context: Optional[str] = None

class DecisionResponse(BaseModel):
    model_config = ConfigDict(extra="ignore")
    decision_id: str
    user_id: str
    title: str
    decision_type: str
    options: List[Dict]
    fears: List[str]
    non_negotiables: List[str]
    context: Optional[str]
    analysis: Optional[Dict] = None
    created_at: str
    status: str  # draft, analyzing, completed

# ================== AUTH HELPERS ==================

def hash_password(password: str) -> str:
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt()).decode('utf-8')

def verify_password(password: str, hashed: str) -> bool:
    return bcrypt.checkpw(password.encode('utf-8'), hashed.encode('utf-8'))

def create_jwt_token(user_id: str) -> str:
    expiration = datetime.now(timezone.utc) + timedelta(hours=JWT_EXPIRATION_HOURS)
    payload = {
        "user_id": user_id,
        "exp": expiration,
        "iat": datetime.now(timezone.utc)
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

async def get_current_user(request: Request) -> dict:
    # Try cookie first
    session_token = request.cookies.get("session_token")
    
    # Then try Authorization header
    if not session_token:
        auth_header = request.headers.get("Authorization")
        if auth_header and auth_header.startswith("Bearer "):
            session_token = auth_header.split(" ")[1]
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Check if it's a Google OAuth session
    session = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if session:
        expires_at = session.get("expires_at")
        if isinstance(expires_at, str):
            expires_at = datetime.fromisoformat(expires_at)
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at < datetime.now(timezone.utc):
            raise HTTPException(status_code=401, detail="Session expired")
        
        user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    
    # Try JWT token
    try:
        payload = jwt.decode(session_token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        user_id = payload.get("user_id")
        user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ================== AUTH ROUTES ==================

@api_router.post("/auth/register")
async def register(user_data: UserCreate, response: Response):
    # Check if user exists
    existing = await db.users.find_one({"email": user_data.email}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user_doc = {
        "user_id": user_id,
        "email": user_data.email,
        "name": user_data.name,
        "password_hash": hash_password(user_data.password),
        "picture": None,
        "values": None,
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.users.insert_one(user_doc)
    
    token = create_jwt_token(user_id)
    response.set_cookie(
        key="session_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7*24*60*60
    )
    
    return {
        "token": token,
        "user": {
            "user_id": user_id,
            "email": user_data.email,
            "name": user_data.name,
            "values": None
        }
    }

@api_router.post("/auth/login")
async def login(credentials: UserLogin, response: Response):
    user = await db.users.find_one({"email": credentials.email}, {"_id": 0})
    if not user or not user.get("password_hash"):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    if not verify_password(credentials.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    token = create_jwt_token(user["user_id"])
    response.set_cookie(
        key="session_token",
        value=token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7*24*60*60
    )
    
    return {
        "token": token,
        "user": {
            "user_id": user["user_id"],
            "email": user["email"],
            "name": user["name"],
            "values": user.get("values")
        }
    }

@api_router.post("/auth/session")
async def process_google_session(request: Request, response: Response):
    """Process Google OAuth session_id and create local session"""
    body = await request.json()
    session_id = body.get("session_id")
    
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")
    
    # Exchange session_id for user data from Emergent Auth
    async with httpx.AsyncClient() as client:
        resp = await client.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id}
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session")
        
        oauth_data = resp.json()
    
    email = oauth_data.get("email")
    name = oauth_data.get("name")
    picture = oauth_data.get("picture")
    session_token = oauth_data.get("session_token")
    
    # Find or create user
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if user:
        user_id = user["user_id"]
        # Update user info
        await db.users.update_one(
            {"email": email},
            {"$set": {"name": name, "picture": picture}}
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        user_doc = {
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "values": None,
            "created_at": datetime.now(timezone.utc).isoformat()
        }
        await db.users.insert_one(user_doc)
    
    # Store session
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat()
    })
    
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7*24*60*60
    )
    
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return {
        "user_id": user_id,
        "email": email,
        "name": name,
        "picture": picture,
        "values": user.get("values")
    }

@api_router.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return {
        "user_id": user["user_id"],
        "email": user["email"],
        "name": user["name"],
        "picture": user.get("picture"),
        "values": user.get("values")
    }

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_many({"session_token": session_token})
    
    response.delete_cookie(key="session_token", path="/")
    return {"message": "Logged out"}

# ================== VALUES ROUTES ==================

@api_router.put("/users/values")
async def update_values(values_data: ValuesUpdate, user: dict = Depends(get_current_user)):
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$set": {"values": values_data.values}}
    )
    return {"message": "Values updated", "values": values_data.values}

@api_router.get("/users/values")
async def get_values(user: dict = Depends(get_current_user)):
    return {"values": user.get("values")}

# ================== DECISION ROUTES ==================

@api_router.post("/decisions", response_model=DecisionResponse)
async def create_decision(decision: DecisionCreate, user: dict = Depends(get_current_user)):
    decision_id = f"dec_{uuid.uuid4().hex[:12]}"
    decision_doc = {
        "decision_id": decision_id,
        "user_id": user["user_id"],
        "title": decision.title,
        "decision_type": decision.decision_type,
        "options": [opt.model_dump() for opt in decision.options],
        "fears": decision.fears,
        "non_negotiables": decision.non_negotiables,
        "context": decision.context,
        "analysis": None,
        "status": "draft",
        "created_at": datetime.now(timezone.utc).isoformat()
    }
    await db.decisions.insert_one(decision_doc)
    
    return DecisionResponse(**{k: v for k, v in decision_doc.items() if k != "_id"})

@api_router.get("/decisions", response_model=List[DecisionResponse])
async def get_decisions(user: dict = Depends(get_current_user)):
    decisions = await db.decisions.find(
        {"user_id": user["user_id"]},
        {"_id": 0}
    ).sort("created_at", -1).to_list(100)
    return decisions

@api_router.get("/decisions/{decision_id}", response_model=DecisionResponse)
async def get_decision(decision_id: str, user: dict = Depends(get_current_user)):
    decision = await db.decisions.find_one(
        {"decision_id": decision_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    if not decision:
        raise HTTPException(status_code=404, detail="Decision not found")
    return decision

@api_router.delete("/decisions/{decision_id}")
async def delete_decision(decision_id: str, user: dict = Depends(get_current_user)):
    result = await db.decisions.delete_one(
        {"decision_id": decision_id, "user_id": user["user_id"]}
    )
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Decision not found")
    return {"message": "Decision deleted"}

# ================== AI ANALYSIS ROUTES ==================

@api_router.post("/decisions/{decision_id}/analyze")
async def analyze_decision(decision_id: str, user: dict = Depends(get_current_user)):
    """Analyze a decision using GPT-5.2"""
    decision = await db.decisions.find_one(
        {"decision_id": decision_id, "user_id": user["user_id"]},
        {"_id": 0}
    )
    if not decision:
        raise HTTPException(status_code=404, detail="Decision not found")
    
    # Update status
    await db.decisions.update_one(
        {"decision_id": decision_id},
        {"$set": {"status": "analyzing"}}
    )
    
    # Get user values
    user_values = user.get("values", {})
    
    # Build prompt for AI analysis
    options_text = ""
    for i, opt in enumerate(decision["options"]):
        pros = ", ".join(opt.get("pros", [])) or "None listed"
        cons = ", ".join(opt.get("cons", [])) or "None listed"
        options_text += f"\nOption {i+1}: {opt['name']}\n  Pros: {pros}\n  Cons: {cons}"
    
    fears_text = ", ".join(decision.get("fears", [])) or "None"
    non_neg_text = ", ".join(decision.get("non_negotiables", [])) or "None"
    values_text = ", ".join([f"{k}: {v}/10" for k, v in user_values.items()]) if user_values else "Not specified"
    
    prompt = f"""You are the Clarity Engine, an AI that helps people make better decisions through structured thinking.

DECISION: {decision["title"]}
TYPE: {decision["decision_type"]}
CONTEXT: {decision.get("context", "Not provided")}

OPTIONS:{options_text}

USER'S FEARS: {fears_text}
NON-NEGOTIABLES: {non_neg_text}
USER VALUES: {values_text}

Analyze this decision and provide a JSON response with EXACTLY this structure:
{{
    "bias_detection": {{
        "biases_found": ["list of cognitive biases detected"],
        "emotional_patterns": ["emotional biases observed"],
        "recommendations": ["how to address these biases"]
    }},
    "scenario_simulation": {{
        "options": [
            {{
                "name": "Option name",
                "best_case": {{"description": "...", "probability": 20}},
                "worst_case": {{"description": "...", "probability": 15}},
                "most_likely": {{"description": "...", "probability": 65}}
            }}
        ]
    }},
    "values_alignment": {{
        "scores": [
            {{"option": "Option name", "alignment_score": 85, "aligned_values": ["Freedom", "Growth"], "conflicting_values": ["Stability"]}}
        ]
    }},
    "confidence_meter": {{
        "overall_confidence": 72,
        "risk_level": 35,
        "regret_likelihood": 25,
        "clarity_score": 80
    }},
    "key_insights": ["insight 1", "insight 2", "insight 3"],
    "recommendation": "A clear, thoughtful summary of the best path forward based on the analysis"
}}

Be thoughtful, nuanced, and specific. Focus on helping the user think clearly, not telling them what to do. All probability and score values should be integers 0-100."""

    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"clarity_{decision_id}",
            system_message="You are the Clarity Engine, an AI decision-making assistant that helps users think through important decisions with structured analysis. Always respond with valid JSON."
        ).with_model("openai", "gpt-5.2")
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Parse JSON from response
        import json
        # Try to extract JSON from the response
        response_text = response.strip()
        if response_text.startswith("```json"):
            response_text = response_text[7:]
        if response_text.startswith("```"):
            response_text = response_text[3:]
        if response_text.endswith("```"):
            response_text = response_text[:-3]
        
        analysis = json.loads(response_text.strip())
        
        # Update decision with analysis
        await db.decisions.update_one(
            {"decision_id": decision_id},
            {"$set": {"analysis": analysis, "status": "completed"}}
        )
        
        return {"decision_id": decision_id, "analysis": analysis, "status": "completed"}
        
    except json.JSONDecodeError as e:
        logger.error(f"JSON parse error: {e}, response: {response}")
        await db.decisions.update_one(
            {"decision_id": decision_id},
            {"$set": {"status": "error"}}
        )
        raise HTTPException(status_code=500, detail="Failed to parse AI response")
    except Exception as e:
        logger.error(f"Analysis error: {e}")
        await db.decisions.update_one(
            {"decision_id": decision_id},
            {"$set": {"status": "error"}}
        )
        raise HTTPException(status_code=500, detail=str(e))

# ================== STATS ROUTES ==================

@api_router.get("/stats")
async def get_stats(user: dict = Depends(get_current_user)):
    """Get user statistics"""
    total_decisions = await db.decisions.count_documents({"user_id": user["user_id"]})
    completed_decisions = await db.decisions.count_documents(
        {"user_id": user["user_id"], "status": "completed"}
    )
    
    # Get decision types distribution
    pipeline = [
        {"$match": {"user_id": user["user_id"]}},
        {"$group": {"_id": "$decision_type", "count": {"$sum": 1}}}
    ]
    type_dist = await db.decisions.aggregate(pipeline).to_list(10)
    
    return {
        "total_decisions": total_decisions,
        "completed_decisions": completed_decisions,
        "decision_types": {item["_id"]: item["count"] for item in type_dist if item["_id"]}
    }

# Include router
app.include_router(api_router)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
