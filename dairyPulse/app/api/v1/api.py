from fastapi import APIRouter
from app.api.v1.endpoints import auth, billing, purchase, production, analytics, imports, consent, inventory, expenses, summaries, reports

api_router = APIRouter()
api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(billing.router, prefix="/invoices", tags=["billing"])
api_router.include_router(purchase.router, prefix="/purchases", tags=["purchases"])
api_router.include_router(production.router, prefix="/production", tags=["production"])
api_router.include_router(analytics.router, prefix="/analytics", tags=["analytics"])
api_router.include_router(imports.router, prefix="/imports", tags=["imports"])
api_router.include_router(consent.router, prefix="/consent", tags=["consent"])
api_router.include_router(inventory.router, prefix="/inventory", tags=["inventory"])
api_router.include_router(expenses.router, prefix="/expenses", tags=["expenses"])
api_router.include_router(summaries.router, prefix="/summaries", tags=["summaries"])
api_router.include_router(reports.router, prefix="/reports", tags=["reports"])
