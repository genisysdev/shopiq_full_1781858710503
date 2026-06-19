from typing import Optional, List
from beanie import Document, PydanticObjectId
from pydantic import BaseModel, EmailStr, Field
import pymongo

class Address(BaseModel):
    street: str = ""
    city: str = ""
    state: str = ""
    pincode: str = ""
    country: str = "India"

class User(Document):
    name: str
    email: EmailStr
    password: str
    role: str = "customer"
    phone: str = ""
    address: Address = Field(default_factory=Address)
    wishlist: List[PydanticObjectId] = []
    is_active: bool = True

    class Settings:
        name = "users"
        indexes = [
            pymongo.IndexModel([("email", pymongo.ASCENDING)], unique=True),
        ]

    def safe_dict(self) -> dict:
        return {
            "id": str(self.id),
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "phone": self.phone,
            "address": {
                "street": self.address.street,
                "city": self.address.city,
                "state": self.address.state,
                "pincode": self.address.pincode,
                "country": self.address.country,
            },
            "wishlist": [str(w) for w in self.wishlist],
            "is_active": self.is_active,
        }
