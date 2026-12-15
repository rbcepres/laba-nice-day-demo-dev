# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: inventory-m4.spec.mjs >> Basic supports custom categories, supported units, opening stock, receive, adjustment and low-stock alerts
- Location: tests/inventory-m4.spec.mjs:68:1

# Error details

```
Test timeout of 30000ms exceeded.
```

# Page snapshot

```yaml
- generic [ref=e1]:
  - banner [ref=e2]:
    - generic [ref=e3]: Laba Nice Day
    - button "Demo Owner User · Owner v16.5.10-dev.2.2.21" [ref=e8] [cursor=pointer]:
      - text: Demo Owner User · Owner
      - generic [ref=e9]: v16.5.10-dev.2.2.21
  - navigation [ref=e10]:
    - button "🧺 New Order" [ref=e11] [cursor=pointer]:
      - generic [ref=e12]: 🧺
      - generic [ref=e13]: New Order
    - button "🧾 Transactions" [ref=e14] [cursor=pointer]:
      - generic [ref=e15]: 🧾
      - generic [ref=e16]: Transactions
    - button "👥 Customers" [ref=e17] [cursor=pointer]:
      - generic [ref=e18]: 👥
      - generic [ref=e19]: Customers
    - button "⚙️ Settings" [ref=e20] [cursor=pointer]:
      - generic [ref=e21]: ⚙️
      - generic [ref=e22]: Settings
    - button "📦 Inventory" [ref=e23] [cursor=pointer]:
      - generic [ref=e24]: 📦
      - generic [ref=e25]: Inventory
    - button "📊 Dashboard" [ref=e26] [cursor=pointer]:
      - generic [ref=e27]: 📊
      - generic [ref=e28]: Dashboard
    - button "📋 Audit Log" [ref=e29] [cursor=pointer]:
      - generic [ref=e30]: 📋
      - generic [ref=e31]: Audit Log
  - main [ref=e32]:
    - text: + + + + + + + + Details
    - generic [ref=e33]:
      - generic [ref=e34]:
        - generic [ref=e35]:
          - heading "Inventory" [level=2] [ref=e36]
          - paragraph [ref=e37]: Stock remaining, replenishment and low-stock alerts.
        - button "+ Stock item" [ref=e39] [cursor=pointer]
      - generic [ref=e40]:
        - button "Stock" [ref=e41] [cursor=pointer]
        - button "Recent movements" [ref=e42] [cursor=pointer]
      - generic [ref=e43]:
        - generic [ref=e44]:
          - generic [ref=e45]:
            - text: Laundry Bags
            - generic [ref=e46]: packaging · 100 pieces
          - generic [ref=e47]:
            - button "Receive" [ref=e48] [cursor=pointer]
            - button "Configure" [ref=e49] [cursor=pointer]
            - button "Adjust" [ref=e50] [cursor=pointer]
        - generic [ref=e51]:
          - generic [ref=e52]:
            - text: Ariel Liquid Detergent
            - generic [ref=e53]: Detergent · 5200 mL
          - generic [ref=e54]:
            - button "Receive" [ref=e55] [cursor=pointer]
            - button "Configure" [ref=e56] [cursor=pointer]
            - button "Adjust" [ref=e57] [cursor=pointer]
        - generic [ref=e58]:
          - generic [ref=e59]:
            - text: Breeze Liquid Detergent
            - generic [ref=e60]: Detergent · 3600 mL
          - generic [ref=e61]:
            - button "Receive" [ref=e62] [cursor=pointer]
            - button "Configure" [ref=e63] [cursor=pointer]
            - button "Adjust" [ref=e64] [cursor=pointer]
        - generic [ref=e65]:
          - generic [ref=e66]:
            - text: Surf Liquid Detergent
            - generic [ref=e67]: Detergent · 2800 mL
          - generic [ref=e68]:
            - button "Receive" [ref=e69] [cursor=pointer]
            - button "Configure" [ref=e70] [cursor=pointer]
            - button "Adjust" [ref=e71] [cursor=pointer]
        - generic [ref=e72]:
          - generic [ref=e73]:
            - text: Downy Fabric Conditioner
            - generic [ref=e74]: Fabric conditioner · 5200 mL
          - generic [ref=e75]:
            - button "Receive" [ref=e76] [cursor=pointer]
            - button "Configure" [ref=e77] [cursor=pointer]
            - button "Adjust" [ref=e78] [cursor=pointer]
        - generic [ref=e79]:
          - generic [ref=e80]:
            - text: Del Fabric Conditioner
            - generic [ref=e81]: Fabric conditioner · 1800 mL
          - generic [ref=e82]:
            - button "Receive" [ref=e83] [cursor=pointer]
            - button "Configure" [ref=e84] [cursor=pointer]
            - button "Adjust" [ref=e85] [cursor=pointer]
  - contentinfo [ref=e86]:
    - text: "Developed by:"
    - link "Ronald Cepres" [ref=e87] [cursor=pointer]:
      - /url: mailto:rbcepres@gmail.com
  - generic [ref=e89]:
    - generic [ref=e90]: BASIC INVENTORY
    - heading "Add stock item" [level=2] [ref=e91]
    - generic [ref=e92]:
      - generic [ref=e93]: Product / brand / variant
      - textbox "e.g. Ariel Color Liquid" [active] [ref=e94]: Synthetic Color Booster
    - generic [ref=e95]:
      - generic [ref=e96]: Category
      - combobox [ref=e97]:
        - option "Detergent"
        - option "Fabric conditioner"
        - option "Custom item" [selected]
    - generic [ref=e98]:
      - generic [ref=e99]:
        - generic [ref=e100]: Unit
        - combobox [ref=e101]:
          - option "mL" [selected]
          - option "grams"
          - option "servings"
          - option "pieces"
      - generic [ref=e102]:
        - generic [ref=e103]: Current stock
        - spinbutton [ref=e104]: "0"
      - generic [ref=e105]:
        - generic [ref=e106]: Low-stock threshold
        - spinbutton [ref=e107]: "0"
      - generic [ref=e108]:
        - generic [ref=e109]: Usage per load
        - spinbutton [ref=e110]: "0"
    - generic [ref=e111] [cursor=pointer]:
      - generic [ref=e112]: Automatically deduct this item per load
      - checkbox "Automatically deduct this item per load" [ref=e113]
    - generic [ref=e114]:
      - button "Add item" [ref=e115] [cursor=pointer]
      - button "Cancel" [ref=e116] [cursor=pointer]
```