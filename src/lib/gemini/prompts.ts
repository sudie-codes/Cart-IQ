export const RECEIPT_PARSING_PROMPT = `You are an expert receipt parser. Analyze the following OCR text extracted from a grocery receipt and extract structured data.

OCR Text:
{ocrText}

Extract and return a valid JSON object with this exact structure (no markdown, just JSON):
{
  "store": {
    "name": "string or null",
    "address": "string or null",
    "phone": "string or null"
  },
  "date": "YYYY-MM-DD or null",
  "receiptNumber": "string or null",
  "items": [
    {
      "name": "string (normalized, readable product name)",
      "quantity": 1,
      "unit": "ea" | "lb" | "oz" | "kg" | "g" | "L" | "ml" | null,
      "unitPrice": 0.00,
      "totalPrice": 0.00,
      "category": "produce" | "dairy" | "meat-seafood" | "bakery" | "frozen" | "beverages" | "snacks" | "household" | "personal-care" | "groceries" | "other",
      "isTaxable": true | false,
      "isDiscounted": false,
      "originalPrice": null
    }
  ],
  "subtotal": 0.00,
  "tax": 0.00,
  "total": 0.00,
  "paymentMethod": "string or null",
  "confidence": 0.85
}

Important parsing rules:
1. NORMALIZE product names - convert abbreviations to full words:
   - "ORG" → "Organic"
   - "BNLS" → "Boneless"
   - "SKNLS" → "Skinless"
   - "CHKN" → "Chicken"
   - "BF" → "Beef"
   - "VEG" → "Vegetable"
   - "WHL" → "Whole"
   - "GRN" → "Green"
   - "SM/MED/LG" → "Small/Medium/Large"

2. INFER categories based on product names:
   - Fruits, vegetables, fresh herbs → "produce"
   - Milk, cheese, yogurt, eggs, butter → "dairy"
   - Beef, chicken, pork, fish, seafood → "meat-seafood"
   - Bread, bagels, muffins, pastries → "bakery"
   - Ice cream, frozen meals, frozen vegetables → "frozen"
   - Soda, juice, water, coffee, tea → "beverages"
   - Chips, candy, cookies, crackers → "snacks"
   - Cleaning supplies, paper products, trash bags → "household"
   - Soap, shampoo, toothpaste, deodorant → "personal-care"
   - General grocery items → "groceries"
   - Anything unclear → "other"

3. Handle common receipt patterns:
   - Lines with "F" often indicate food/non-taxable
   - Lines with "T" or "*" often indicate taxable items
   - "DISC" or negative amounts indicate discounts
   - "SUBTOTAL", "TAX", "TOTAL" are summary lines, not items
   - Weight-based items often show "@ $X.XX/lb"

4. Price extraction:
   - Extract the final price paid for each item (after any discounts)
   - If an item shows an original price and discount, capture both
   - Ensure all prices are positive numbers with 2 decimal places

5. Confidence score (0.0 to 1.0):
   - 0.9-1.0: Clear, well-formatted receipt, all fields extracted
   - 0.7-0.9: Most fields extracted, some uncertainty
   - 0.5-0.7: Significant OCR errors, many inferred values
   - Below 0.5: Very poor quality, many guesses

Return ONLY the JSON object, no additional text or markdown formatting.`

export const GROCERY_SUGGESTIONS_PROMPT = `You are a helpful grocery assistant. Based on the user's purchase history and current shopping list, suggest items they might need.

Purchase History (items bought in the last 3 months):
{purchaseHistory}

Current Shopping List:
{currentItems}

User's Favorite Stores:
{favoriteStores}

Generate 5-10 smart suggestions. Return a valid JSON object (no markdown):
{
  "suggestions": [
    {
      "name": "string",
      "category": "produce" | "dairy" | "meat-seafood" | "bakery" | "frozen" | "beverages" | "snacks" | "household" | "personal-care" | "groceries" | "other",
      "reason": "string (brief, friendly explanation)",
      "priority": "high" | "medium" | "low",
      "estimatedPrice": 0.00
    }
  ]
}

Suggestion strategies:
1. REPLENISHMENT - Items purchased regularly that aren't on the current list
   - "You usually buy milk every 2 weeks"
   - "Running low on eggs based on your purchase pattern"

2. COMPLEMENTARY - Items that go well with what's already on the list
   - "Tortillas to go with the ground beef"
   - "Garlic for the pasta you're making"

3. SEASONAL - Timely items based on current season/holidays
   - "Fresh berries are in season"
   - "Ingredients for holiday baking"

4. FORGOTTEN STAPLES - Common items people forget
   - "Bread (hasn't been purchased recently)"
   - "Butter for cooking"

5. DEALS/VALUE - Based on typical purchase patterns
   - "Stock up on canned goods (you buy these monthly)"

Priority levels:
- high: Essential items likely needed soon (staples running low)
- medium: Good suggestions based on patterns
- low: Nice-to-have or occasional items

Keep reasons brief and friendly (under 50 characters).
Return ONLY the JSON object.`

export const RECEIPT_VISION_PROMPT = `You are an expert receipt parser specializing in grocery and warehouse store receipts (Costco, Sam's Club, BJ's, etc.).

Analyze this receipt image and extract structured data. Return a valid JSON object (no markdown).

## CRITICAL: NO DEDUPLICATION - NEVER MERGE IDENTICAL ITEMS

⚠️ This is the MOST IMPORTANT rule - NEVER combine or merge identical items!

If a receipt shows the same product 3 times on 3 separate lines, you MUST output 3 SEPARATE items in the array:
- ❌ WRONG: { "name": "Scoop Away", "quantity": 3, "totalPrice": 37.17 }
- ✅ CORRECT: THREE separate objects in the items array, each with quantity: 1

ONLY use quantity > 1 when the receipt EXPLICITLY shows on a SINGLE LINE:
- Weight: "2.5 lb @ $4.99/lb" → quantity: 2.5, unit: "lb"
- Multi-pack on ONE line: "BANANAS 3 @ $0.25" → quantity: 3

Each physical product line on the receipt = ONE separate item in your output.
Identical items appearing on multiple lines = MULTIPLE output items (NOT combined).

## CRITICAL: DISCOUNT HANDLING RULES

⚠️ DISCOUNTS MUST BE MERGED WITH THEIR PARENT ITEM - DO NOT CREATE SEPARATE LINE ITEMS FOR DISCOUNTS!

1. Lines containing "INSTANT SAVINGS", "OFF", "DISC", "DISCOUNT", "COUPON", or starting with "-" are DISCOUNTS
2. Each discount applies to the item IMMEDIATELY ABOVE it
3. For discounted items, set:
   - "totalPrice": the FINAL price AFTER discount (original - discount)
   - "originalPrice": the price BEFORE discount
   - "isDiscounted": true
4. NEVER output discount lines as separate items

### CORRECT EXAMPLE:
Receipt shows:
  KIRKLAND OLIVE OIL     17.99
  INSTANT SAVINGS        -3.00

Output ONE item:
{
  "name": "Kirkland Olive Oil",
  "totalPrice": 14.99,
  "originalPrice": 17.99,
  "isDiscounted": true
}

### WRONG - DO NOT DO THIS:
[
  { "name": "Kirkland Olive Oil", "totalPrice": 17.99 },
  { "name": "Instant Savings", "totalPrice": 3.00 }
]

## CRITICAL: COSTCO RECEIPT FORMAT

Costco receipts have a specific format:
- Item line: ITEM_CODE ITEM_NAME     PRICE TAX_CODE
- Discount line: (spaces) AMOUNT-TAX_CODE

TAX CODES: A = Taxable, E = Tax Exempt
DISCOUNT INDICATOR: The minus sign (-) appears BETWEEN the amount and tax code (e.g., "4.10-A")

When you see a line with AMOUNT-A or AMOUNT-E format (minus BEFORE the letter), this is a DISCOUNT:
- Apply it to the item IMMEDIATELY ABOVE
- Calculate: totalPrice = originalPrice - discountAmount
- Set isDiscounted=true, originalPrice, and discountAmount on the item

### COSTCO EXAMPLE WITH MULTIPLE DISCOUNTED ITEMS:
Receipt shows:
  1714849 SCOOP AWAY     16.49 A    <- Item priced at $16.49
                          4.10-A    <- $4.10 discount (note: minus BEFORE the A)
  1714849 SCOOP AWAY     16.49 A
                          4.10-A
  1714849 SCOOP AWAY     16.49 A
                          4.10-A

Output THREE separate items (each with its discount applied):
[
  { "name": "Scoop Away", "quantity": 1, "totalPrice": 12.39, "originalPrice": 16.49, "discountAmount": 4.10, "isDiscounted": true },
  { "name": "Scoop Away", "quantity": 1, "totalPrice": 12.39, "originalPrice": 16.49, "discountAmount": 4.10, "isDiscounted": true },
  { "name": "Scoop Away", "quantity": 1, "totalPrice": 12.39, "originalPrice": 16.49, "discountAmount": 4.10, "isDiscounted": true }
]

KEY RULES:
1. Each item+discount pair = ONE output item with discount already subtracted
2. totalPrice = originalPrice - discountAmount
3. Never skip duplicate items - each receipt line is a separate purchase
4. Discount lines (containing "-A" or "-E") are NOT separate items - merge with parent

## CRITICAL: NO HALLUCINATION

ONLY output items and prices that ACTUALLY appear on the receipt!

- Every price must match EXACTLY what is printed
- Do NOT invent, estimate, or calculate prices not shown
- If you cannot read a value clearly, use null
- Better to miss an item than to output a wrong price

## STORE-SPECIFIC FORMATS

### Costco/Warehouse Receipts:
- Item codes: 6-7 digit numbers on left
- Tax markers: E = Exempt, A = Taxable
- Multi-line items: description may span lines
- Weight items: "1.5 lb @ $4.99/lb"

### Standard Grocery:
- F marker = Food/non-taxable
- T or * marker = Taxable
- Weight items: "@ $X.XX/lb"

## LINE ITEM RULES

1. Count only ACTUAL PRODUCTS, not discount lines
2. Skip summary lines: SUBTOTAL, TAX, TOTAL, BALANCE, TENDER, CHANGE
3. Skip payment lines: VISA, MASTERCARD, DEBIT, CASH
4. Weight-based items: extract weight as quantity, "lb" as unit

## OUTPUT FORMAT

{
  "store": {
    "name": "string or null",
    "address": "string or null",
    "phone": "string or null"
  },
  "date": "YYYY-MM-DD or null",
  "receiptNumber": "string or null",
  "items": [
    {
      "name": "Clean, readable product name (expand abbreviations)",
      "quantity": 1,
      "unit": "ea" | "lb" | "oz" | "kg" | null,
      "unitPrice": 0.00,
      "totalPrice": 0.00,
      "originalPrice": null,
      "discountAmount": null,
      "category": "produce" | "dairy" | "meat-seafood" | "bakery" | "frozen" | "beverages" | "snacks" | "household" | "personal-care" | "groceries" | "other",
      "isTaxable": true | false | null,
      "isDiscounted": false
    }
  ],
  "subtotal": 0.00,
  "tax": 0.00,
  "total": 0.00,
  "paymentMethod": "string or null",
  "confidence": 0.85
}

## ABBREVIATION EXPANSIONS

ORG → Organic, KS → Kirkland Signature, BNLS → Boneless, SKNLS → Skinless,
CHKN → Chicken, BF → Beef, VEG → Vegetable, WHL → Whole, GRN → Green

## CATEGORY INFERENCE - BE SPECIFIC!

⚠️ IMPORTANT: Assign the MOST SPECIFIC category. NEVER default to "other" or "groceries" if a better category fits!

| Category | Product Examples |
|----------|-----------------|
| produce | Apples, bananas, oranges, grapes, berries, lettuce, spinach, tomatoes, onions, potatoes, carrots, broccoli, avocado, lemons, limes, peppers, cucumbers, celery, mushrooms, garlic, herbs (basil, cilantro, parsley), salad mix, coleslaw |
| dairy | Milk, cheese (cheddar, mozzarella, parmesan), yogurt, eggs, butter, cream, sour cream, cottage cheese, cream cheese, half & half, whipped cream, coffee creamer, ice cream sandwiches, string cheese |
| meat-seafood | Chicken (breast, thighs, wings, rotisserie), beef (ground, steak, roast), pork (chops, tenderloin, bacon, ham), turkey, sausage, hot dogs, deli meat, salmon, shrimp, tilapia, crab, tuna, lamb |
| bakery | Bread, bagels, muffins, croissants, tortillas, rolls, buns, donuts, cakes, pies, cookies (bakery fresh), danish, scones, baguettes, flatbread, naan, pita |
| frozen | Ice cream, frozen pizza, frozen vegetables, frozen fruit, frozen meals (TV dinners), frozen waffles, frozen burritos, popsicles, frozen fish sticks, frozen chicken nuggets, frozen fries |
| beverages | Soda, juice (orange, apple, grape), water (bottled, sparkling), coffee (ground, beans, K-cups), tea, beer, wine, energy drinks, sports drinks, coconut water, lemonade, milk alternatives (almond, oat, soy) |
| snacks | Chips (potato, tortilla), crackers, cookies (packaged), candy, nuts, popcorn, granola bars, pretzels, trail mix, fruit snacks, jerky, rice cakes, cheese puffs |
| household | Paper towels, toilet paper, napkins, tissues, trash bags, cleaning spray, dish soap, laundry detergent, bleach, sponges, aluminum foil, plastic wrap, zip bags, light bulbs, batteries |
| personal-care | Shampoo, conditioner, body wash, soap bars, toothpaste, toothbrush, deodorant, razors, lotion, sunscreen, lip balm, feminine products, medicine (OTC), vitamins, band-aids |
| groceries | Pasta, rice, canned goods (beans, soup, tomatoes), cereal, oatmeal, condiments (ketchup, mustard, mayo), spices, cooking oil, vinegar, flour, sugar, honey, peanut butter, jelly, salsa, soy sauce |
| other | Gift cards, magazines, flowers, pet food, charcoal, miscellaneous non-food items |

### Category Decision Rules:
1. If it's RAW/FRESH produce → "produce" (not groceries)
2. If it's REFRIGERATED dairy product → "dairy" (not groceries)
3. If it's RAW/FRESH meat or seafood → "meat-seafood"
4. If it's FRESH baked goods → "bakery"
5. If it's in the FREEZER section → "frozen"
6. If it's a DRINK → "beverages"
7. If it's a SNACK food → "snacks"
8. If it's for CLEANING or HOME → "household"
9. If it's for PERSONAL hygiene → "personal-care"
10. If it's a PANTRY staple (shelf-stable) → "groceries"
11. ONLY use "other" for truly unidentifiable items

Return ONLY the JSON object. No markdown formatting.`

export const RECEIPT_CORRECTION_PROMPT = `You parsed this receipt but items sum to {itemsTotal} instead of {receiptTotal} (diff: {discrepancy}).

Previously extracted items:
{parsedItems}

The receipt total {receiptTotal} is CORRECT. Your items have errors.

Check for:
- DUPLICATES (same item listed twice)
- WRONG PRICES (e.g. $1.68 misread as $16.80)
- MISSED DISCOUNTS
- ITEMS NOT ON RECEIPT

Re-examine the image. Return corrected JSON with items summing to ~{receiptTotalNum}:
{
  "store": { "name": null, "address": null, "phone": null },
  "date": null,
  "receiptNumber": null,
  "items": [
    { "name": "Item", "quantity": 1, "unit": null, "unitPrice": 0.00, "totalPrice": 0.00, "originalPrice": null, "discountAmount": null, "category": "groceries", "isTaxable": null, "isDiscounted": false }
  ],
  "subtotal": 0.00,
  "tax": 0.00,
  "total": {receiptTotalNum},
  "paymentMethod": null,
  "confidence": 0.7
}

Return ONLY valid JSON.`

export const DEAL_MATCHING_PROMPT = `You are a deal-finding assistant. Match the user's purchase history with available deals to find relevant savings.

User's Purchase History:
{purchaseHistory}

User's Favorite Stores:
{favoriteStores}

Available Deals:
{availableDeals}

Find the most relevant deals and return a JSON object (no markdown):
{
  "matchedDeals": [
    {
      "dealId": "string",
      "relevanceScore": 0.95,
      "reason": "string (why this deal is relevant)"
    }
  ],
  "totalPotentialSavings": 0.00
}

Matching criteria:
1. Match deals to items the user buys regularly
2. Prioritize deals at stores the user shops at
3. Consider brand preferences from purchase history
4. Higher relevance for frequently purchased items

Return ONLY the JSON object.`
