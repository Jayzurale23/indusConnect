from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import date

class InvoiceItemCreate(BaseModel):
    product_id: str
    quantity: float = Field(gt=0, description="Quantity must be greater than zero")
    unit: str
    unit_price: float = Field(ge=0, description="Unit price cannot be negative")

class InvoiceCreate(BaseModel):
    customer_id: str
    invoice_date: date
    items: List[InvoiceItemCreate]
    payment_status: str
    payment_method: Optional[str] = None
    notes: Optional[str] = None

class PurchaseItemCreate(BaseModel):
    material_id: str
    quantity: float = Field(gt=0)
    unit: str
    unit_price: float = Field(ge=0)

class PurchaseCreate(BaseModel):
    supplier_id: str
    purchase_date: date
    reference_number: Optional[str] = None
    items: List[PurchaseItemCreate]
    payment_status: str
    lead_time_days: Optional[float] = None
    notes: Optional[str] = None

class ProductionCreate(BaseModel):
    product_id: str
    date: date
    quantity_produced: float = Field(gt=0)
    unit: str
    batch_reference: Optional[str] = None
    notes: Optional[str] = None
    consumed_materials: Optional[List[dict]] = None # [{material_id: ..., quantity: ..., unit: ...}]
