from __future__ import annotations

import os
import time
from datetime import datetime, timedelta, timezone
from typing import Annotated, Optional

from fastapi import Depends, FastAPI, HTTPException, Request, Response, status
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from jose import JWTError, jwt
from passlib.context import CryptContext
from pydantic import BaseModel, Field
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, create_engine, select
from sqlalchemy.orm import DeclarativeBase, Mapped, Session, mapped_column, relationship


BASE_DIR = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
DB_PATH = os.path.join(BASE_DIR, "serverguard.sqlite3")

JWT_SECRET = os.environ.get("SG_JWT_SECRET", "dev-only-change-me")
JWT_ALG = "HS256"
JWT_EXPIRES_MIN = 60 * 24  # 24 hours

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(255))
    company: Mapped[str] = mapped_column(String(255))
    role: Mapped[str] = mapped_column(String(80))
    password_hash: Mapped[str] = mapped_column(Text)
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False)
    color: Mapped[str] = mapped_column(String(20), default="#00d68f")
    color_bg: Mapped[str] = mapped_column(String(64), default="rgba(0,214,143,0.15)")
    initials: Mapped[str] = mapped_column(String(8), default="U")
    profile: Mapped[str] = mapped_column(String(32), default="adaeze")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    connections: Mapped[list["Connection"]] = relationship(back_populates="created_by_user")


class Connection(Base):
    __tablename__ = "connections"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    type: Mapped[str] = mapped_column(String(20))  # server | api | cloud
    name: Mapped[str] = mapped_column(String(255))
    host: Mapped[str] = mapped_column(String(512), default="")
    provider: Mapped[str] = mapped_column(String(30), default="")  # AWS | Azure
    location: Mapped[str] = mapped_column(String(120), default="")
    status: Mapped[str] = mapped_column(String(20), default="unknown")  # unknown | online | degraded | offline
    last_checked_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    created_by: Mapped[int] = mapped_column(ForeignKey("users.id"))
    created_by_user: Mapped[User] = relationship(back_populates="connections")

    checks: Mapped[list["ConnectionCheck"]] = relationship(back_populates="connection")


class ConnectionCheck(Base):
    __tablename__ = "connection_checks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    connection_id: Mapped[int] = mapped_column(ForeignKey("connections.id"), index=True)
    status: Mapped[str] = mapped_column(String(20))
    latency_ms: Mapped[int] = mapped_column(Integer, default=0)
    checked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc))

    connection: Mapped[Connection] = relationship(back_populates="checks")


engine = create_engine(f"sqlite:///{DB_PATH}", echo=False, future=True)


def create_db() -> None:
    Base.metadata.create_all(engine)


def db_session():
    with Session(engine) as s:
        yield s


Db = Annotated[Session, Depends(db_session)]


def hash_password(pw: str) -> str:
    return pwd_context.hash(pw)


def verify_password(pw: str, pw_hash: str) -> bool:
    return pwd_context.verify(pw, pw_hash)


def make_token(user: User) -> str:
    now = datetime.now(timezone.utc)
    exp = now + timedelta(minutes=JWT_EXPIRES_MIN)
    payload = {"sub": str(user.id), "exp": int(exp.timestamp())}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALG)


def get_user_from_token(db: Session, token: str) -> User:
    try:
        data = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALG])
        user_id = int(data.get("sub", "0"))
    except (JWTError, ValueError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found")
    return user


def auth_user(request: Request, db: Db) -> User:
    auth = request.headers.get("authorization", "")
    if not auth.lower().startswith("bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing bearer token")
    token = auth.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Missing bearer token")
    return get_user_from_token(db, token)


CurrentUser = Annotated[User, Depends(auth_user)]


def require_admin(user: CurrentUser) -> User:
    if not user.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Admin access required")
    return user


AdminUser = Annotated[User, Depends(require_admin)]


class SignupIn(BaseModel):
    email: str
    name: str
    company: str
    role: str = "User"
    password: str = Field(min_length=6)


class LoginIn(BaseModel):
    email: str
    password: str


class UserOut(BaseModel):
    email: str
    name: str
    role: str
    company: str
    color: str
    colorBg: str
    initials: str
    profile: str
    isAdmin: bool


class AuthOut(BaseModel):
    token: str
    user: UserOut


class ConnectionIn(BaseModel):
    type: str  # server | api | cloud
    name: str
    host: str = ""
    provider: str = ""
    location: str = ""


class ConnectionOut(BaseModel):
    id: int
    type: str
    name: str
    host: str
    provider: str
    location: str
    status: str
    lastCheckedAt: Optional[str]


def user_to_out(u: User) -> UserOut:
    return UserOut(
        email=u.email,
        name=u.name,
        role=u.role,
        company=u.company,
        color=u.color,
        colorBg=u.color_bg,
        initials=u.initials,
        profile=u.profile,
        isAdmin=u.is_admin,
    )


def conn_to_out(c: Connection) -> ConnectionOut:
    return ConnectionOut(
        id=c.id,
        type=c.type,
        name=c.name,
        host=c.host,
        provider=c.provider,
        location=c.location,
        status=c.status,
        lastCheckedAt=c.last_checked_at.isoformat() if c.last_checked_at else None,
    )


def seed_demo_users(db: Session) -> None:
    demos = [
        dict(
            email="adaeze.obi@techsme.ng",
            name="Adaeze Obi",
            role="IT Admin",
            company="TechSME Lagos",
            is_admin=True,
            color="#00d68f",
            color_bg="rgba(0,214,143,0.15)",
            initials="AO",
            profile="adaeze",
        ),
        dict(
            email="emeka.chukwu@fintech.ng",
            name="Emeka Chukwu",
            role="Sys Engineer",
            company="FinTech Abuja",
            is_admin=False,
            color="#4d9eff",
            color_bg="rgba(77,158,255,0.15)",
            initials="EC",
            profile="emeka",
        ),
        dict(
            email="fatima.bello@retailco.ng",
            name="Fatima Bello",
            role="IT Manager",
            company="RetailCo Kano",
            is_admin=False,
            color="#f5c842",
            color_bg="rgba(245,200,66,0.15)",
            initials="FB",
            profile="fatima",
        ),
        dict(
            email="tunde.lagos@medplus.ng",
            name="Tunde Lagos",
            role="DevOps Lead",
            company="MedPlus Port Harcourt",
            is_admin=False,
            color="#ff8c42",
            color_bg="rgba(255,140,66,0.15)",
            initials="TL",
            profile="tunde",
        ),
        dict(
            email="ngozi.eze@edutech.ng",
            name="Ngozi Eze",
            role="CTO",
            company="EduTech Enugu",
            is_admin=True,
            color="#ff4d6a",
            color_bg="rgba(255,77,106,0.15)",
            initials="NE",
            profile="ngozi",
        ),
    ]

    for d in demos:
        existing = db.scalar(select(User).where(User.email == d["email"]))
        if existing:
            continue
        u = User(
            email=d["email"],
            name=d["name"],
            company=d["company"],
            role=d["role"],
            password_hash=hash_password("demo123"),
            is_admin=d["is_admin"],
            color=d["color"],
            color_bg=d["color_bg"],
            initials=d["initials"],
            profile=d["profile"],
        )
        db.add(u)
    db.commit()


app = FastAPI(title="ServerGuard API", version="0.1.0")


@app.on_event("startup")
def _startup():
    create_db()
    with Session(engine) as db:
        seed_demo_users(db)


@app.get("/health")
def health():
    return {"ok": True, "db": os.path.basename(DB_PATH)}


@app.post("/auth/signup", response_model=AuthOut)
def signup(body: SignupIn, db: Db):
    email = body.email.strip().lower()
    if not email or "@" not in email:
        raise HTTPException(status_code=400, detail="Invalid email")
    if db.scalar(select(User).where(User.email == email)):
        raise HTTPException(status_code=409, detail="Email already registered")

    initials = "".join([p[:1] for p in body.name.split()[:2]]).upper() or "U"
    u = User(
        email=email,
        name=body.name.strip(),
        company=body.company.strip(),
        role=body.role.strip() or "User",
        password_hash=hash_password(body.password),
        is_admin=False,
        initials=initials,
        profile="adaeze",
    )
    db.add(u)
    db.commit()
    db.refresh(u)
    token = make_token(u)
    return AuthOut(token=token, user=user_to_out(u))


@app.post("/auth/login", response_model=AuthOut)
def login(body: LoginIn, db: Db):
    email = body.email.strip().lower()
    user = db.scalar(select(User).where(User.email == email))
    if not user or not verify_password(body.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = make_token(user)
    return AuthOut(token=token, user=user_to_out(user))


@app.get("/me", response_model=UserOut)
def me(user: CurrentUser):
    return user_to_out(user)


@app.get("/connections", response_model=list[ConnectionOut])
def list_connections(db: Db, admin: AdminUser):
    rows = db.scalars(select(Connection).order_by(Connection.created_at.desc())).all()
    return [conn_to_out(c) for c in rows]


@app.post("/connections", response_model=ConnectionOut, status_code=201)
def create_connection(body: ConnectionIn, db: Db, admin: AdminUser):
    t = body.type.strip().lower()
    if t not in ("server", "api", "cloud"):
        raise HTTPException(status_code=400, detail="Invalid connection type")
    if not body.name.strip():
        raise HTTPException(status_code=400, detail="Name required")
    if t != "cloud" and not body.host.strip():
        raise HTTPException(status_code=400, detail="Host/URL required")
    if t == "cloud" and (not body.provider.strip() or not body.location.strip()):
        raise HTTPException(status_code=400, detail="Provider and location required for cloud")

    c = Connection(
        type=t,
        name=body.name.strip(),
        host=body.host.strip(),
        provider=body.provider.strip() if t == "cloud" else "",
        location=body.location.strip() if t == "cloud" else (body.location.strip() or ""),
        status="unknown",
        created_by=admin.id,
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return conn_to_out(c)


@app.delete("/connections/{conn_id}", status_code=204)
def delete_connection(conn_id: int, db: Db, admin: AdminUser):
    c = db.get(Connection, conn_id)
    if not c:
        raise HTTPException(status_code=404, detail="Not found")
    db.delete(c)
    db.commit()
    return Response(status_code=204)


@app.post("/connections/{conn_id}/test", response_model=ConnectionOut)
def test_connection(conn_id: int, db: Db, admin: AdminUser):
    c = db.get(Connection, conn_id)
    if not c:
        raise HTTPException(status_code=404, detail="Not found")

    # Minimal “real-ish” check: we just simulate latency/status here.
    # Swap with actual ping/HTTP checks later.
    start = time.perf_counter()
    time.sleep(0.15 + (os.urandom(1)[0] / 255.0) * 0.35)
    latency = int((time.perf_counter() - start) * 1000)

    r = os.urandom(1)[0] / 255.0
    status_val = "online" if r > 0.12 else ("degraded" if r > 0.06 else "offline")

    c.status = status_val
    c.last_checked_at = datetime.now(timezone.utc)
    db.add(ConnectionCheck(connection_id=c.id, status=status_val, latency_ms=latency))
    db.commit()
    db.refresh(c)
    return conn_to_out(c)


# Serve the existing frontend as static files
app.mount("/", StaticFiles(directory=BASE_DIR, html=True), name="static")


@app.get("/")
def root():
    return FileResponse(os.path.join(BASE_DIR, "index.html"))

