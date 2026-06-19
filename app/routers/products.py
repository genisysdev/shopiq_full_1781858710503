from fastapi import APIRouter, HTTPException, Query, Depends
from typing import Optional, List, Dict
from pydantic import BaseModel, Field
from slugify import slugify
from datetime import datetime, timezone
from app.models.product import Product, ProductImage, Review
from app.core.deps import get_current_user, admin_only

router = APIRouter(prefix="/api/products", tags=["products"])

SORT_MAP = {
    "popular":    [("num_sold", -1)],
    "newest":     [("created_at", -1)],
    "price_asc":  [("price", 1)],
    "price_desc": [("price", -1)],
    "rating":     [("rating", -1)],
    "discount":   [("discount", -1)],
}

# ── Schemas ──────────────────────────────────────────────────────────────────

class ReviewIn(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str

class ProductIn(BaseModel):
    name: str
    description: str
    price: float
    original_price: Optional[float] = None
    category: str
    brand: str
    images: List[Dict[str, str]] = []
    count_in_stock: int = 0
    sku: Optional[str] = None
    tags: List[str] = []
    specs: Dict[str, str] = {}
    badge: str = ""
    is_featured: bool = False

# ── Routes ──────────────────────────────────────────────────────────────────

@router.get("")
async def get_products(
    page: int = Query(1, ge=1),
    limit: int = Query(12, ge=1, le=50),
    category: Optional[str] = None,
    brand: Optional[str] = None,
    is_featured: Optional[bool] = None,
    min_price: Optional[float] = None,
    max_price: Optional[float] = None,
    min_rating: Optional[float] = None,
    in_stock: Optional[bool] = None,
    search: Optional[str] = None,
    sort: str = "popular",
):
    query: Dict = {"is_active": True}
    if category:   query["category"] = category
    if brand:      query["brand"] = brand
    if is_featured is not None: query["is_featured"] = is_featured
    if min_price is not None or max_price is not None:
        query["price"] = {}
        if min_price: query["price"]["$gte"] = min_price
        if max_price: query["price"]["$lte"] = max_price
    if min_rating: query["rating"] = {"$gte": min_rating}
    if in_stock:   query["count_in_stock"] = {"$gt": 0}
    if search:     query["$text"] = {"$search": search}

    sort_spec = SORT_MAP.get(sort, SORT_MAP["popular"])
    skip = (page - 1) * limit

    products = await Product.find(query).sort(sort_spec).skip(skip).limit(limit).to_list()
    total = await Product.find(query).count()
    return {
        "products": products,
        "page": page,
        "pages": -(-total // limit),
        "total": total,
    }


@router.get("/categories")
async def get_categories():
    pipeline = [
        {"$match": {"is_active": True}},
        {"$group": {"_id": "$category", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]
    return await Product.aggregate(pipeline).to_list()


@router.get("/{slug}")
async def get_product(slug: str):
    product = await Product.find_one({"slug": slug, "is_active": True})
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product


@router.post("", status_code=201, dependencies=[Depends(admin_only)])
async def create_product(body: ProductIn):
    slug = slugify(body.name)
    if await Product.find_one({"slug": slug}):
        slug = f"{slug}-{int(datetime.now(timezone.utc).timestamp())}"
    images = [ProductImage(url=i["url"], alt=i.get("alt", "")) for i in body.images]
    data = body.model_dump(exclude={"images"})
    product = Product(slug=slug, images=images, **data)
    if product.original_price and product.original_price > product.price:
        product.discount = round(
            ((product.original_price - product.price) / product.original_price) * 100
        )
    await product.insert()
    return product


@router.put("/{product_id}", dependencies=[Depends(admin_only)])
async def update_product(product_id: str, body: ProductIn):
    product = await Product.get(product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    data = body.model_dump(exclude_unset=True)
    if "name" in data:
        data["slug"] = slugify(data["name"])
    for key, val in data.items():
        setattr(product, key, val)
    product.updated_at = datetime.now(timezone.utc)
    await product.save()
    return product


@router.delete("/{product_id}", dependencies=[Depends(admin_only)])
async def delete_product(product_id: str):
    product = await Product.get(product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    product.is_active = False
    await product.save()
    return {"message": "Product removed"}


@router.post("/{product_id}/reviews", status_code=201)
async def add_review(
    product_id: str,
    body: ReviewIn,
    current_user=Depends(get_current_user),
):
    product = await Product.get(product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    if any(str(r.user) == str(current_user.id) for r in product.reviews):
        raise HTTPException(status_code=400, detail="Already reviewed")
    product.reviews.append(
        Review(user=current_user.id, name=current_user.name,
               rating=body.rating, comment=body.comment)
    )
    product.num_reviews = len(product.reviews)
    product.rating = round(
        sum(r.rating for r in product.reviews) / product.num_reviews, 1
    )
    product.updated_at = datetime.now(timezone.utc)
    await product.save()
    return {"message": "Review added"}
