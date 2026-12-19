import os
import uuid
from bson import ObjectId
from fastapi import HTTPException, UploadFile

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