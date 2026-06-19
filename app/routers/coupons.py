from fastapi import APIRouter, HTTPException, Depends
from typing import Optional
from pydantic import BaseModel
from datetime import datetime, timezone
from app.models.coupon import Coupon
from app.core.deps import admin_only

router = APIRouter(prefix="/api/coupons", tags=["coupons"])

class ApplyCouponIn(BaseModel):
    code: str
    cart_total: float

class CouponIn(BaseModel):
    code: str
    description: str = ""
    type: str
    value: float
    min_order_amount: float = 0
    max_discount_amount: Optional[float] = None
    usage_limit: Optional[int] = None
    expires_at: datetime
    is_active: bool = True


@router.post("/apply")
async def apply_coupon(body: ApplyCouponIn):
    coupon = await Coupon.find_one({
        "code": body.code.upper(),
        "is_active": True,
        "expires_at": {"$gt": datetime.now(timezone.utc)},
    })
    if not coupon:
        raise HTTPException(status_code=400, detail="Invalid or expired coupon")
    if coupon.usage_limit and coupon.used_count >= coupon.usage_limit:
        raise HTTPException(status_code=400, detail="Usage limit reached")
    if body.cart_total < coupon.min_order_amount:
        raise HTTPException(
            status_code=400,
            detail=f"Minimum order ₹{int(coupon.min_order_amount):,} required",
        )
    if coupon.type == "percentage":
        discount = round((body.cart_total * coupon.value) / 100, 2)
        if coupon.max_discount_amount:
            discount = min(discount, coupon.max_discount_amount)
    else:
        discount = min(coupon.value, body.cart_total)

    return {
        "code": coupon.code,
        "description": coupon.description,
        "type": coupon.type,
        "value": coupon.value,
        "discount_amount": discount,
    }


@router.get("", dependencies=[Depends(admin_only)])
async def get_coupons():
    return await Coupon.find_all().sort([("created_at", -1)]).to_list()


@router.post("", status_code=201, dependencies=[Depends(admin_only)])
async def create_coupon(body: CouponIn):
    data = body.model_dump()
    data["code"] = data["code"].upper()
    coupon = Coupon(**data)
    await coupon.insert()
    return coupon


@router.put("/{coupon_id}/toggle", dependencies=[Depends(admin_only)])
async def toggle_coupon(coupon_id: str):
    coupon = await Coupon.get(coupon_id)
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    coupon.is_active = not coupon.is_active
    await coupon.save()
    return coupon


@router.delete("/{coupon_id}", dependencies=[Depends(admin_only)])
async def delete_coupon(coupon_id: str):
    coupon = await Coupon.get(coupon_id)
    if not coupon:
        raise HTTPException(status_code=404, detail="Coupon not found")
    await coupon.delete()
    return {"message": "Deleted"}
