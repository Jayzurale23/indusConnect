from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.api import deps
from app.models.transaction import Invoice, Purchase, ProductionRecord
from app.models.inventory import InventoryTransaction
from app.models.history import BusinessEvent
from app.models.partner import Customer, Supplier
from app.models.catalog import Product, RawMaterial
from app.models.user import User
from datetime import date, datetime
from typing import Optional

router = APIRouter()

@router.get("/sales-history")
def get_sales_history(
    from_date: Optional[date] = Query(None),
    to_date: Optional[date] = Query(None),
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    query = db.query(Invoice).filter(Invoice.business_id == current_user.business_id)
    if from_date:
        query = query.filter(Invoice.invoice_date >= from_date)
    if to_date:
        query = query.filter(Invoice.invoice_date <= to_date)
    invoices = query.all()
    data = [
        {
            "id": inv.id,
            "invoice_number": inv.invoice_number,
            "date": inv.invoice_date,
            "total": inv.total,
            "payment_status": inv.payment_status,
            "payment_method": inv.payment_method
        }
        for inv in invoices
    ]
    return {"success": True, "data": data}

@router.get("/procurement-history")
def get_procurement_history(
    from_date: Optional[date] = Query(None),
    to_date: Optional[date] = Query(None),
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    query = db.query(Purchase).filter(Purchase.business_id == current_user.business_id)
    if from_date:
        query = query.filter(Purchase.purchase_date >= from_date)
    if to_date:
        query = query.filter(Purchase.purchase_date <= to_date)
    purchases = query.all()
    data = [
        {
            "id": p.id,
            "date": p.purchase_date,
            "total_amount": p.total_amount,
            "payment_status": p.payment_status,
            "lead_time_days": p.lead_time_days
        }
        for p in purchases
    ]
    return {"success": True, "data": data}

@router.get("/production-history")
def get_production_history(
    from_date: Optional[date] = Query(None),
    to_date: Optional[date] = Query(None),
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    query = db.query(ProductionRecord).filter(ProductionRecord.business_id == current_user.business_id)
    if from_date:
        query = query.filter(ProductionRecord.date >= from_date)
    if to_date:
        query = query.filter(ProductionRecord.date <= to_date)
    records = query.all()
    data = [
        {
            "id": r.id,
            "date": r.date,
            "product_id": r.product_id,
            "quantity_produced": r.quantity_produced,
            "unit": r.unit
        }
        for r in records
    ]
    return {"success": True, "data": data}

@router.get("/inventory-history")
def get_inventory_history(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    transactions = db.query(InventoryTransaction).filter(InventoryTransaction.business_id == current_user.business_id).order_by(InventoryTransaction.transaction_date.desc()).all()
    data = [
        {
            "id": t.id,
            "item_type": t.item_type,
            "item_id": t.item_id,
            "transaction_type": t.transaction_type,
            "quantity_in": t.quantity_in,
            "quantity_out": t.quantity_out,
            "unit": t.unit,
            "date": t.transaction_date
        }
        for t in transactions
    ]
    return {"success": True, "data": data}

@router.get("/business-history")
def get_business_history(
    event_type: Optional[str] = Query(None),
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    query = db.query(BusinessEvent).filter(BusinessEvent.business_id == current_user.business_id)
    if event_type:
        query = query.filter(BusinessEvent.event_type == event_type)
    events = query.order_by(BusinessEvent.event_time.desc()).all()
    data = [
        {
            "id": e.id,
            "event_type": e.event_type,
            "summary": e.summary,
            "time": e.event_time,
            "metadata": e.metadata_json
        }
        for e in events
    ]
    return {"success": True, "data": data}

@router.get("/customers/{customer_id}")
def get_customer_ledger(
    customer_id: str,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    customer = db.query(Customer).filter(Customer.id == customer_id, Customer.business_id == current_user.business_id).first()
    if not customer:
        return {"success": False, "error": {"code": "NOT_FOUND", "message": "Customer not found"}}
        
    invoices = db.query(Invoice).filter(Invoice.customer_id == customer_id, Invoice.business_id == current_user.business_id).all()
    total_sales = sum(inv.total for inv in invoices)
    paid_amount = sum(inv.total for inv in invoices if inv.payment_status == "paid")
    pending_amount = total_sales - paid_amount
    last_txn = max(inv.invoice_date for inv in invoices) if invoices else None
    
    return {
        "success": True,
        "data": {
            "customer_id": customer.id,
            "name": customer.name,
            "total_purchases": total_sales,
            "invoices_count": len(invoices),
            "paid_amount": paid_amount,
            "pending_amount": pending_amount,
            "last_transaction_date": last_txn
        }
    }

@router.get("/suppliers/{supplier_id}")
def get_supplier_ledger(
    supplier_id: str,
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id, Supplier.business_id == current_user.business_id).first()
    if not supplier:
        return {"success": False, "error": {"code": "NOT_FOUND", "message": "Supplier not found"}}
        
    purchases = db.query(Purchase).filter(Purchase.supplier_id == supplier_id, Purchase.business_id == current_user.business_id).all()
    total_amount = sum(p.total_amount for p in purchases)
    avg_price = total_amount / len(purchases) if purchases else 0.0
    typical_lead_time = sum(p.lead_time_days or 0 for p in purchases) / len(purchases) if purchases else 0.0
    
    return {
        "success": True,
        "data": {
            "supplier_id": supplier.id,
            "name": supplier.name,
            "total_purchased": total_amount,
            "average_purchase_price": avg_price,
            "number_of_purchases": len(purchases),
            "typical_lead_time_days": typical_lead_time
        }
    }
