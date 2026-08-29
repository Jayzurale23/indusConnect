from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.api import deps
from app.models.inventory import InventoryTransaction
from app.models.catalog import Product, RawMaterial
from app.models.user import User

router = APIRouter()

@router.get("/")
def get_inventory_status(
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    # Calculate stock for products
    product_tx = db.query(
        InventoryTransaction.item_id,
        func.sum(InventoryTransaction.quantity_in).label("total_in"),
        func.sum(InventoryTransaction.quantity_out).label("total_out")
    ).filter(
        InventoryTransaction.business_id == current_user.business_id,
        InventoryTransaction.item_type == "product"
    ).group_by(InventoryTransaction.item_id).all()
    
    product_stock = {tx[0]: (tx[1] or 0.0) - (tx[2] or 0.0) for tx in product_tx}
    
    # Calculate stock for raw materials
    material_tx = db.query(
        InventoryTransaction.item_id,
        func.sum(InventoryTransaction.quantity_in).label("total_in"),
        func.sum(InventoryTransaction.quantity_out).label("total_out")
    ).filter(
        InventoryTransaction.business_id == current_user.business_id,
        InventoryTransaction.item_type == "raw_material"
    ).group_by(InventoryTransaction.item_id).all()
    
    material_stock = {tx[0]: (tx[1] or 0.0) - (tx[2] or 0.0) for tx in material_tx}
    
    # Fetch details
    products = db.query(Product).filter(Product.business_id == current_user.business_id).all()
    materials = db.query(RawMaterial).filter(RawMaterial.business_id == current_user.business_id).all()
    
    data = []
    for p in products:
        data.append({
            "id": p.id,
            "name": p.name,
            "type": "product",
            "current_quantity": product_stock.get(p.id, 0.0),
            "unit": p.unit
        })
        
    for m in materials:
        data.append({
            "id": m.id,
            "name": m.name,
            "type": "raw_material",
            "current_quantity": material_stock.get(m.id, 0.0),
            "unit": m.unit
        })
        
    return {"success": True, "data": data}
