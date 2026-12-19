from datetime import datetime, timezone
from fastapi import APIRouter, Depends, File, Form, UploadFile

from app.core.database import lessons
from app.core.security import get_current_user, require_role
from app.core.utils import save_upload, ser
from app.routers.courses import get_course_for_user

router = APIRouter(tags=["lessons"])


@router.post("/courses/{course_id}/lessons", status_code=201)
async def add_lesson(
    course_id: str,
    title: str = Form(...),
    content: str = Form(""),
    video_url: str = Form(""),
    file: UploadFile | None = File(None),
    user=Depends(require_role("teacher", "admin")),
):
    await get_course_for_user(course_id, user)
    file_url = await save_upload(file) if file and file.filename else None
    doc = {
        "course_id": course_id,
        "title": title,
        "content": content,
        "video_url": video_url,
        "file_url": file_url,
        "created_at": datetime.now(timezone.utc),
    }
    result = await lessons.insert_one(doc)
    doc["_id"] = result.inserted_id
    return ser(doc)


@router.get("/courses/{course_id}/lessons")
async def list_lessons(course_id: str, user=Depends(get_current_user)):
    await get_course_for_user(course_id, user)
    docs = await lessons.find({"course_id": course_id}).sort("created_at", -1).to_list(500)
    return [ser(d) for d in docs]