from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.database import users
from app.routers import auth, courses, lessons, assignments

app = FastAPI(title="Class LMS API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],   # Vite dev server
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

app.include_router(auth.router)
app.include_router(courses.router)
app.include_router(lessons.router)
app.include_router(assignments.router)


@app.on_event("startup")
async def create_indexes():
    await users.create_index("email", unique=True)


@app.get("/")
async def root():
    return {"status": "LMS API running"}