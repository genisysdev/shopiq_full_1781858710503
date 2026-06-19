from motor.motor_asyncio import AsyncIOMotorClient
from beanie import init_beanie
from app.core.config import settings

async def init_db():
    from app.models.user import User
    from app.models.product import Product
    from app.models.order import Order
    from app.models.cart import Cart
    from app.models.coupon import Coupon

    client = AsyncIOMotorClient(settings.MONGO_URI)
    db = client.get_database("shopiq")
    await init_beanie(
        database=db,
        document_models=[User, Product, Order, Cart, Coupon],
    )
    print("✅  MongoDB connected")
