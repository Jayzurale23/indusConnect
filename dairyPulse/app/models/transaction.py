from sqlalchemy import Column, String, Numeric, ForeignKey, DateTime, Date
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.core.database import Base

class Invoice(Base):
    __tablename__ = "invoices"

    id = Column(String, primary_key=True, index=True)
    business_id = Column(String, ForeignKey("businesses.id"), nullable=False, index=True)
    invoice_number = Column(String, nullable=False)
    invoice_date = Column(Date, nullable=False)
    customer_id = Column(String, ForeignKey("customers.id"), nullable=False)
    subtotal = Column(Numeric(12, 2), nullable=False, default=0.0)
    tax = Column(Numeric(12, 2), nullable=False, default=0.0)
    total = Column(Numeric(12, 2), nullable=False, default=0.0)
    payment_status = Column(String, nullable=False) # paid, partially_paid, pending, cancelled
    payment_method = Column(String, nullable=True) # cash, bank, upi, credit
    notes = Column(String, nullable=True)
    created_by = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())

    items = relationship("InvoiceItem", back_populates="invoice")

class InvoiceItem(Base):
    __tablename__ = "invoice_items"

    id = Column(String, primary_key=True, index=True)
    invoice_id = Column(String, ForeignKey("invoices.id"), nullable=False)
    product_id = Column(String, ForeignKey("products.id"), nullable=False)
    quantity = Column(Numeric(12, 3), nullable=False)
    unit = Column(String, nullable=False)
    unit_price = Column(Numeric(12, 2), nullable=False)
    line_total = Column(Numeric(12, 2), nullable=False)

    invoice = relationship("Invoice", back_populates="items")

class Purchase(Base):
    __tablename__ = "purchases"

    id = Column(String, primary_key=True, index=True)
    business_id = Column(String, ForeignKey("businesses.id"), nullable=False, index=True)
    supplier_id = Column(String, ForeignKey("suppliers.id"), nullable=False)
    purchase_date = Column(Date, nullable=False)
    reference_number = Column(String, nullable=True)
    total_amount = Column(Numeric(12, 2), nullable=False)
    payment_status = Column(String, nullable=False)
    lead_time_days = Column(Numeric(6, 2), nullable=True)
    notes = Column(String, nullable=True)
    created_by = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    items = relationship("PurchaseItem", back_populates="purchase")

class PurchaseItem(Base):
    __tablename__ = "purchase_items"

    id = Column(String, primary_key=True, index=True)
    purchase_id = Column(String, ForeignKey("purchases.id"), nullable=False)
    material_id = Column(String, ForeignKey("raw_materials.id"), nullable=False)
    quantity = Column(Numeric(12, 3), nullable=False)
    unit = Column(String, nullable=False)
    unit_price = Column(Numeric(12, 2), nullable=False)
    line_total = Column(Numeric(12, 2), nullable=False)

    purchase = relationship("Purchase", back_populates="items")

class ProductionRecord(Base):
    __tablename__ = "production_records"

    id = Column(String, primary_key=True, index=True)
    business_id = Column(String, ForeignKey("businesses.id"), nullable=False, index=True)
    product_id = Column(String, ForeignKey("products.id"), nullable=False)
    date = Column(Date, nullable=False)
    quantity_produced = Column(Numeric(12, 3), nullable=False)
    unit = Column(String, nullable=False)
    batch_reference = Column(String, nullable=True)
    notes = Column(String, nullable=True)
    created_by = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

class CustomerOrder(Base):
    __tablename__ = "customer_orders"

    id = Column(String, primary_key=True, index=True)
    business_id = Column(String, ForeignKey("businesses.id"), nullable=False, index=True)
    customer_id = Column(String, ForeignKey("customers.id"), nullable=False)
    order_date = Column(Date, nullable=False)
    due_date = Column(Date, nullable=False)
    status = Column(String, nullable=False)
    total_value = Column(Numeric(12, 2), nullable=True)
    notes = Column(String, nullable=True)
    created_by = Column(String, ForeignKey("users.id"), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    items = relationship("CustomerOrderItem", back_populates="order")

class CustomerOrderItem(Base):
    __tablename__ = "customer_order_items"

    id = Column(String, primary_key=True, index=True)
    order_id = Column(String, ForeignKey("customer_orders.id"), nullable=False)
    product_id = Column(String, ForeignKey("products.id"), nullable=False)
    quantity = Column(Numeric(12, 3), nullable=False)
    unit = Column(String, nullable=False)
    quoted_unit_price = Column(Numeric(12, 2), nullable=False)
    line_total = Column(Numeric(12, 2), nullable=False)

    order = relationship("CustomerOrder", back_populates="items")

class Expense(Base):
    __tablename__ = "expenses"

    id = Column(String, primary_key=True, index=True)
    business_id = Column(String, ForeignKey("businesses.id"), nullable=False, index=True)
    date = Column(Date, nullable=False)
    category = Column(String, nullable=False)
    amount = Column(Numeric(12, 2), nullable=False)
    payment_method = Column(String, nullable=True)
    notes = Column(String, nullable=True)
    reference = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
