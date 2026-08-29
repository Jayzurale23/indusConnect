from fastapi import APIRouter, Depends, UploadFile, File
from sqlalchemy.orm import Session
from app.api import deps
from app.schemas.base import ResponseModel
from app.services.imports import process_historical_invoices_csv
from app.models.user import User

router = APIRouter()

@router.post("/csv", response_model=ResponseModel)
async def import_csv_file(
    file: UploadFile = File(...),
    db: Session = Depends(deps.get_db),
    current_user: User = Depends(deps.get_current_user)
):
    try:
        content = await file.read()
        res = process_historical_invoices_csv(
            db=db,
            business_id=current_user.business_id,
            user_id=current_user.id,
            file_content=content,
            filename=file.filename
        )
        return ResponseModel(
            success=True,
            data=res,
            message="CSV import completed"
        )
    except Exception as e:
        return ResponseModel(success=False, error={"code": "IMPORT_ERROR", "message": str(e)})
