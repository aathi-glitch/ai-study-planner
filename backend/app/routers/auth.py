from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..deps import clean_update, get_current_user, get_db
from ..ratelimit import login_by_account, login_by_ip, register_by_ip
from ..security import create_access_token, hash_password, verify_password

router = APIRouter(prefix="/api/auth", tags=["auth"])

# Used so that a wrong email takes about as long as a wrong password (no account-guessing by timing)
_DUMMY_HASH = hash_password("not-a-real-password")


def _ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


@router.post("/register", response_model=schemas.UserOut, status_code=201)
def register(data: schemas.UserCreate, request: Request, db: Session = Depends(get_db)):
    ip = _ip(request)
    register_by_ip.check(ip)
    register_by_ip.record(ip)
    email = data.email.lower()
    if db.scalar(select(models.User).where(models.User.email == email)):
        raise HTTPException(status.HTTP_409_CONFLICT, "Email already registered")
    user = models.User(email=email, password_hash=hash_password(data.password), full_name=data.full_name,
                       education_level=data.education_level, language=data.language)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


@router.post("/login", response_model=schemas.Token)
def login(request: Request, form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    ip, email = _ip(request), form.username.lower()
    account_key = f"{ip}|{email}"
    login_by_ip.check(ip)
    login_by_account.check(account_key)

    user = db.scalar(select(models.User).where(models.User.email == email))
    ok = verify_password(form.password, user.password_hash if user else _DUMMY_HASH)
    if not user or not ok:
        login_by_ip.record(ip)
        login_by_account.record(account_key)
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password")
    login_by_account.clear(account_key)
    user.last_login_at = datetime.now(timezone.utc)
    db.commit()
    return schemas.Token(access_token=create_access_token(user.id))


@router.get("/me", response_model=schemas.UserOut)
def me(user: models.User = Depends(get_current_user)):
    return user


@router.patch("/me", response_model=schemas.UserOut)
def update_me(data: schemas.UserUpdate, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    for k, v in clean_update(data).items():
        setattr(user, k, v)
    db.commit()
    db.refresh(user)
    return user
