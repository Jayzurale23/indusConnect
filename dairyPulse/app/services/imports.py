import csv
import io
import uuid
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from app.models.history import ImportJob, BusinessEvent, AuditLog
from app.models.transaction import Invoice, InvoiceItem
from app.models.partner import Customer
from app.models.catalog import Product
from app.models.inventory import InventoryTransaction
from app.schemas.transaction import InvoiceCreate, InvoiceItemCreate

def process_historical_invoices_csv(db: Session, business_id: str, user_id: str, file_content: bytes, filename: str) -> dict:
    content = file_content.decode("utf-8")
    csv_file = io.StringIO(content)
    reader = csv.DictReader(csv_file)
    
    import_job_id = str(uuid.uuid4())
    job = ImportJob(
        id=import_job_id,
        business_id=business_id,
        filename=filename,
        file_type="CSV",
        uploaded_by=user_id,
        status="processing",
        total_rows=0,
        successful_rows=0,
        failed_rows=0,
        duplicate_rows=0,
        error_summary={}
    )
    db.add(job)
    db.commit()
    db.refresh(job)
    
    errors = []
    success_count = 0
    duplicate_count = 0
    failed_count = 0
    total_count = 0
    
    rows = list(reader)
    job.total_rows = len(rows)
    db.commit()
    
    # Process rows - Expected CSV format: customer_id, product_id, quantity, unit, unit_price, invoice_date (YYYY-MM-DD), invoice_number
    for index, row in enumerate(rows):
        total_count += 1
        try:
            cust_id = row.get("customer_id")
            prod_id = row.get("product_id")
            qty_str = row.get("quantity")
            unit = row.get("unit")
            price_str = row.get("unit_price")
            inv_date_str = row.get("invoice_date")
            inv_number = row.get("invoice_number")
            
            if not all([cust_id, prod_id, qty_str, price_str, inv_date_str, inv_number]):
                raise ValueError("Missing required fields")
                
            qty = float(qty_str)
            price = float(price_str)
            if qty <= 0:
                raise ValueError("Quantity must be greater than zero")
            if price < 0:
                raise ValueError("Unit price cannot be negative")
            inv_date = datetime.strptime(inv_date_str, "%Y-%m-%d").date()
            
            # Check duplicate invoice number in database
            existing = db.query(Invoice).filter(Invoice.business_id == business_id, Invoice.invoice_number == inv_number).first()
            if existing:
                duplicate_count += 1
                errors.append({"row": index + 1, "error": f"Duplicate invoice number: {inv_number}"})
                continue
                
            # Validate customer belongs to business
            customer = db.query(Customer).filter(Customer.id == cust_id, Customer.business_id == business_id).first()
            if not customer:
                raise ValueError(f"Customer {cust_id} not found or access denied")
            # Validate product belongs to business
            product = db.query(Product).filter(Product.id == prod_id, Product.business_id == business_id).first()
            if not product:
                raise ValueError(f"Product {prod_id} not found or access denied")
                
            # Database inserts - atomic per row
            inv_id = str(uuid.uuid4())
            now = datetime.now(timezone.utc)
            inv_date_utc = datetime.combine(inv_date, datetime.min.time(), tzinfo=timezone.utc)
            
            db_invoice = Invoice(
                id=inv_id,
                business_id=business_id,
                invoice_number=inv_number,
                invoice_date=inv_date,
                customer_id=cust_id,
                subtotal=qty * price,
                tax=0.0,
                total=qty * price,
                payment_status="paid",
                notes="Historical Import",
                created_by=user_id,
                created_at=now,
                updated_at=now
            )
            db.add(db_invoice)
            
            db_item = InvoiceItem(
                id=str(uuid.uuid4()),
                invoice_id=inv_id,
                product_id=prod_id,
                quantity=qty,
                unit=unit,
                unit_price=price,
                line_total=qty * price
            )
            db.add(db_item)
            
            db_inv_txn = InventoryTransaction(
                id=str(uuid.uuid4()),
                business_id=business_id,
                item_type="product",
                item_id=prod_id,
                transaction_type="sale",
                quantity_in=0,
                quantity_out=qty,
                unit=unit,
                reference_type="invoice",
                reference_id=inv_id,
                transaction_date=inv_date_utc,
                created_by=user_id
            )
            db.add(db_inv_txn)
            
            event = BusinessEvent(
                id=str(uuid.uuid4()),
                business_id=business_id,
                event_type="invoice_created",
                reference_type="invoice",
                reference_id=inv_id,
                event_time=inv_date_utc,
                summary=f"Historical Invoice {inv_number} imported for {customer.name} - Total: {qty * price}",
                created_by=user_id,
                metadata_json={"invoice_number": inv_number, "total": qty * price}
            )
            db.add(event)
            
            audit = AuditLog(
                id=str(uuid.uuid4()),
                business_id=business_id,
                user_id=user_id,
                action="CREATE",
                entity_type="invoice",
                entity_id=inv_id,
                metadata_json={"source": "historical_import", "invoice_number": inv_number}
            )
            db.add(audit)
            
            db.commit()
            success_count += 1
            
        except Exception as e:
            db.rollback()
            failed_count += 1
            errors.append({"row": index + 1, "error": str(e)})
            
    job.status = "completed"
    job.successful_rows = success_count
    job.failed_rows = failed_count
    job.duplicate_rows = duplicate_count
    job.error_summary = {"errors": errors}
    db.commit()
    
    return {
        "job_id": import_job_id,
        "status": job.status,
        "total_rows": job.total_rows,
        "successful_rows": job.successful_rows,
        "failed_rows": job.failed_rows,
        "duplicate_rows": job.duplicate_rows,
        "errors": errors
    }
