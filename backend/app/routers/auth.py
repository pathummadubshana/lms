from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import OAuth2PasswordRequestForm

from app.core.database import users
from app.core.security import (
    hash_password, verify_password, create_access_token, get_current_user,
)
from app.schemas.user import UserCreate, UserOut, Token

router = APIRouter(prefix="/auth", tags=["auth"])


def to_out(doc) -> UserOut:
    return UserOut(
        id=str(doc["_id"]), name=doc["name"], email=doc["email"], role=doc["role"]
    )


@router.post("/register", response_model=UserOut, status_code=201)
async def register(data: UserCreate):
    if await users.find_one({"email": data.email.lower()}):
        raise HTTPException(400, "Email already registered")
    doc = {
        "name": data.name,
        "email": data.email.lower(),
        "password_hash": hash_password(data.password),
        "role": data.role,
    }
    result = await users.insert_one(doc)
    doc["_id"] = result.inserted_id
    return to_out(doc)


@router.post("/login", response_model=Token)
async def login(form: OAuth2PasswordRequestForm = Depends()):
    # OAuth2 form ekata 'username' field eka use karanawa; api email eka ekata dennawa
    user = await users.find_one({"email": form.username.lower()})
    if not user or not verify_password(form.password, user["password_hash"]):
        raise HTTPException(401, "Wrong email or password")
    token = create_access_token(str(user["_id"]), user["role"])
    return Token(access_token=token, user=to_out(user))


@router.get("/me", response_model=UserOut)
async def me(user=Depends(get_current_user)):
    return UserOut(**user)