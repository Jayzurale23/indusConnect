from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.api import deps
from app.schemas.transaction import InvoiceCreate
from app.schemas.base import ResponseModel
from app.services.billing import create_invoice
from app.models.user import User

router = APIRouter()

@router.post("/", response_model=ResponseModel)
def create_new_invoice(
    invoice_in: InvoiceCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    try:
        invoice = create_invoice(db=db, business_id=current_user.business_id, user_id=current_user.id, invoice_in=invoice_in)
        return ResponseModel(
            success=True,
            data={"invoice_id": invoice.id, "invoice_number": invoice.invoice_number, "total": invoice.total},
            message="Invoice created successfully"
        )
    except ValueError as e:
        return ResponseModel(success=False, error={"code": "VALIDATION_ERROR", "message": str(e)})
    except Exception as e:
        return ResponseModel(success=False, error={"code": "SERVER_ERROR", "message": str(e)})
