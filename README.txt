LAVNYA FASHION — WEBSITE STARTER

Included:
- Women's clothing storefront and product cards
- Shopping cart and checkout
- Orders saved in a server-side SQLite database
- Rahul admin login
- Admin order list and status/payment updates
- Add products from the admin panel

IMPORTANT:
1. This is a full-stack Node.js app. It cannot run as a plain static Netlify upload.
2. Deploy it to a Node.js host that supports persistent disk storage (for example, a suitable Render/Railway setup). Attach a persistent disk and set DB_FILE to a path on that disk, otherwise orders may be lost on redeploy.
3. Set ADMIN_PASSWORD to a new, strong, unique password in the hosting dashboard. Do NOT use a password shared in chat. Set a long random SESSION_SECRET too.
4. Install dependencies with `npm install`, then run `npm start`.
5. Open `/admin.html` to sign in. Username defaults to Rahul.
6. Product images can be added by entering an image URL in the admin panel. Product image upload is not included in this starter.
7. Payment is NOT automatically collected or verified yet. Orders are recorded as Pending. Add a compliant payment gateway (such as a merchant checkout integration) before accepting live online payments. Never mark an order Paid until verified by the provider.
8. Configure HTTPS on the hosting provider before collecting customer details.

This starter uses sample products. Replace them with your actual catalog and prices before launch.
