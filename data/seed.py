"""
ShopIQ Seed Script — Python 3.13 compatible
  python data/seed.py            → insert all data
  python data/seed.py --destroy  → wipe all data
"""
import asyncio
import sys
import os
from pathlib import Path
from datetime import datetime, timezone
from dotenv import load_dotenv

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

load_dotenv()
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017/shopiq")

USERS = [
    {"name":"Admin User",   "email":"admin@shopiq.com",  "password":"Admin@1234","role":"admin",    "phone":"+91 9900000001","address":{"street":"1 Tech Park","city":"Bengaluru","state":"Karnataka","pincode":"560001","country":"India"}},
    {"name":"Priya Sharma", "email":"priya@example.com", "password":"User@1234", "role":"customer", "phone":"+91 9876543210","address":{"street":"42 MG Road",  "city":"Bengaluru","state":"Karnataka","pincode":"560001","country":"India"}},
    {"name":"Rahul Verma",  "email":"rahul@example.com", "password":"User@1234", "role":"customer", "phone":"+91 9123456789","address":{"street":"15 Park St",  "city":"Mumbai",   "state":"Maharashtra","pincode":"400001","country":"India"}},
]

PRODUCTS = [
    {"name":"iPhone 15 Pro Max","slug":"iphone-15-pro-max","description":"A17 Pro chip, titanium design, 48MP camera system, Action button and USB-C.","price":134900,"original_price":149900,"category":"Electronics","brand":"Apple","images":[{"url":"https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=600","alt":"iPhone 15 Pro Max"}],"count_in_stock":45,"sku":"APL-IP15PM-256","badge":"Best Seller","is_featured":True,"rating":4.8,"num_reviews":2847,"num_sold":15420,"tags":["bestseller","featured"],"specs":{"Display":"6.7\" Super Retina XDR","Chip":"A17 Pro","Camera":"48MP Main","Battery":"4422 mAh","Storage":"256GB"}},
    {"name":"Samsung Galaxy S24 Ultra","slug":"samsung-galaxy-s24-ultra","description":"Built-in S Pen, 200MP camera, Snapdragon 8 Gen 3 for unmatched performance.","price":129999,"original_price":139999,"category":"Electronics","brand":"Samsung","images":[{"url":"https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=600","alt":"Galaxy S24 Ultra"}],"count_in_stock":32,"sku":"SAM-S24U-512","badge":"New Arrival","is_featured":True,"rating":4.7,"num_reviews":1923,"num_sold":9870,"tags":["featured","new"],"specs":{"Display":"6.8\" Dynamic AMOLED 2X","Chip":"Snapdragon 8 Gen 3","Camera":"200MP","Battery":"5000 mAh"}},
    {"name":"Sony WH-1000XM5 Headphones","slug":"sony-wh-1000xm5","description":"Industry-leading noise cancellation, 30-hour battery, AI noise cancellation.","price":24990,"original_price":34990,"category":"Electronics","brand":"Sony","images":[{"url":"https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600","alt":"Sony WH-1000XM5"}],"count_in_stock":120,"sku":"SONY-WH1000XM5","badge":"29% Off","is_featured":False,"rating":4.9,"num_reviews":5621,"num_sold":28900,"tags":["bestseller","deal"],"specs":{"Type":"Over-ear","Battery":"30 hours","Bluetooth":"5.2","Weight":"250g"}},
    {"name":"MacBook Pro 14 M3 Pro","slug":"macbook-pro-14-m3-pro","description":"M3 Pro chip, 18-core GPU, up to 22 hours battery. Liquid Retina XDR display.","price":198900,"original_price":219900,"category":"Electronics","brand":"Apple","images":[{"url":"https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600","alt":"MacBook Pro 14"}],"count_in_stock":18,"sku":"APL-MBP14-M3P","badge":"Premium","is_featured":True,"rating":4.9,"num_reviews":1204,"num_sold":6780,"tags":["featured","premium"],"specs":{"Chip":"Apple M3 Pro","RAM":"18GB","Storage":"512GB SSD","Battery":"22 hours"}},
    {"name":"Nike Air Jordan 1 Retro","slug":"nike-air-jordan-1-retro","description":"Iconic Air Jordan 1 in classic colorway. Premium tumbled leather with Air-Sole.","price":10995,"original_price":12995,"category":"Fashion","brand":"Nike","images":[{"url":"https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=600","alt":"Air Jordan 1"}],"count_in_stock":0,"sku":"NIKE-AJ1-RETRO","badge":"Out of Stock","is_featured":False,"rating":4.6,"num_reviews":3892,"num_sold":42100,"tags":["bestseller"],"specs":{"Material":"Premium Leather","Sole":"Rubber","Style":"High Top"}},
    {"name":"Levis 511 Slim Fit Jeans","slug":"levis-511-slim-fit-jeans","description":"Slim fit stretch denim jeans for all-day comfort.","price":2999,"original_price":4999,"category":"Fashion","brand":"Levis","images":[{"url":"https://images.unsplash.com/photo-1542272604-787c3835535d?w=600","alt":"Levis 511"}],"count_in_stock":350,"sku":"LEVIS-511-32","badge":"40% Off","is_featured":False,"rating":4.4,"num_reviews":8910,"num_sold":67000,"tags":["deal"],"specs":{"Fit":"Slim","Fabric":"99% Cotton, 1% Elastane"}},
    {"name":"Instant Pot Duo 7-in-1","slug":"instant-pot-duo-7-in-1","description":"7-in-1 pressure cooker. Cook up to 70% faster than traditional methods.","price":6999,"original_price":9999,"category":"Home & Kitchen","brand":"Instant Pot","images":[{"url":"https://images.unsplash.com/photo-1585515320310-259814833e62?w=600","alt":"Instant Pot"}],"count_in_stock":80,"sku":"INST-POT-6QT","badge":"30% Off","is_featured":True,"rating":4.5,"num_reviews":12841,"num_sold":45600,"tags":["bestseller","deal"],"specs":{"Capacity":"6 Quart","Functions":"7-in-1","Wattage":"1000W"}},
    {"name":"Dyson V15 Detect Vacuum","slug":"dyson-v15-detect","description":"Laser reveals microscopic dust. Piezo sensor adjusts suction automatically.","price":52900,"original_price":62900,"category":"Home & Kitchen","brand":"Dyson","images":[{"url":"https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=600","alt":"Dyson V15"}],"count_in_stock":20,"sku":"DYSON-V15","badge":"","is_featured":True,"rating":4.7,"num_reviews":2345,"num_sold":8900,"tags":["premium"],"specs":{"Suction":"230 AW","Battery":"60 min","Filter":"HEPA"}},
    {"name":"Fitbit Charge 6","slug":"fitbit-charge-6","description":"Built-in GPS, heart rate, sleep tracking and 7-day battery.","price":13999,"original_price":17999,"category":"Sports","brand":"Fitbit","images":[{"url":"https://images.unsplash.com/photo-1575311373937-040b8e1fd5b6?w=600","alt":"Fitbit Charge 6"}],"count_in_stock":55,"sku":"FITBIT-CH6","badge":"","is_featured":True,"rating":4.4,"num_reviews":765,"num_sold":1560,"tags":["fitness"],"specs":{"Display":"AMOLED","GPS":"Built-in","Battery":"7 days"}},
    {"name":"Atomic Habits","slug":"atomic-habits","description":"Proven framework for improving every day by James Clear.","price":399,"original_price":799,"category":"Books","brand":"Penguin","images":[{"url":"https://images.unsplash.com/photo-1544947950-fa07a98d237f?w=600","alt":"Atomic Habits"}],"count_in_stock":500,"sku":"BOOK-ATOMIC","badge":"50% Off","is_featured":False,"rating":4.8,"num_reviews":12456,"num_sold":24000,"tags":["bestseller","deal"],"specs":{"Author":"James Clear","Pages":"320","Language":"English"}},
    {"name":"Philips Air Fryer HD9252","slug":"philips-air-fryer-hd9252","description":"Fry, bake, grill and roast with up to 90% less fat.","price":8999,"original_price":12999,"category":"Home & Kitchen","brand":"Philips","images":[{"url":"https://images.unsplash.com/photo-1585515320310-259814833e62?w=600","alt":"Philips Air Fryer"}],"count_in_stock":65,"sku":"PHILIPS-AF9252","badge":"Hot Deal","is_featured":False,"rating":4.4,"num_reviews":1234,"num_sold":2800,"tags":["deal"],"specs":{"Capacity":"4.1L","Power":"1400W","Temperature":"80-200C"}},
    {"name":"Bose QuietComfort 45","slug":"bose-quietcomfort-45","description":"World-class noise cancellation with 24-hour battery life.","price":29900,"original_price":39900,"category":"Electronics","brand":"Bose","images":[{"url":"https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600","alt":"Bose QC45"}],"count_in_stock":35,"sku":"BOSE-QC45","badge":"25% Off","is_featured":True,"rating":4.7,"num_reviews":543,"num_sold":1100,"tags":["deal","premium"],"specs":{"Type":"Over-ear","Battery":"24 hours","Connectivity":"Bluetooth 5.1"}},
]

COUPONS = [
    {"code":"WELCOME10","description":"10% off on your first order. Max discount Rs.200.","type":"percentage","value":10,"min_order_amount":500,"max_discount_amount":200,"is_active":True,"expires_at":datetime(2099,12,31,tzinfo=timezone.utc)},
    {"code":"FLAT200","description":"Flat Rs.200 off on orders above Rs.1000.","type":"fixed","value":200,"min_order_amount":1000,"max_discount_amount":200,"is_active":True,"expires_at":datetime(2099,12,31,tzinfo=timezone.utc)},
    {"code":"SAVE500","description":"Save Rs.500 on orders above Rs.3000.","type":"fixed","value":500,"min_order_amount":3000,"max_discount_amount":500,"is_active":True,"expires_at":datetime(2099,12,31,tzinfo=timezone.utc)},
    {"code":"TECH15","description":"15% off on electronics. Min order Rs.5000.","type":"percentage","value":15,"min_order_amount":5000,"max_discount_amount":1500,"is_active":True,"expires_at":datetime(2099,12,31,tzinfo=timezone.utc)},
    {"code":"FASHION20","description":"20% off on fashion. Max discount Rs.800.","type":"percentage","value":20,"min_order_amount":2000,"max_discount_amount":800,"is_active":True,"expires_at":datetime(2099,12,31,tzinfo=timezone.utc)},
    {"code":"NEWUSER","description":"Rs.300 off for new users.","type":"fixed","value":300,"min_order_amount":800,"max_discount_amount":300,"is_active":True,"expires_at":datetime(2099,12,31,tzinfo=timezone.utc)},
]

async def run():
    from passlib.context import CryptContext
    from motor.motor_asyncio import AsyncIOMotorClient
    from beanie import init_beanie

    pwd = CryptContext(schemes=["bcrypt"], deprecated="auto")
    client = AsyncIOMotorClient(MONGO_URI)
    db = client.get_database("shopiq")

    from app.models.user import User, Address
    from app.models.product import Product, ProductImage
    from app.models.coupon import Coupon
    from app.models.order import Order
    from app.models.cart import Cart

    await init_beanie(
        database=db,
        document_models=[User, Product, Coupon, Order, Cart],
    )

    if "--destroy" in sys.argv:
        await db.users.drop()
        await db.products.drop()
        await db.coupons.drop()
        await db.orders.drop()
        await db.carts.drop()
        print("All collections wiped")
        return

    # Users
    u_count = 0
    for u in USERS:
        if not await db.users.find_one({"email": u["email"]}):
            user = User(
                name=u["name"], email=u["email"],
                password=pwd.hash(u["password"]),
                role=u["role"], phone=u["phone"],
                address=Address(**u["address"]),
            )
            await user.insert()
            u_count += 1
    print(f"Users seeded: {u_count}")

    # Products
    p_count = 0
    for p in PRODUCTS:
        if not await db.products.find_one({"slug": p["slug"]}):
            imgs = [ProductImage(url=i["url"], alt=i.get("alt", "")) for i in p.pop("images", [])]
            prod = Product(images=imgs, **p)
            await prod.insert()
            p_count += 1
    print(f"Products seeded: {p_count}")

    # Coupons
    c_count = 0
    for c in COUPONS:
        if not await db.coupons.find_one({"code": c["code"]}):
            await Coupon(**c).insert()
            c_count += 1
    print(f"Coupons seeded: {c_count}")

    print("\nSeed complete!")
    print("  Admin:    admin@shopiq.com  /  Admin@1234")
    print("  Customer: priya@example.com /  User@1234")

asyncio.run(run())
