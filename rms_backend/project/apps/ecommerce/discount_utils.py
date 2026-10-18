"""
Discount utility functions for priority-based discount calculation.

Priority Order:
1. Product-specific discount (highest priority)
2. Category discount (checks both category and online_category)
3. App-wide/Global discount (lowest priority)
"""

from decimal import Decimal
from django.utils import timezone
from django.db.models import Q


import time

_ACTIVE_DISCOUNTS_CACHE = None
_ACTIVE_DISCOUNTS_CACHE_TIME = 0
CACHE_TTL = 30  # 30 seconds

def get_cached_active_discounts():
    global _ACTIVE_DISCOUNTS_CACHE, _ACTIVE_DISCOUNTS_CACHE_TIME
    now_ts = time.time()
    if _ACTIVE_DISCOUNTS_CACHE is not None and (now_ts - _ACTIVE_DISCOUNTS_CACHE_TIME < CACHE_TTL):
        return _ACTIVE_DISCOUNTS_CACHE

    from .models import Discount
    now = timezone.now()
    discounts = list(
        Discount.objects.filter(
            is_active=True,
            start_date__lte=now,
            end_date__gte=now
        ).prefetch_related('products', 'categories', 'online_categories').order_by('-value')
    )
    _ACTIVE_DISCOUNTS_CACHE = discounts
    _ACTIVE_DISCOUNTS_CACHE_TIME = now_ts
    return discounts

def invalidate_discount_cache():
    global _ACTIVE_DISCOUNTS_CACHE
    _ACTIVE_DISCOUNTS_CACHE = None


def get_applicable_discount(product):
    """
    Returns the best applicable discount for a product based on priority:
    1. Product-specific discount (PRODUCT type)
    2. Category discount (CATEGORY type - checks category and online_category)
    3. App-wide (global) discount (APP_WIDE type)
    
    Args:
        product: Product instance
        
    Returns:
        Discount object or None
    """
    if not product:
        return None

    active_discounts = get_cached_active_discounts()
    if not active_discounts:
        return None

    product_id = getattr(product, 'id', None)
    category_id = getattr(product, 'category_id', None)

    # Fast in-memory check for online category IDs
    online_cat_ids = set()
    if hasattr(product, '_prefetched_objects_cache') and 'online_categories' in product._prefetched_objects_cache:
        online_cat_ids = {c.id for c in product._prefetched_objects_cache['online_categories']}
    elif hasattr(product, 'online_categories'):
        try:
            online_cat_ids = {c.id for c in product.online_categories.all()}
        except Exception:
            pass

    # 1. Check for product-specific discount (highest priority)
    if product_id:
        for d in active_discounts:
            if d.discount_type == 'PRODUCT':
                # Fast check using prefetched products
                if any(p.id == product_id for p in d.products.all()):
                    return d

    # 2. Check for category discount
    for d in active_discounts:
        if d.discount_type == 'CATEGORY':
            if category_id and any(c.id == category_id for c in d.categories.all()):
                return d
            if online_cat_ids and any(oc.id in online_cat_ids for oc in d.online_categories.all()):
                return d

    # 3. Check for app-wide/global discount (lowest priority)
    for d in active_discounts:
        if d.discount_type == 'APP_WIDE':
            # Ensure it has no specific product or category constraints
            if not d.products.all() and not d.categories.all() and not d.online_categories.all():
                return d

    return None


def calculate_discounted_price(product, original_price=None):
    """
    Calculates the final price after applying the best applicable discount.
    
    Args:
        product: Product instance
        original_price: Optional override for original price (defaults to product.selling_price)
        
    Returns:
        dict with:
            - original_price: Decimal (the base price before discount)
            - discount_value: Decimal (percentage, e.g., 15.00 for 15%)
            - discount_amount: Decimal (actual amount discounted)
            - final_price: Decimal (price after discount)
            - discount_type: str or None ('PRODUCT', 'CATEGORY', 'APP_WIDE')
            - discount_name: str or None (name of the applied discount)
    """
    if original_price is None:
        original_price = product.selling_price
    
    original_price = Decimal(str(original_price))
    
    discount = get_applicable_discount(product)
    
    if discount:
        discount_value = Decimal(str(discount.value))
        discount_amount = (original_price * discount_value / Decimal('100')).quantize(Decimal('0.01'))
        final_price = (original_price - discount_amount).quantize(Decimal('0.01'))
        
        return {
            'original_price': float(original_price),
            'discount_value': float(discount_value),
            'discount_amount': float(discount_amount),
            'final_price': float(final_price),
            'discount_type': discount.discount_type,
            'discount_name': discount.name,
        }
    
    # No discount applies
    return {
        'original_price': float(original_price),
        'discount_value': 0,
        'discount_amount': 0,
        'final_price': float(original_price),
        'discount_type': None,
        'discount_name': None,
    }


def get_discount_info_for_serializer(product):
    """
    Convenience function to get discount info formatted for API responses.
    Returns None if no discount applies (to reduce JSON payload size).
    
    Args:
        product: Product instance
        
    Returns:
        dict with discount info or None if no discount
    """
    info = calculate_discounted_price(product)
    
    # Only return info if there's actually a discount
    if info['discount_type'] is not None:
        return info
    
    return None
