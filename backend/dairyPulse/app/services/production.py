import uuid
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.transaction import ProductionRecord
from app.models.catalog import Product, RawMaterial, ProductRecipe
from app.models.inventory import InventoryTransaction
from app.models.history import BusinessEvent, AuditLog
from app.schemas.transaction import ProductionCreate

def record_production(db: Session, business_id: str, user_id: str, production_in: ProductionCreate) -> ProductionRecord:
    product = db.query(Product).filter(Product.id == production_in.product_id, Product.business_id == business_id).first()
    if not product:
        raise ValueError("Product not found or access denied")

    record_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    
    inventory_transactions = []
    
    # 2. Create output inventory transaction
    inventory_transactions.append(
        InventoryTransaction(
            id=str(uuid.uuid4()),
            business_id=business_id,
            item_type="product",
            item_id=product.id,
            transaction_type="production_output",
            quantity_in=production_in.quantity_produced,
            quantity_out=0,
            unit=production_in.unit,
            reference_type="production",
            reference_id=record_id,
            transaction_date=now,
            created_by=user_id
        )
    )
    
    # 3. Create consumption transactions if provided or estimate via ProductRecipe
    if production_in.consumed_materials:
        for cons in production_in.consumed_materials:
            mat = db.query(RawMaterial).filter(RawMaterial.id == cons['material_id'], RawMaterial.business_id == business_id).first()
            if not mat:
                raise ValueError(f"Material {cons['material_id']} not found or access denied")
                
            inventory_transactions.append(
                InventoryTransaction(
                    id=str(uuid.uuid4()),
                    business_id=business_id,
                    item_type="raw_material",
                    item_id=mat.id,
                    transaction_type="production_consumption",
                    quantity_in=0,
                    quantity_out=cons['quantity'],
                    unit=cons['unit'],
                    reference_type="production",
                    reference_id=record_id,
                    transaction_date=now,
                    created_by=user_id
                )
            )
    else:
        # Query recipes for this product
        recipes = db.query(ProductRecipe).filter(
            ProductRecipe.product_id == product.id,
            ProductRecipe.business_id == business_id,
            ProductRecipe.active == True
        ).all()
        for r in recipes:
            required_qty = r.quantity_required * production_in.quantity_produced
            inventory_transactions.append(
                InventoryTransaction(
                    id=str(uuid.uuid4()),
                    business_id=business_id,
                    item_type="raw_material",
                    item_id=r.material_id,
                    transaction_type="production_consumption",
                    quantity_in=0,
                    quantity_out=required_qty,
                    unit=r.unit,
                    reference_type="production",
                    reference_id=record_id,
                    transaction_date=now,
                    created_by=user_id
                )
            )

    db_record = ProductionRecord(
        id=record_id,
        business_id=business_id,
        product_id=product.id,
        date=production_in.date,
        quantity_produced=production_in.quantity_produced,
        unit=production_in.unit,
        batch_reference=production_in.batch_reference,
        notes=production_in.notes,
        created_by=user_id,
        created_at=now
    )
    
    try:
        db.add(db_record)
        for txn in inventory_transactions:
            db.add(txn)
            
        event = BusinessEvent(
            id=str(uuid.uuid4()),
            business_id=business_id,
            event_type="production_recorded",
            reference_type="production",
            reference_id=record_id,
            event_time=now,
            summary=f"Produced {production_in.quantity_produced} {production_in.unit} of {product.name}",
            created_by=user_id
        )
        db.add(event)
        
        audit = AuditLog(
            id=str(uuid.uuid4()),
            business_id=business_id,
            user_id=user_id,
            action="CREATE",
            entity_type="production",
            entity_id=record_id
        )
        db.add(audit)
        
        db.commit()
        db.refresh(db_record)
        return db_record
        
    except Exception as e:
        db.rollback()
        raise e
