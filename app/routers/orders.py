from fastapi import APIRouter, HTTPException, Depends
from typing import List, Optional
from pydantic import BaseModel
from datetime import datetime, timezone
from beanie import PydanticObjectId
from app.models.order import Order, OrderItem, ShippingAddress, ORDER_TRANSITIONS
from app.models.product import Product
from app.models.cart import Cart
from app.models.coupon import Coupon
from app.utils.prices import calc_prices
from app.core.deps import get_current_user, admin_only

router = APIRouter(prefix="/api/orders", tags=["orders"])

# ── Schemas ──────────────────────────────────────────────────────────────────

class OrderItemIn(BaseModel):
    product: str
    quantity: int

class ShippingAddressIn(BaseModel):
    street: str
    city: str
    state: str
    pincode: str
    country: str = "India"

class CreateOrderIn(BaseModel):
    items: List[OrderItemIn]
    shipping_address: ShippingAddressIn
    payment_method: str
    coupon_code: Optional[str] = None

class UpdateStatusIn(BaseModel):
    order_status: str

# ── Routes ──────────────────────────────────────────────────────────────────

@router.post("", status_code=201)
async def create_order(body: CreateOrderIn, current_user=Depends(get_current_user)):
    if not body.items:
        raise HTTPException(status_code=400, detail="No items provided")

    coupon = None
    if body.coupon_code:
        coupon = await Coupon.find_one({
            "code": body.coupon_code.upper(),
            "is_active": True,
            "expires_at": {"$gt": datetime.now(timezone.utc)},
        })
        if not coupon:
            raise HTTPException(status_code=400, detail="Invalid or expired coupon")
        if coupon.usage_limit and coupon.used_count >= coupon.usage_limit:
            raise HTTPException(status_code=400, detail="Coupon usage limit reached")
        if current_user.id in coupon.redeemed_by:
            raise HTTPException(status_code=400, detail="Coupon already used by you")

    enriched = []
    for item in body.items:
        p = await Product.get(item.product)
        if not p or not p.is_active:
            raise HTTPException(status_code=400, detail=f"Product {item.product} unavailable")
        if p.count_in_stock < item.quantity:
            raise HTTPException(
                status_code=400,
                detail=f"Insufficient stock for \"{p.name}\""
            )
        enriched.append({
            "product": p.id,
            "name": p.name,
            "image": p.images[0].url if p.images else "",
            "price": p.price,
            "quantity": item.quantity,
        })

    totals = calc_prices(enriched, coupon)
    if coupon and totals["subtotal"] < coupon.min_order_amount:
        raise HTTPException(
            status_code=400,
            detail=f"Minimum order ₹{coupon.min_order_amount} required"
        )

    for item in enriched:
        p = await Product.get(str(item["product"]))
        p.count_in_stock -= item["quantity"]
        p.num_sold += item["quantity"]
        await p.save()

    order = Order(
        user=current_user.id,
        items=[OrderItem(**i) for i in enriched],
        shipping_address=ShippingAddress(**body.shipping_address.model_dump()),
        payment_method=body.payment_method,
        coupon_code=body.coupon_code.upper() if body.coupon_code else None,
        **totals,
    )
    await order.insert()

    if coupon:
        coupon.used_count += 1
        if current_user.id not in coupon.redeemed_by:
            coupon.redeemed_by.append(current_user.id)
        await coupon.save()

    cart = await Cart.find_one({"user": current_user.id})
    if cart:
        await cart.delete()

    return order


@router.get("/mine")
async def get_my_orders(current_user=Depends(get_current_user)):
    return await Order.find({"user": current_user.id}).sort([("created_at", -1)]).to_list()


@router.get("/{order_id}")
async def get_order(order_id: str, current_user=Depends(get_current_user)):
    order = await Order.get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if current_user.role != "admin" and str(order.user) != str(current_user.id):
        raise HTTPException(status_code=403, detail="Not authorized")
    return order


@router.put("/{order_id}/status", dependencies=[Depends(admin_only)])
async def update_order_status(order_id: str, body: UpdateStatusIn):
    order = await Order.get(order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    if not order.can_transition_to(body.order_status):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot move from {order.order_status} to {body.order_status}",
        )
    order.order_status = body.order_status
    order.updated_at = datetime.now(timezone.utc)
    if body.order_status == "Delivered":
        order.delivered_at = datetime.now(timezone.utc)
    await order.save()
    return order


@router.get("", dependencies=[Depends(admin_only)])
async def get_all_orders():
    return await Order.find_all().sort([("created_at", -1)]).to_list()
