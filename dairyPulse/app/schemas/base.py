from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ResponseModel(BaseModel):
    success: bool
    data: Optional[dict] = None
    message: Optional[str] = None
    error: Optional[dict] = None

class Token(BaseModel):
    access_token: str
    token_type: str

class TokenData(BaseModel):
    business_id: Optional[str] = None
    user_id: Optional[str] = None
