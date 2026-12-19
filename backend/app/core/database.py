from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings

client = AsyncIOMotorClient(settings.MONGO_URL, tz_aware=True)
db = client[settings.DB_NAME]

users = db["users"]
courses = db["courses"]
lessons = db["lessons"]
assignments = db["assignments"]
submissions = db["submissions"]
announcements = db["announcements"]
attendance = db["attendance"]