# Promo code at checkout

As a shopper I want to apply a promo code at checkout so that my order total reflects the discount before I pay.

## Rules

- Code `SAVE10` takes 10% off the item subtotal. Round the discount half up to cents.
- Tax stays 8% and is calculated on the discounted subtotal, then rounded half up to cents.
- An unknown code shows "Promo code is not valid" and does not change the total.
- Only one code can be applied. A second code is rejected and the first discount stays.
- Clearing the code restores the original subtotal, tax, and total.
- An empty code shows "Enter a promo code" and does not change the total.

## Worked example

The Sauce Labs Backpack is $29.99.

- `SAVE10` discount: 10% of 2999 cents is 299.9, which rounds to 300 cents ($3.00).
- Discounted subtotal: $26.99.
- Tax: 8% of 2699 cents is 215.92, which rounds to 216 cents ($2.16).
- Total: $29.15.
- With no code, tax is $2.40 and the total is $32.39.
