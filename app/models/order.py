from typing import Optional, List
from beanie import Document, PydanticObjectId
from pydantic import BaseModel, Field
from datetime import datetime, timezone

ORDER_TRANSITIONS = {
    "Pending":    ["Confirmed", "Cancelled"],
    "Confirmed":  ["Processing", "Cancelled"],
    "Processing": ["Shipped", "Cancelled"],
    "Shipped":    ["Delivered"],
    "Delivered":  [],
    "Cancelled":  [],
    "Refunded":   [],
}

class OrderItem(BaseModel):
    product: PydanticObjectId
    name: str
    image: str = ""
    price: float
    quantity: int = Field(ge=1)

class ShippingAddress(BaseModel):
    street: str
    city: str
    state: str
    pincode: str
    country: str = "India"

class Order(Document):
    user: PydanticObjectId
    items: List[OrderItem]
    shipping_address: ShippingAddress
    payment_method: str
    coupon_code: Optional[str] = None
    subtotal: float
    shipping_price: float
    tax_price: float
    discount_amount: float = 0
    total_price: float
    order_status: str = "Pending"
    payment_status: str = "Pending"
    tracking_number: Optional[str] = None
    paid_at: Optional[datetime] = None
    delivered_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "orders"

    def can_transition_to(self, new_status: str) -> bool:
        return new_status in ORDER_TRANSITIONS.get(self.order_status, [])
