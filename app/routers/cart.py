from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from app.models.cart import Cart, CartItem
from app.models.product import Product
from app.core.deps import get_current_user

router = APIRouter(prefix="/api/cart", tags=["cart"])

EMPTY_CART = {"items": [], "coupon_code": None, "discount_amount": 0}

# ── Helper ──────────────────────────────────────────────────────────────────

async def populate_cart(cart: Cart) -> dict:
    items_out = []
    for item in cart.items:
        p = await Product.get(item.product)
        if p:
            items_out.append({
                "product": {
                    "id": str(p.id),
                    "name": p.name,
                    "slug": p.slug,
                    "image": p.images[0].url if p.images else "",
                    "price": p.price,
                    "count_in_stock": p.count_in_stock,
                    "brand": p.brand,
                },
                "quantity": item.quantity,
                "price": item.price,
            })
    return {
        "id": str(cart.id),
        "items": items_out,
        "coupon_code": cart.coupon_code,
        "discount_amount": cart.discount_amount,
    }

# ── Schemas ──────────────────────────────────────────────────────────────────

class AddToCartIn(BaseModel):
    product_id: str
    quantity: int = 1

class UpdateItemIn(BaseModel):
    quantity: int

# ── Routes ──────────────────────────────────────────────────────────────────

@router.get("/mine")
async def get_my_cart(current_user=Depends(get_current_user)):
    cart = await Cart.find_one({"user": current_user.id})
    if not cart:
        return EMPTY_CART
    return await populate_cart(cart)


@router.post("/add", status_code=201)
async def add_to_cart(body: AddToCartIn, current_user=Depends(get_current_user)):
    product = await Product.get(body.product_id)
    if not product or not product.is_active:
        raise HTTPException(status_code=404, detail="Product not found")
    if product.count_in_stock < body.quantity:
        raise HTTPException(
            status_code=400,
            detail=f"Only {product.count_in_stock} units available"
        )
    cart = await Cart.find_one({"user": current_user.id})
    if not cart:
        cart = Cart(user=current_user.id, items=[])
    existing = next(
        (i for i in cart.items if str(i.product) == str(product.id)), None
    )
    if existing:
        new_qty = existing.quantity + body.quantity
        if new_qty > product.count_in_stock:
            raise HTTPException(status_code=400, detail="Exceeds available stock")
        existing.quantity = new_qty
        existing.price = product.price
    else:
        cart.items.append(
            CartItem(product=product.id, quantity=body.quantity, price=product.price)
        )
    await cart.save()
    return await populate_cart(cart)


@router.put("/{product_id}")
async def update_cart_item(
    product_id: str,
    body: UpdateItemIn,
    current_user=Depends(get_current_user),
):
    cart = await Cart.find_one({"user": current_user.id})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    item = next((i for i in cart.items if str(i.product) == product_id), None)
    if not item:
        raise HTTPException(status_code=404, detail="Item not in cart")
    if body.quantity <= 0:
        cart.items = [i for i in cart.items if str(i.product) != product_id]
    else:
        p = await Product.get(product_id)
        if body.quantity > p.count_in_stock:
            raise HTTPException(
                status_code=400, detail=f"Only {p.count_in_stock} available"
            )
        item.quantity = body.quantity
    await cart.save()
    return await populate_cart(cart)


@router.delete("/{product_id}")
async def remove_from_cart(product_id: str, current_user=Depends(get_current_user)):
    cart = await Cart.find_one({"user": current_user.id})
    if not cart:
        raise HTTPException(status_code=404, detail="Cart not found")
    cart.items = [i for i in cart.items if str(i.product) != product_id]
    await cart.save()
    return await populate_cart(cart)


@router.delete("")
async def clear_cart(current_user=Depends(get_current_user)):
    cart = await Cart.find_one({"user": current_user.id})
    if cart:
        await cart.delete()
    return {"message": "Cart cleared"}
