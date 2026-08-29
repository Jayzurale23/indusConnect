import pytest
from datetime import date
from app.models.transaction import Invoice, Purchase
from app.models.inventory import InventoryTransaction
from app.models.history import AuditLog, BusinessEvent, ShareConsent

def test_business_isolation(client, test_data, token_b):
    # User B tries to use User A's customer
    headers = {"Authorization": f"Bearer {token_b}"}
    payload = {
        "customer_id": test_data["cA"].id,
        "invoice_date": str(date.today()),
        "items": [
            {"product_id": test_data["pA"].id, "quantity": 10, "unit": "kg", "unit_price": 300}
        ],
        "payment_status": "paid"
    }
    res = client.post("/api/v1/invoices/", json=payload, headers=headers)
    assert res.status_code == 200
    assert res.json()["success"] == False
    assert "not found" in res.json()["error"]["message"]

def test_purchase_workflow(client, test_data, token_a, db_session):
    headers = {"Authorization": f"Bearer {token_a}"}
    payload = {
        "supplier_id": test_data["sA"].id,
        "purchase_date": str(date.today()),
        "items": [
            {"material_id": test_data["mA"].id, "quantity": 100, "unit": "L", "unit_price": 50}
        ],
        "payment_status": "paid"
    }
    res = client.post("/api/v1/purchases/", json=payload, headers=headers)
    assert res.status_code == 200
    assert res.json()["success"] == True
    
    # Verify inventory in DB
    tx = db_session.query(InventoryTransaction).filter_by(business_id=test_data["bA"].id, transaction_type="purchase").first()
    assert tx is not None
    assert tx.quantity_in == 100

def test_production_workflow(client, test_data, token_a, db_session):
    headers = {"Authorization": f"Bearer {token_a}"}
    payload = {
        "product_id": test_data["pA"].id,
        "date": str(date.today()),
        "quantity_produced": 50,
        "unit": "kg",
        "consumed_materials": [
            {"material_id": test_data["mA"].id, "quantity": 100, "unit": "L"}
        ]
    }
    res = client.post("/api/v1/production/", json=payload, headers=headers)
    assert res.status_code == 200
    assert res.json()["success"] == True
    
    # Verify DB state
    txs = db_session.query(InventoryTransaction).filter_by(business_id=test_data["bA"].id).all()
    types = [t.transaction_type for t in txs]
    assert "production_output" in types
    assert "production_consumption" in types

def test_billing_workflow_and_audit(client, test_data, token_a, db_session):
    headers = {"Authorization": f"Bearer {token_a}"}
    payload = {
        "customer_id": test_data["cA"].id,
        "invoice_date": str(date.today()),
        "items": [
            {"product_id": test_data["pA"].id, "quantity": 10, "unit": "kg", "unit_price": 300}
        ],
        "payment_status": "paid"
    }
    res = client.post("/api/v1/invoices/", json=payload, headers=headers)
    assert res.status_code == 200
    assert res.json()["success"] == True
    
    # Verify audit log and business event
    audit = db_session.query(AuditLog).filter_by(business_id=test_data["bA"].id, action="CREATE", entity_type="invoice").first()
    assert audit is not None
    
    event = db_session.query(BusinessEvent).filter_by(business_id=test_data["bA"].id, event_type="invoice_created").first()
    assert event is not None

def test_transaction_atomicity(client, test_data, token_a, db_session):
    headers = {"Authorization": f"Bearer {token_a}"}
    # Send one valid product and one non-existent product.
    # The billing workflow should fail and roll back everything.
    payload = {
        "customer_id": test_data["cA"].id,
        "invoice_date": str(date.today()),
        "items": [
            {"product_id": test_data["pA"].id, "quantity": 10, "unit": "kg", "unit_price": 300},
            {"product_id": "non-existent-product-id", "quantity": 5, "unit": "kg", "unit_price": 300}
        ],
        "payment_status": "paid"
    }
    res = client.post("/api/v1/invoices/", json=payload, headers=headers)
    assert res.status_code == 200
    assert res.json()["success"] == False
    
    # Verify no invoice was saved (Atomicity)
    invoices = db_session.query(Invoice).filter_by(business_id=test_data["bA"].id).all()
    assert len(invoices) == 0

def test_historical_import_and_duplicate(client, test_data, token_a, db_session):
    headers = {"Authorization": f"Bearer {token_a}"}
    
    # CSV string
    # Expected CSV format: customer_id, product_id, quantity, unit, unit_price, invoice_date (YYYY-MM-DD), invoice_number
    csv_data = (
        f"customer_id,product_id,quantity,unit,unit_price,invoice_date,invoice_number\n"
        f"{test_data['cA'].id},{test_data['pA'].id},15,kg,300,2026-08-25,HIST-INV-100\n"
        f"{test_data['cA'].id},{test_data['pA'].id},20,kg,300,2026-08-26,HIST-INV-101\n"
        f"invalid_customer,{test_data['pA'].id},5,kg,300,2026-08-26,HIST-INV-102\n" # Invalid customer -> failure
    )
    
    files = {"file": ("historical.csv", csv_data, "text/csv")}
    res = client.post("/api/v1/imports/csv", files=files, headers=headers)
    assert res.status_code == 200
    res_data = res.json()["data"]
    
    # 2 rows should succeed, 1 should fail
    assert res_data["successful_rows"] == 2
    assert res_data["failed_rows"] == 1
    assert len(res_data["errors"]) == 1
    
    # Now try importing the same CSV again to test Duplicate detection
    files_dup = {"file": ("historical.csv", csv_data, "text/csv")}
    res_dup = client.post("/api/v1/imports/csv", files=files_dup, headers=headers)
    res_dup_data = res_dup.json()["data"]
    # The first 2 rows are now duplicates, the 3rd row is still an error
    assert res_dup_data["duplicate_rows"] == 2
    assert res_dup_data["successful_rows"] == 0

def test_consent_sharing(client, test_data, token_a, token_b):
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}
    
    # Initially verify consent fails (No active consent for Business B's user to access Business A's report)
    # Wait, the verify endpoint takes recipient name.
    res_verify = client.get("/api/v1/consent/verify/bank_of_maharashtra", headers=headers_a)
    assert res_verify.status_code == 403
    
    # Grant consent to "bank_of_maharashtra"
    consent_payload = {
        "recipient_type": "lender",
        "recipient_name": "bank_of_maharashtra",
        "scope": "full",
        "purpose": "loan_application"
    }
    res_grant = client.post("/api/v1/consent/", json=consent_payload, headers=headers_a)
    assert res_grant.status_code == 200
    assert res_grant.json()["success"] == True
    
    # Now verify consent is active
    res_verify_ok = client.get("/api/v1/consent/verify/bank_of_maharashtra", headers=headers_a)
    assert res_verify_ok.status_code == 200
    assert res_verify_ok.json()["success"] == True

def test_summaries_and_reports(client, test_data, token_a):
    headers = {"Authorization": f"Bearer {token_a}"}
    
    # Check Daily Summary
    res_daily = client.get("/api/v1/summaries/daily", headers=headers)
    assert res_daily.status_code == 200
    assert res_daily.json()["success"] == True
    
    # Check Performance Report
    res_perf = client.get("/api/v1/reports/performance", headers=headers)
    assert res_perf.status_code == 200
    assert res_perf.json()["success"] == True
    data = res_perf.json()["data"]
    assert "business_profile" in data
    assert "observed_data" in data
    assert "calculated_summary" in data
    
    # Check Readiness Report
    res_ready = client.get("/api/v1/reports/readiness", headers=headers)
    assert res_ready.status_code == 200
    assert res_ready.json()["success"] == True
    data_ready = res_ready.json()["data"]
    assert "business_profile" in data_ready
    assert "observed_data" in data_ready

