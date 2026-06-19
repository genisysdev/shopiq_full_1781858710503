from fastapi import APIRouter, HTTPException, Depends
from typing import Optional
from pydantic import BaseModel
from app.models.user import User
from app.models.product import Product
from app.models.order import Order
from app.core.deps import admin_only

router = APIRouter(prefix="/api/admin", tags=["admin"])

class UpdateUserIn(BaseModel):
    name: Optional[str] = None
    role: Optional[str] = None
    is_active: Optional[bool] = None


@router.get("/dashboard", dependencies=[Depends(admin_only)])
async def dashboard():
    total_users    = await User.count()
    total_products = await Product.find({"is_active": True}).count()
    total_orders   = await Order.count()

    rev = await Order.aggregate(
        [{"$group": {"_id": None, "total": {"$sum": "$total_price"}}}]
    ).to_list()
    total_revenue = rev[0]["total"] if rev else 0

    recent_orders = await Order.find_all().sort([("created_at", -1)]).limit(5).to_list()
    low_stock     = await Product.find(
        {"count_in_stock": {"$lte": 5}, "is_active": True}
    ).to_list()

    return {
        "stats": {
            "total_users": total_users,
            "total_products": total_products,
            "total_orders": total_orders,
            "total_revenue": round(total_revenue, 2),
        },
        "recent_orders": recent_orders,
        "low_stock_products": low_stock,
    }


@router.get("/users", dependencies=[Depends(admin_only)])
async def get_users():
    users = await User.find_all().sort([("created_at", -1)]).to_list()
    return [u.safe_dict() for u in users]


@router.put("/users/{user_id}", dependencies=[Depends(admin_only)])
async def update_user(user_id: str, body: UpdateUserIn):
    user = await User.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if body.name is not None:      user.name = body.name
    if body.role is not None:      user.role = body.role
    if body.is_active is not None: user.is_active = body.is_active
    await user.save()
    return user.safe_dict()


@router.delete("/users/{user_id}", dependencies=[Depends(admin_only)])
async def deactivate_user(user_id: str):
    user = await User.get(user_id)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    user.is_active = False
    await user.save()
    return {"message": "User deactivated"}
