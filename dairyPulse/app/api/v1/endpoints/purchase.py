from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.api import deps
from app.schemas.transaction import PurchaseCreate
from app.schemas.base import ResponseModel
from app.services.purchase import create_purchase
from app.models.user import User

router = APIRouter()

@router.post("/", response_model=ResponseModel)
def create_new_purchase(
    purchase_in: PurchaseCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    try:
        purchase = create_purchase(db=db, business_id=current_user.business_id, user_id=current_user.id, purchase_in=purchase_in)
        return ResponseModel(
            success=True,
            data={"purchase_id": purchase.id, "total_amount": purchase.total_amount},
            message="Purchase created successfully"
        )
    except ValueError as e:
        return ResponseModel(success=False, error={"code": "VALIDATION_ERROR", "message": str(e)})
    except Exception as e:
        return ResponseModel(success=False, error={"code": "SERVER_ERROR", "message": str(e)})
