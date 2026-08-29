from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.api import deps
from app.models.transaction import Invoice, Purchase, ProductionRecord, Expense
from app.models.user import User
from datetime import datetime, date, timedelta, timezone

router = APIRouter()

@router.get("/daily")
def get_daily_summary(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    today = date.today()
    sales = db.query(func.sum(Invoice.total)).filter(Invoice.business_id == current_user.business_id, Invoice.invoice_date == today).scalar() or 0.0
    procurement = db.query(func.sum(Purchase.total_amount)).filter(Purchase.business_id == current_user.business_id, Purchase.purchase_date == today).scalar() or 0.0
    production = db.query(func.sum(ProductionRecord.quantity_produced)).filter(ProductionRecord.business_id == current_user.business_id, ProductionRecord.date == today).scalar() or 0.0
    expenses = db.query(func.sum(Expense.amount)).filter(Expense.business_id == current_user.business_id, Expense.date == today).scalar() or 0.0
    
    return {
        "success": True,
        "data": {
            "date": today,
            "sales_total": sales,
            "procurement_total": procurement,
            "production_total_quantity": production,
            "expenses_total": expenses
        }
    }

@router.get("/weekly")
def get_weekly_summary(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    today = date.today()
    start_of_week = today - timedelta(days=today.weekday())
    sales = db.query(func.sum(Invoice.total)).filter(Invoice.business_id == current_user.business_id, Invoice.invoice_date >= start_of_week).scalar() or 0.0
    procurement = db.query(func.sum(Purchase.total_amount)).filter(Purchase.business_id == current_user.business_id, Purchase.purchase_date >= start_of_week).scalar() or 0.0
    production = db.query(func.sum(ProductionRecord.quantity_produced)).filter(ProductionRecord.business_id == current_user.business_id, ProductionRecord.date >= start_of_week).scalar() or 0.0
    expenses = db.query(func.sum(Expense.amount)).filter(Expense.business_id == current_user.business_id, Expense.date >= start_of_week).scalar() or 0.0
    
    return {
        "success": True,
        "data": {
            "start_date": start_of_week,
            "end_date": today,
            "sales_total": sales,
            "procurement_total": procurement,
            "production_total_quantity": production,
            "expenses_total": expenses
        }
    }

@router.get("/monthly")
def get_monthly_summary(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    today = date.today()
    start_of_month = date(today.year, today.month, 1)
    sales = db.query(func.sum(Invoice.total)).filter(Invoice.business_id == current_user.business_id, Invoice.invoice_date >= start_of_month).scalar() or 0.0
    procurement = db.query(func.sum(Purchase.total_amount)).filter(Purchase.business_id == current_user.business_id, Purchase.purchase_date >= start_of_month).scalar() or 0.0
    production = db.query(func.sum(ProductionRecord.quantity_produced)).filter(ProductionRecord.business_id == current_user.business_id, ProductionRecord.date >= start_of_month).scalar() or 0.0
    expenses = db.query(func.sum(Expense.amount)).filter(Expense.business_id == current_user.business_id, Expense.date >= start_of_month).scalar() or 0.0
    
    # Calculate Receivables status
    all_invoices = db.query(Invoice).filter(Invoice.business_id == current_user.business_id, Invoice.invoice_date >= start_of_month).all()
    total_billed = sum(inv.total for inv in all_invoices)
    paid = sum(inv.total for inv in all_invoices if inv.payment_status == "paid")
    outstanding = total_billed - paid
    
    return {
        "success": True,
        "data": {
            "month": today.strftime("%B %Y"),
            "sales_total": sales,
            "procurement_total": procurement,
            "production_total_quantity": production,
            "expenses_total": expenses,
            "receivables": {
                "total_billed": total_billed,
                "total_paid": paid,
                "outstanding": outstanding
            }
        }
    }
