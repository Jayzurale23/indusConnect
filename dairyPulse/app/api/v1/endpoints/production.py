from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.api import deps
from app.schemas.transaction import ProductionCreate
from app.schemas.base import ResponseModel
from app.services.production import record_production
from app.models.user import User

router = APIRouter()

@router.post("/", response_model=ResponseModel)
def create_new_production(
    production_in: ProductionCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    try:
        record = record_production(db=db, business_id=current_user.business_id, user_id=current_user.id, production_in=production_in)
        return ResponseModel(
            success=True,
            data={"record_id": record.id, "quantity_produced": record.quantity_produced},
            message="Production recorded successfully"
        )
    except ValueError as e:
        return ResponseModel(success=False, error={"code": "VALIDATION_ERROR", "message": str(e)})
    except Exception as e:
        return ResponseModel(success=False, error={"code": "SERVER_ERROR", "message": str(e)})
