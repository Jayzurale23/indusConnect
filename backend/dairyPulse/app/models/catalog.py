from sqlalchemy import Column, String, Numeric, Boolean, ForeignKey, DateTime
from sqlalchemy.sql import func
from app.core.database import Base

class Product(Base):
    __tablename__ = "products"

    id = Column(String, primary_key=True, index=True)
    business_id = Column(String, ForeignKey("businesses.id"), nullable=False, index=True)
    name = Column(String, nullable=False)
    category = Column(String, nullable=True)
    unit = Column(String, nullable=False)
    selling_price = Column(Numeric(12, 2), nullable=False)
    active = Column(Boolean, default=True)
    production_capacity = Column(Numeric(12, 3), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class RawMaterial(Base):
    __tablename__ = "raw_materials"

    id = Column(String, primary_key=True, index=True)
    business_id = Column(String, ForeignKey("businesses.id"), nullable=False, index=True)
    name = Column(String, nullable=False)
    unit = Column(String, nullable=False)
    reorder_level = Column(Numeric(12, 3), nullable=True)
    safety_stock = Column(Numeric(12, 3), nullable=True)
    default_lead_time_days = Column(Numeric(6, 2), nullable=True)
    active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


class ProductRecipe(Base):
    __tablename__ = "product_recipes"

    id = Column(String, primary_key=True, index=True)
    business_id = Column(String, ForeignKey("businesses.id"), nullable=False, index=True)
    product_id = Column(String, ForeignKey("products.id"), nullable=False, index=True)
    material_id = Column(String, ForeignKey("raw_materials.id"), nullable=False, index=True)
    quantity_required = Column(Numeric(12, 3), nullable=False)
    unit = Column(String, nullable=False)
    effective_from = Column(DateTime(timezone=True), nullable=True)
    effective_to = Column(DateTime(timezone=True), nullable=True)
    active = Column(Boolean, default=True)

