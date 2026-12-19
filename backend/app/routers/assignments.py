from datetime import datetime, timezone
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from pydantic import BaseModel

from app.core.database import assignments, submissions, users
from app.core.security import get_current_user, require_role
from app.core.utils import oid, save_upload, ser
from app.routers.courses import get_course_for_user

router = APIRouter(tags=["assignments"])


class AssignmentIn(BaseModel):
    title: str
    description: str = ""
    due_date: datetime
    max_marks: int = 100


class GradeIn(BaseModel):
    marks: int
    feedback: str = ""


def as_utc(dt: datetime) -> datetime:
    return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)


async def get_assignment(assignment_id: str, user: dict) -> dict:
    a = await assignments.find_one({"_id": oid(assignment_id)})
    if not a:
        raise HTTPException(404, "Assignment not found")
    await get_course_for_user(a["course_id"], user)   # access check
    return a


@router.post("/courses/{course_id}/assignments", status_code=201)
async def create_assignment(
    course_id: str, data: AssignmentIn,
    user=Depends(require_role("teacher", "admin")),
):
    await get_course_for_user(course_id, user)
    doc = {**data.model_dump(), "course_id": course_id,
           "created_at": datetime.now(timezone.utc)}
    result = await assignments.insert_one(doc)
    doc["_id"] = result.inserted_id
    return ser(doc)


@router.get("/courses/{course_id}/assignments")
async def list_assignments(course_id: str, user=Depends(get_current_user)):
    await get_course_for_user(course_id, user)
    docs = await assignments.find({"course_id": course_id}).sort("due_date", 1).to_list(500)
    return [ser(d) for d in docs]


@router.get("/assignments/{assignment_id}")
async def get_one_assignment(assignment_id: str, user=Depends(get_current_user)):
    return ser(await get_assignment(assignment_id, user))


@router.post("/assignments/{assignment_id}/submit")
async def submit(
    assignment_id: str,
    file: UploadFile = File(...),
    user=Depends(require_role("student")),
):
    a = await get_assignment(assignment_id, user)
    existing = await submissions.find_one(
        {"assignment_id": assignment_id, "student_id": user["id"]}
    )
    if existing and existing.get("marks") is not None:
        raise HTTPException(400, "Already graded, cannot resubmit")

    now = datetime.now(timezone.utc)
    file_url = await save_upload(file)
    await submissions.update_one(
        {"assignment_id": assignment_id, "student_id": user["id"]},
        {
            "$set": {"file_url": file_url, "submitted_at": now,
                     "late": now > as_utc(a["due_date"])},
            "$setOnInsert": {"marks": None, "feedback": ""},
        },
        upsert=True,
    )
    return {"message": "Submitted", "file_url": file_url}


@router.get("/assignments/{assignment_id}/mine")
async def my_submission(assignment_id: str, user=Depends(require_role("student"))):
    await get_assignment(assignment_id, user)
    sub = await submissions.find_one(
        {"assignment_id": assignment_id, "student_id": user["id"]}
    )
    return ser(sub) if sub else None


@router.get("/assignments/{assignment_id}/submissions")
async def all_submissions(assignment_id: str, user=Depends(require_role("teacher", "admin"))):
    await get_assignment(assignment_id, user)
    subs = await submissions.find({"assignment_id": assignment_id}).to_list(1000)
    result = []
    for s in subs:
        student = await users.find_one({"_id": oid(s["student_id"])})
        item = ser(s)
        item["student_name"] = student["name"] if student else "Unknown"
        result.append(item)
    return result


@router.put("/submissions/{submission_id}/grade")
async def grade(submission_id: str, data: GradeIn,
                user=Depends(require_role("teacher", "admin"))):
    sub = await submissions.find_one({"_id": oid(submission_id)})
    if not sub:
        raise HTTPException(404, "Submission not found")
    a = await get_assignment(sub["assignment_id"], user)
    if not 0 <= data.marks <= a["max_marks"]:
        raise HTTPException(400, f"Marks must be between 0 and {a['max_marks']}")
    await submissions.update_one(
        {"_id": sub["_id"]},
        {"$set": {"marks": data.marks, "feedback": data.feedback}},
    )
    return {"message": "Graded"}