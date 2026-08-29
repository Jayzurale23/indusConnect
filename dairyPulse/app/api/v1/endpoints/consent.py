from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.api import deps
from app.schemas.base import ResponseModel
from app.models.history import ShareConsent
from app.models.user import User
from pydantic import BaseModel
from datetime import datetime, timezone
import uuid

router = APIRouter()

class ConsentCreate(BaseModel):
    recipient_type: str # lender, partner, other
    recipient_name: str
    scope: str # full, basic
    purpose: str

@router.post("/", response_model=ResponseModel)
def create_consent(
    consent_in: ConsentCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    try:
        consent = ShareConsent(
            id=str(uuid.uuid4()),
            business_id=current_user.business_id,
            owner_user_id=current_user.id,
            recipient_type=consent_in.recipient_type,
            recipient_name=consent_in.recipient_name,
            scope=consent_in.scope,
            purpose=consent_in.purpose,
            status="approved", # Auto-approve for Task 1 demo
            created_at=datetime.now(timezone.utc)
        )
        db.add(consent)
        db.commit()
        db.refresh(consent)
        return ResponseModel(
            success=True,
            data={"consent_id": consent.id, "status": consent.status},
            message="Consent granted successfully"
        )
    except Exception as e:
        return ResponseModel(success=False, error={"code": "SERVER_ERROR", "message": str(e)})

@router.get("/verify/{recipient_name}")
def verify_sharing_consent(
    recipient_name: str,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    # Verify if active approved consent exists for this recipient name and business
    consent = db.query(ShareConsent).filter(
        ShareConsent.business_id == current_user.business_id,
        ShareConsent.recipient_name == recipient_name,
        ShareConsent.status == "approved"
    ).first()
    
    if not consent:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No active consent found for this sharing recipient")
        
    return {"success": True, "message": "Consent is active", "scope": consent.scope}
