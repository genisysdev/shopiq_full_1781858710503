from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, EmailStr
from typing import Optional, Dict
from beanie import PydanticObjectId
from app.models.user import User, Address
from app.core.security import hash_password, verify_password, create_token
from app.core.deps import get_current_user

router = APIRouter(prefix="/api/auth", tags=["auth"])

# ── Schemas ──────────────────────────────────────────────────────────────────

class RegisterIn(BaseModel):
    name: str
    email: EmailStr
    password: str

class LoginIn(BaseModel):
    email: EmailStr
    password: str

class UpdateMeIn(BaseModel):
    name: Optional[str] = None
    phone: Optional[str] = None
    password: Optional[str] = None
    address: Optional[Dict[str, str]] = None

# ── Helper ──────────────────────────────────────────────────────────────────

def user_out(user: User, token: str = None) -> dict:
    d = user.safe_dict()
    if token:
        d["token"] = token
    return d

# ── Routes ──────────────────────────────────────────────────────────────────

@router.post("/register", status_code=201)
async def register(body: RegisterIn):
    if await User.find_one(User.email == body.email):
        raise HTTPException(status_code=409, detail="Email already registered")
    user = User(
        name=body.name,
        email=body.email,
        password=hash_password(body.password),
    )
    await user.insert()
    return user_out(user, create_token(str(user.id)))


@router.post("/login")
async def login(body: LoginIn):
    user = await User.find_one(User.email == body.email)
    if not user or not verify_password(body.password, user.password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not user.is_active:
        raise HTTPException(status_code=403, detail="Account deactivated")
    return user_out(user, create_token(str(user.id)))


@router.get("/me")
async def get_me(current_user: User = Depends(get_current_user)):
    return user_out(current_user)


@router.put("/me")
async def update_me(body: UpdateMeIn, current_user: User = Depends(get_current_user)):
    if body.name:
        current_user.name = body.name
    if body.phone:
        current_user.phone = body.phone
    if body.password:
        current_user.password = hash_password(body.password)
    if body.address:
        addr = {
            "street":  current_user.address.street,
            "city":    current_user.address.city,
            "state":   current_user.address.state,
            "pincode": current_user.address.pincode,
            "country": current_user.address.country,
        }
        addr.update(body.address)
        current_user.address = Address(**addr)
    await current_user.save()
    return user_out(current_user)


@router.put("/wishlist/{product_id}")
async def toggle_wishlist(product_id: str, current_user: User = Depends(get_current_user)):
    pid = PydanticObjectId(product_id)
    if pid in current_user.wishlist:
        current_user.wishlist.remove(pid)
    else:
        current_user.wishlist.append(pid)
    await current_user.save()
    return {"wishlist": [str(w) for w in current_user.wishlist]}
