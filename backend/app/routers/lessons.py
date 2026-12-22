from datetime import datetime, timezone
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile

from app.core.database import lessons
from app.core.security import get_current_user, require_role
from app.core.utils import delete_upload, oid, save_upload, ser
from app.routers.courses import get_course_for_user

router = APIRouter(tags=["lessons"])


async def get_lesson_for_teacher(lesson_id: str, user: dict) -> dict:
    lesson = await lessons.find_one({"_id": oid(lesson_id)})
    if not lesson:
        raise HTTPException(404, "Lesson not found")
    await get_course_for_user(lesson["course_id"], user)   # access check
    return lesson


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


@router.put("/lessons/{lesson_id}")
async def update_lesson(
    lesson_id: str,
    title: str = Form(...),
    content: str = Form(""),
    video_url: str = Form(""),
    remove_file: bool = Form(False),
    file: UploadFile | None = File(None),
    user=Depends(require_role("teacher", "admin")),
):
    lesson = await get_lesson_for_teacher(lesson_id, user)
    updates = {"title": title, "content": content, "video_url": video_url}

    if file and file.filename:                       # aluth file ekak dunna: palaya replace karanawa
        updates["file_url"] = await save_upload(file)
        delete_upload(lesson.get("file_url"))
    elif remove_file:                                # file eka witharak ain karanawa
        delete_upload(lesson.get("file_url"))
        updates["file_url"] = None

    await lessons.update_one({"_id": lesson["_id"]}, {"$set": updates})
    return ser(await lessons.find_one({"_id": lesson["_id"]}))


@router.delete("/lessons/{lesson_id}")
async def delete_lesson(lesson_id: str, user=Depends(require_role("teacher", "admin"))):
    lesson = await get_lesson_for_teacher(lesson_id, user)
    delete_upload(lesson.get("file_url"))
    await lessons.delete_one({"_id": lesson["_id"]})
    return {"message": "Lesson deleted"}