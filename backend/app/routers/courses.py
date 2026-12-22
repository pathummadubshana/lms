import random
import string
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from app.core.database import courses, users
from app.core.security import get_current_user, require_role
from app.core.utils import delete_course_cascade, oid, ser

router = APIRouter(prefix="/courses", tags=["courses"])


class CourseIn(BaseModel):
    title: str
    description: str = ""


class JoinIn(BaseModel):
    code: str


def make_code() -> str:
    return "".join(random.choices(string.ascii_uppercase + string.digits, k=6))


async def get_course_for_user(course_id: str, user: dict) -> dict:
    """Course eka return karanawa; user ta access nathnam 403."""
    course = await courses.find_one({"_id": oid(course_id)})
    if not course:
        raise HTTPException(404, "Course not found")
    uid = user["id"]
    allowed = (
        user["role"] == "admin"
        or course["teacher_id"] == uid
        or uid in course["student_ids"]
    )
    if not allowed:
        raise HTTPException(403, "No access to this course")
    return course


@router.post("", status_code=201)
async def create_course(data: CourseIn, user=Depends(require_role("teacher", "admin"))):
    doc = {
        "title": data.title,
        "description": data.description,
        "teacher_id": user["id"],
        "student_ids": [],
        "code": make_code(),
        "created_at": datetime.now(timezone.utc),
    }
    result = await courses.insert_one(doc)
    doc["_id"] = result.inserted_id
    return ser(doc)


@router.get("")
async def my_courses(user=Depends(get_current_user)):
    if user["role"] == "student":
        query = {"student_ids": user["id"]}
    elif user["role"] == "teacher":
        query = {"teacher_id": user["id"]}
    else:
        query = {}
    docs = await courses.find(query).sort("created_at", -1).to_list(200)
    return [ser(d) for d in docs]


@router.post("/join")
async def join_course(data: JoinIn, user=Depends(require_role("student"))):
    course = await courses.find_one({"code": data.code.strip().upper()})
    if not course:
        raise HTTPException(404, "Invalid course code")
    await courses.update_one(
        {"_id": course["_id"]}, {"$addToSet": {"student_ids": user["id"]}}
    )
    return {"message": "Joined", "course_id": str(course["_id"])}


@router.get("/{course_id}")
async def get_course(course_id: str, user=Depends(get_current_user)):
    return ser(await get_course_for_user(course_id, user))


@router.put("/{course_id}")
async def update_course(
    course_id: str, data: CourseIn, user=Depends(require_role("teacher", "admin"))
):
    await get_course_for_user(course_id, user)
    await courses.update_one(
        {"_id": oid(course_id)},
        {"$set": {"title": data.title, "description": data.description}},
    )
    return ser(await courses.find_one({"_id": oid(course_id)}))


@router.delete("/{course_id}")
async def delete_course(course_id: str, user=Depends(require_role("teacher", "admin"))):
    await get_course_for_user(course_id, user)
    await delete_course_cascade(course_id)      # lessons, assignments, submissions, files
    await courses.delete_one({"_id": oid(course_id)})
    return {"message": "Course deleted"}


@router.get("/{course_id}/students")
async def course_students(course_id: str, user=Depends(require_role("teacher", "admin"))):
    course = await get_course_for_user(course_id, user)
    ids = [oid(i) for i in course["student_ids"]]
    docs = await users.find({"_id": {"$in": ids}}, {"password_hash": 0}).to_list(500)
    return [ser(d) for d in docs]
