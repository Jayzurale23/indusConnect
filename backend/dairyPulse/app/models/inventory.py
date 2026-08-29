from sqlalchemy import Column, String, Numeric, ForeignKey, DateTime, Integer
from sqlalchemy.sql import func
from app.core.database import Base

class InventoryTransaction(Base):
    __tablename__ = "inventory_transactions"

    id = Column(String, primary_key=True, index=True)
    business_id = Column(String, ForeignKey("businesses.id"), nullable=False, index=True)
    item_type = Column(String, nullable=False) # 'product' or 'raw_material'
    item_id = Column(String, nullable=False)
    transaction_type = Column(String, nullable=False) # opening_balance, purchase, sale, production_consumption, production_output, adjustment, return, wastage
    quantity_in = Column(Numeric(12, 3), nullable=False, default=0.0)
    quantity_out = Column(Numeric(12, 3), nullable=False, default=0.0)
    unit = Column(String, nullable=False)
    reference_type = Column(String, nullable=True) # invoice, purchase, production
    reference_id = Column(String, nullable=True)
    transaction_date = Column(DateTime(timezone=True), nullable=False)
    created_by = Column(String, ForeignKey("users.id"), nullable=False)
    notes = Column(String, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
