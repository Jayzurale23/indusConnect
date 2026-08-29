from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.api import deps
from app.core import security
from app.models.user import User

router = APIRouter()

@router.post("/login")
def login_access_token(db: Session = Depends(deps.get_db), form_data: OAuth2PasswordRequestForm = Depends()):
    print(f"Login attempt for: {form_data.username}")
    user = db.query(User).filter(User.phone_email == form_data.username).first()
    print(f"User found: {user}")
    if user:
        print(f"Password match: {security.verify_password(form_data.password, user.hashed_password)}")
    if not user or not security.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email/phone or password")
    
    access_token = security.create_access_token(
        subject=user.id, business_id=user.business_id
    )
    return {"access_token": access_token, "token_type": "bearer"}
