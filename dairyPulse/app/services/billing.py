import uuid
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.transaction import Invoice, InvoiceItem
from app.models.catalog import Product
from app.models.partner import Customer
from app.models.inventory import InventoryTransaction
from app.models.history import BusinessEvent, AuditLog
from app.schemas.transaction import InvoiceCreate

def create_invoice(db: Session, business_id: str, user_id: str, invoice_in: InvoiceCreate) -> Invoice:
    # 2. Validate customer belongs to business
    customer = db.query(Customer).filter(Customer.id == invoice_in.customer_id, Customer.business_id == business_id).first()
    if not customer:
        raise ValueError("Customer not found or access denied")

    subtotal = 0.0
    invoice_items = []
    inventory_transactions = []
    
    invoice_id = str(uuid.uuid4())
    # Generate simple invoice number
    # In a real system this would be an atomic sequence, but for now we'll use a prefix + short uuid
    invoice_number = f"INV-{invoice_id[:8].upper()}"
    
    # Check for duplicate invoice number
    existing_inv = db.query(Invoice).filter(Invoice.business_id == business_id, Invoice.invoice_number == invoice_number).first()
    if existing_inv:
        raise ValueError(f"Invoice number {invoice_number} already exists")

    now = datetime.now(timezone.utc)

    # 3. Validate products and calculate totals
    for item_in in invoice_in.items:
        product = db.query(Product).filter(Product.id == item_in.product_id, Product.business_id == business_id).first()
        if not product:
            raise ValueError(f"Product {item_in.product_id} not found or access denied")
        
        line_total = item_in.quantity * item_in.unit_price
        subtotal += line_total
        
        item_id = str(uuid.uuid4())
        invoice_items.append(
            InvoiceItem(
                id=item_id,
                invoice_id=invoice_id,
                product_id=product.id,
                quantity=item_in.quantity,
                unit=item_in.unit,
                unit_price=item_in.unit_price,
                line_total=line_total
            )
        )
        
        # 8. Create inventory OUT transaction
        inventory_transactions.append(
            InventoryTransaction(
                id=str(uuid.uuid4()),
                business_id=business_id,
                item_type="product",
                item_id=product.id,
                transaction_type="sale",
                quantity_in=0,
                quantity_out=item_in.quantity,
                unit=item_in.unit,
                reference_type="invoice",
                reference_id=invoice_id,
                transaction_date=now,
                created_by=user_id
            )
        )

    # 4 & 5. Totals
    tax = 0.0 # Simplify for now
    total = subtotal + tax

    # 6. Store invoice
    db_invoice = Invoice(
        id=invoice_id,
        business_id=business_id,
        invoice_number=invoice_number,
        invoice_date=invoice_in.invoice_date,
        customer_id=customer.id,
        subtotal=subtotal,
        tax=tax,
        total=total,
        payment_status=invoice_in.payment_status,
        payment_method=invoice_in.payment_method,
        notes=invoice_in.notes,
        created_by=user_id,
        created_at=now,
        updated_at=now
    )
    
    try:
        db.add(db_invoice)
        # 7. Store invoice items
        for item in invoice_items:
            db.add(item)
            
        # Add inventory txns
        for txn in inventory_transactions:
            db.add(txn)
            
        # 9. Create business-history event
        event = BusinessEvent(
            id=str(uuid.uuid4()),
            business_id=business_id,
            event_type="invoice_created",
            reference_type="invoice",
            reference_id=invoice_id,
            event_time=now,
            summary=f"Invoice created for {customer.name} - Total: {total}",
            created_by=user_id,
            metadata_json={"invoice_number": invoice_number, "total": total}
        )
        db.add(event)
        
        # Audit Log
        audit = AuditLog(
            id=str(uuid.uuid4()),
            business_id=business_id,
            user_id=user_id,
            action="CREATE",
            entity_type="invoice",
            entity_id=invoice_id
        )
        db.add(audit)
        
        db.commit()
        db.refresh(db_invoice)
        return db_invoice
        
    except Exception as e:
        db.rollback()
        raise e
