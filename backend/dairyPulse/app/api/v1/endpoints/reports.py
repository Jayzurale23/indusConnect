from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.api import deps
from app.models.transaction import Invoice, Purchase, ProductionRecord, Expense
from app.models.history import Document
from app.models.catalog import Product, RawMaterial
from app.models.business import Business
from app.models.user import User

router = APIRouter()

@router.get("/performance")
def get_performance_report(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    business = db.query(Business).filter(Business.id == current_user.business_id).first()
    invoices = db.query(Invoice).filter(Invoice.business_id == current_user.business_id).all()
    purchases = db.query(Purchase).filter(Purchase.business_id == current_user.business_id).all()
    production = db.query(ProductionRecord).filter(ProductionRecord.business_id == current_user.business_id).all()
    expenses = db.query(Expense).filter(Expense.business_id == current_user.business_id).all()
    
    # 1. Observed Data
    observed_sales = [{"invoice_number": inv.invoice_number, "date": inv.invoice_date, "total": inv.total} for inv in invoices]
    observed_procurement = [{"date": p.purchase_date, "total_amount": p.total_amount} for p in purchases]
    observed_production = [{"date": r.date, "product_id": r.product_id, "quantity": r.quantity_produced} for r in production]
    observed_expenses = [{"date": exp.date, "category": exp.category, "amount": exp.amount} for exp in expenses]
    
    # 2. Calculated Summary
    total_sales = sum(inv.total for inv in invoices)
    total_procurement = sum(p.total_amount for p in purchases)
    total_expenses = sum(e.amount for e in expenses)
    
    return {
        "success": True,
        "data": {
            "business_profile": {
                "name": business.business_name,
                "location": business.location,
                "industry": business.industry
            },
            "observed_data": {
                "sales": observed_sales,
                "procurement": observed_procurement,
                "production": observed_production,
                "expenses": observed_expenses
            },
            "calculated_summary": {
                "total_sales": total_sales,
                "total_procurement": total_procurement,
                "total_expenses": total_expenses,
                "net_cash_flow": total_sales - total_procurement - total_expenses
            },
            "forecasts": {
                "note": "Placeholder for Analytics model integration",
                "predicted_next_month_sales": None
            },
            "readiness_indicators": {
                "note": "Placeholder for Analytics credit scoring model",
                "readiness_score": None
            }
        }
    }

@router.get("/readiness")
def get_readiness_report(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    business = db.query(Business).filter(Business.id == current_user.business_id).first()
    docs = db.query(Document).filter(Document.business_id == current_user.business_id).all()
    
    # Check completeness
    required_docs = ["udyam_registration", "gst_registration", "bank_statement"]
    uploaded_types = [d.document_type for d in docs]
    missing = [req for req in required_docs if req not in uploaded_types]
    
    invoices = db.query(Invoice).filter(Invoice.business_id == current_user.business_id).all()
    total_sales = sum(inv.total for inv in invoices)
    paid = sum(inv.total for inv in invoices if inv.payment_status == "paid")
    receivables_outstanding = total_sales - paid
    
    return {
        "success": True,
        "data": {
            "business_profile": {
                "name": business.business_name,
                "udyam_number": business.udyam_number,
                "enterprise_size": business.enterprise_size
            },
            "observed_data": {
                "documents": [{"document_type": d.document_type, "file_name": d.file_name, "status": d.verification_status} for d in docs]
            },
            "calculated_summary": {
                "total_historical_sales": total_sales,
                "receivables_outstanding": receivables_outstanding,
                "document_completeness": f"{len(uploaded_types)}/{len(required_docs)}",
                "missing_documents": missing
            },
            "readiness_indicators": {
                "note": "Placeholder for Analytics model",
                "credit_readiness_indicator": "Pending document upload" if missing else "Ready for evaluation"
            }
        }
    }
