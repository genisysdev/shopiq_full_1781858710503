TAX_RATE = 0.18
FREE_SHIPPING_ABOVE = 499
SHIPPING_FEE = 40

def calc_prices(items: list, coupon=None) -> dict:
    subtotal = sum(i["price"] * i["quantity"] for i in items)
    shipping_price = 0 if subtotal >= FREE_SHIPPING_ABOVE else SHIPPING_FEE
    tax_price = round(subtotal * TAX_RATE, 2)

    discount_amount = 0.0
    if coupon:
        if coupon.type == "percentage":
            discount_amount = round((subtotal * coupon.value) / 100, 2)
            if coupon.max_discount_amount:
                discount_amount = min(discount_amount, coupon.max_discount_amount)
        else:
            discount_amount = min(float(coupon.value), subtotal)

    total_price = round(subtotal + shipping_price + tax_price - discount_amount, 2)
    return {
        "subtotal": subtotal,
        "shipping_price": shipping_price,
        "tax_price": tax_price,
        "discount_amount": discount_amount,
        "total_price": total_price,
    }
