import os
import uuid
from bson import ObjectId
from fastapi import HTTPException, UploadFile

from app.core.database import assignments, lessons, submissions

ALLOWED_EXT = {".pdf", ".doc", ".docx", ".ppt", ".pptx", ".png", ".jpg", ".jpeg", ".zip", ".txt"}
MAX_MB = 20


def oid(value: str) -> ObjectId:
    if not ObjectId.is_valid(value):
        raise HTTPException(400, "Invalid id")
    return ObjectId(value)


def ser(doc: dict) -> dict:
    """Mongo document eka JSON-friendly dict ekak karanawa."""
    out = {}
    for key, value in doc.items():
        if key == "_id":
            out["id"] = str(value)
        elif isinstance(value, ObjectId):
            out[key] = str(value)
        else:
            out[key] = value
    return out


async def save_upload(file: UploadFile) -> str:
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in ALLOWED_EXT:
        raise HTTPException(400, "File type not allowed")
    data = await file.read()
    if len(data) > MAX_MB * 1024 * 1024:
        raise HTTPException(400, f"File too large (max {MAX_MB} MB)")
    name = f"{uuid.uuid4().hex}{ext}"
    with open(os.path.join("uploads", name), "wb") as f:
        f.write(data)
    return f"/uploads/{name}"


def delete_upload(file_url: str | None) -> None:
    """uploads/ folder eke file eka delete karanawa (thiyenawanam)."""
    if not file_url:
        return
    path = os.path.join("uploads", os.path.basename(file_url))  # basename: path tricks walakwanawa
    if os.path.isfile(path):
        os.remove(path)


async def delete_assignment_cascade(assignment_id: str) -> None:
    """Assignment eka + eke submissions + submitted files delete karanawa."""
    subs = await submissions.find({"assignment_id": assignment_id}).to_list(None)
    for sub in subs:
        delete_upload(sub.get("file_url"))
    await submissions.delete_many({"assignment_id": assignment_id})
    await assignments.delete_one({"_id": oid(assignment_id)})


async def delete_course_cascade(course_id: str) -> None:
    """Course ekata adala assignments, submissions, lessons okkoma delete karanawa."""
    asgs = await assignments.find({"course_id": course_id}, {"_id": 1}).to_list(None)
    for a in asgs:
        await delete_assignment_cascade(str(a["_id"]))
    course_lessons = await lessons.find({"course_id": course_id}).to_list(None)
    for lesson in course_lessons:
        delete_upload(lesson.get("file_url"))
    await lessons.delete_many({"course_id": course_id})