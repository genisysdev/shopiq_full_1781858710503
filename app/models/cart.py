from typing import Optional, List
from beanie import Document, PydanticObjectId
from pydantic import BaseModel, Field

class CartItem(BaseModel):
    product: PydanticObjectId
    quantity: int = Field(ge=1)
    price: float

class Cart(Document):
    user: Optional[PydanticObjectId] = None
    session_id: Optional[str] = None
    items: List[CartItem] = []
    coupon_code: Optional[str] = None
    discount_amount: float = 0

    class Settings:
        name = "carts"
