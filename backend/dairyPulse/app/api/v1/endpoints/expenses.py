from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from app.api import deps
from app.schemas.base import ResponseModel
from app.models.transaction import Expense
from app.models.user import User
from pydantic import BaseModel
from datetime import date, datetime
import uuid

router = APIRouter()

class ExpenseCreate(BaseModel):
    date: date
    category: str
    amount: float
    payment_method: str
    reference: str
    notes: str

@router.post("/", response_model=ResponseModel)
def create_expense(
    expense_in: ExpenseCreate,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    try:
        expense = Expense(
            id=str(uuid.uuid4()),
            business_id=current_user.business_id,
            date=expense_in.date,
            category=expense_in.category,
            amount=expense_in.amount,
            payment_method=expense_in.payment_method,
            reference=expense_in.reference,
            notes=expense_in.notes
        )
        db.add(expense)
        db.commit()
        db.refresh(expense)
        return ResponseModel(
            success=True,
            data={"expense_id": expense.id},
            message="Expense recorded successfully"
        )
    except Exception as e:
        return ResponseModel(success=False, error={"code": "SERVER_ERROR", "message": str(e)})

@router.get("/")
def list_expenses(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    expenses = db.query(Expense).filter(Expense.business_id == current_user.business_id).all()
    data = [
        {
            "id": exp.id,
            "date": exp.date,
            "category": exp.category,
            "amount": exp.amount,
            "payment_method": exp.payment_method,
            "reference": exp.reference,
            "notes": exp.notes
        }
        for exp in expenses
    ]
    return {"success": True, "data": data}
