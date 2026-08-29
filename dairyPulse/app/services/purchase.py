import uuid
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.transaction import Purchase, PurchaseItem
from app.models.catalog import RawMaterial
from app.models.partner import Supplier
from app.models.inventory import InventoryTransaction
from app.models.history import BusinessEvent, AuditLog
from app.schemas.transaction import PurchaseCreate

def create_purchase(db: Session, business_id: str, user_id: str, purchase_in: PurchaseCreate) -> Purchase:
    supplier = db.query(Supplier).filter(Supplier.id == purchase_in.supplier_id, Supplier.business_id == business_id).first()
    if not supplier:
        raise ValueError("Supplier not found or access denied")

    total_amount = 0.0
    purchase_items = []
    inventory_transactions = []
    
    purchase_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)

    for item_in in purchase_in.items:
        material = db.query(RawMaterial).filter(RawMaterial.id == item_in.material_id, RawMaterial.business_id == business_id).first()
        if not material:
            raise ValueError(f"Material {item_in.material_id} not found or access denied")
        
        line_total = item_in.quantity * item_in.unit_price
        total_amount += line_total
        
        item_id = str(uuid.uuid4())
        purchase_items.append(
            PurchaseItem(
                id=item_id,
                purchase_id=purchase_id,
                material_id=material.id,
                quantity=item_in.quantity,
                unit=item_in.unit,
                unit_price=item_in.unit_price,
                line_total=line_total
            )
        )
        
        inventory_transactions.append(
            InventoryTransaction(
                id=str(uuid.uuid4()),
                business_id=business_id,
                item_type="raw_material",
                item_id=material.id,
                transaction_type="purchase",
                quantity_in=item_in.quantity,
                quantity_out=0,
                unit=item_in.unit,
                reference_type="purchase",
                reference_id=purchase_id,
                transaction_date=now,
                created_by=user_id
            )
        )

    db_purchase = Purchase(
        id=purchase_id,
        business_id=business_id,
        supplier_id=supplier.id,
        purchase_date=purchase_in.purchase_date,
        reference_number=purchase_in.reference_number,
        total_amount=total_amount,
        payment_status=purchase_in.payment_status,
        lead_time_days=purchase_in.lead_time_days,
        notes=purchase_in.notes,
        created_by=user_id,
        created_at=now
    )
    
    try:
        db.add(db_purchase)
        for item in purchase_items:
            db.add(item)
            
        for txn in inventory_transactions:
            db.add(txn)
            
        event = BusinessEvent(
            id=str(uuid.uuid4()),
            business_id=business_id,
            event_type="purchase_created",
            reference_type="purchase",
            reference_id=purchase_id,
            event_time=now,
            summary=f"Purchase from {supplier.name} - Total: {total_amount}",
            created_by=user_id,
            metadata_json={"total": total_amount}
        )
        db.add(event)
        
        audit = AuditLog(
            id=str(uuid.uuid4()),
            business_id=business_id,
            user_id=user_id,
            action="CREATE",
            entity_type="purchase",
            entity_id=purchase_id
        )
        db.add(audit)
        
        db.commit()
        db.refresh(db_purchase)
        return db_purchase
        
    except Exception as e:
        db.rollback()
        raise e
