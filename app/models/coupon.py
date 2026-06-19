from typing import Optional, List
from beanie import Document, PydanticObjectId
from pydantic import Field
from datetime import datetime

class Coupon(Document):
    code: str
    description: str = ""
    type: str                      # percentage | fixed
    value: float = Field(ge=1)
    min_order_amount: float = 0
    max_discount_amount: Optional[float] = None
    usage_limit: Optional[int] = None
    used_count: int = 0
    per_user_limit: int = 1
    redeemed_by: List[PydanticObjectId] = []
    is_active: bool = True
    expires_at: datetime

    class Settings:
        name = "coupons"
