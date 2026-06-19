from typing import Optional, List, Dict
from beanie import Document, PydanticObjectId
from pydantic import BaseModel, Field
import pymongo
from datetime import datetime, timezone

CATEGORIES = ["Electronics", "Fashion", "Home & Kitchen", "Sports", "Books", "Beauty", "Toys"]

class ProductImage(BaseModel):
    url: str
    alt: str = ""

class Review(BaseModel):
    user: PydanticObjectId
    name: str
    rating: int = Field(ge=1, le=5)
    comment: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Product(Document):
    name: str
    slug: str
    description: str
    price: float = Field(ge=0)
    original_price: Optional[float] = None
    discount: float = Field(default=0, ge=0, le=100)
    category: str
    brand: str
    images: List[ProductImage] = []
    count_in_stock: int = Field(default=0, ge=0)
    sku: Optional[str] = None
    tags: List[str] = []
    specs: Dict[str, str] = {}
    reviews: List[Review] = []
    rating: float = Field(default=0, ge=0, le=5)
    num_reviews: int = 0
    num_sold: int = 0
    badge: str = ""
    is_featured: bool = False
    is_active: bool = True
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    class Settings:
        name = "products"
        indexes = [
            pymongo.IndexModel([("slug", pymongo.ASCENDING)], unique=True),
            pymongo.IndexModel([("category", pymongo.ASCENDING), ("price", pymongo.ASCENDING)]),
            pymongo.IndexModel(
                [("name", pymongo.TEXT), ("description", pymongo.TEXT), ("brand", pymongo.TEXT)]
            ),
        ]
