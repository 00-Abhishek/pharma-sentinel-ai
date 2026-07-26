from fastapi import APIRouter
from app.api.v1.health import router as health_router
from app.api.v1.complaints import router as complaints_router
from app.api.v1.upload import router as upload_router
from app.api.v1.chat import router as chat_router
from app.api.v1.analytics import router as analytics_router

api_router = APIRouter()

api_router.include_router(health_router, tags=["Health"])
api_router.include_router(complaints_router, prefix="/complaints", tags=["Complaints"])
api_router.include_router(upload_router, prefix="/upload", tags=["Upload Documents"])
api_router.include_router(chat_router, prefix="/chat", tags=["AI Copilot Chat"])
api_router.include_router(analytics_router, prefix="/analytics", tags=["Analytics"])
