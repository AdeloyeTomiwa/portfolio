from fastapi import APIRouter

from app.api.routes import admin, auth, contact, health, public, testimonials, uploads

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(public.router)
api_router.include_router(contact.router)
api_router.include_router(testimonials.router)
api_router.include_router(auth.router)
api_router.include_router(admin.router)
api_router.include_router(uploads.admin_router)
api_router.include_router(uploads.public_router)
