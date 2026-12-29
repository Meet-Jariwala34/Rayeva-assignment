# Rayeva | AI-assisted sustainable commerce

A full-stack MERN portfolio project that turns short product descriptions into reviewed catalog metadata, supports a customer shopping journey, prevents overselling during concurrent checkouts, and gives staff a real-time view of conversations, demo orders and inventory.

**[Live storefront](https://rayeva-assignment.vercel.app/)** · **[Shop](https://rayeva-assignment.vercel.app/shop)** · **[Admin workspace](https://rayeva-assignment.vercel.app/admin-login)**

> Portfolio demonstration. Checkout creates demo orders and updates inventory, but does not charge money or ship goods. Staff features require an authorized admin account. Existing customer data is private.

## Highlights

| Capability | Implementation |
| --- | --- |
| AI-assisted catalog | Gemini structured suggestions for categories, tags and filters from a name and one-line description; human review before saving |
| Customer storefront | Search, category filters, expandable global search, individual product pages, cart, accounts, order history, dark/light theme |
| Authenticated checkout | Server-authoritative prices and quantities, MongoDB transaction, conditional stock decrement, idempotent request IDs |
| Contextual AI support | Persisted conversation, selected-product context, database-backed price/availability/order tracking, sentiment classification |
| Product recommendations | Content-based ranking of reviewed AI-generated categories, subcategories and tags; in-stock published products only |
| Admin operations | Review/publish drafts, set price and stock, upload optimized images, advance fulfillment, live support inbox |
| Analytics | 7/30/90-day demo order value, average order, daily trend, top products, fulfillment breakdown and inventory watchlist |
| Real-time updates | Authenticated Socket.IO admin room; committed order/catalog changes invalidate analytics snapshots |
| Quality | Node test runner, mocked transaction/concurrency checks, MongoDB integration test, ESLint, Vite production build, GitHub Actions workflow |

## Tech stack

- **Frontend:** React 19, Vite, React Router, Tailwind CSS, GSAP, Lucide, Axios
- **Backend:** Node.js, Express 5, Mongoose, MongoDB, JWT, bcrypt
- **AI:** Google Gemini, structured JSON responses and server-side validation
- **Real-time:** Socket.IO
- **Deployment:** Vercel (frontend), Render (backend), MongoDB replica set / Atlas
- **Quality:** Node.js built-in test runner, ESLint, npm lockfiles, GitHub Actions

## Architecture

```mermaid
flowchart LR
    Customer[Customer browser] -->|HTTPS / REST| API
    Staff[Admin browser] -->|HTTPS / REST| API
    Staff <-->|Authenticated WebSocket| WS[Socket.IO admin room]
    subgraph Render[Render API service]
      API[Express routes] --> Auth[JWT role and input checks]
      Auth --> Shop[Catalog, checkout and analytics]
      Auth --> AI[AI catalog and support]
      Shop -->|After committed write| WS
      AI -->|Conversation update| WS
    end
    Shop -->|Queries and transactions| DB[(MongoDB)]
    AI -->|Authorized product and order facts| DB
    AI -->|Structured JSON| Gemini[Gemini API]
    Customer -.->|React app| Vercel[Vercel]
    Staff -.->|React app| Vercel
```

The browser never connects directly to MongoDB or Gemini. The API validates the JWT role and derives account identity server-side. Customer order lookups always include the signed-in customer ID. Staff-only WebSocket events are not public customer broadcasts.

### Preventing two buyers from purchasing the last item

```mermaid
sequenceDiagram
    participant C as Customer
    participant A as Express API
    participant M as MongoDB
    participant S as Admin socket
    C->>A: Checkout items, expected total, request ID
    A->>A: Validate customer JWT
    A->>M: Check existing order for user and request
    alt Already committed
      M-->>A: Existing order
      A-->>C: Same order; no second stock deduction
    else New request
      A->>M: Begin transaction and read authoritative quote
      A->>M: Conditional stock decrement + create order
      alt Quantity and price still valid
        M-->>A: Commit
        A-->>S: Commerce invalidation hint
        A-->>C: Order confirmation
      else Stock or price conflict
        M-->>A: Abort transaction
        A-->>C: 409; review cart
      end
    end
```

The cart is not a stock reservation. Checkout requires a MongoDB replica set or sharded cluster; it fails closed on standalone MongoDB. Admin stock saves use expected-stock comparisons to avoid overwriting a concurrent purchase.

### AI and recommendations

1. Staff enters a product name and a short single-line description (180 characters max).
2. Gemini proposes structured category, subcategory, search tags and filters.
3. Staff reviews and edits the suggestions; approved metadata is stored in MongoDB.
4. Related-product retrieval selects up to 60 in-stock candidates using saved category or matching tags plus a bounded recent-product sample, then ranks by shared tags, category and subcategory. The displayed result is at most four products. No customer profiling, embeddings or extra generative request is required.
5. On product detail pages, **Ask AI about this product** carries the product ID through customer authentication. Chat fetches the published listing and displays its image, price, stock and expandable description. Basic price, detail, stock and order-status questions bypass Gemini; open-ended questions use bounded context and structured output.

AI suggestions are not evidence of sustainability certifications. No unverified environmental impact claims are assumed.

### Analytics and inventory

- Reports cover only demo orders placed within the selected 7, 30 or 90 local-calendar-day period (Asia/Kolkata). Order value is hypothetical, not collected revenue. Legacy orders without demo markers are excluded.
- MongoDB aggregation computes order totals, date buckets, fulfillment statuses and top products. Missing dates are filled with zeroes. Money uses integer paise.
- Inventory is a current snapshot of published priced listings, independent of the sales period. A product with 1–5 units is low stock; 0 or missing stock is sold out. The 20 most urgent listings appear first.
- After a successful checkout, catalog save, demo seed or order status change, the backend emits a non-sensitive invalidation hint. Connected staff refresh the aggregate; the dashboard also reconciles periodically and on reconnect. Socket failures cannot undo an already committed order.

## Repository structure

```text
Rayeva-assignment/
├── client/
│   ├── src/
│   │   ├── components/           Navigation, global search, theme
│   │   ├── pages/admin/          AI inbox, catalog, analytics
│   │   ├── pages/customer/       Contextual customer support
│   │   ├── pages/shop/           Catalog, cart, profile, orders
│   │   └── services/             API, account, cart, image processing
│   ├── .env.example
│   └── vercel.json
├── server/
│   ├── controllers/            API handlers
│   ├── models/                 Product, Order, User, Admin
│   ├── routes/                 Public and role-protected routes
│   ├── services/               AI, stock, analytics, ranking, events
│   ├── scripts/                Initial development admin setup
│   ├── tests/                  Unit and integration coverage
│   ├── .env.example
│   └── index.js                 Express, Socket.IO, startup health
└── .github/workflows/ci.yml
```

## Run locally

### Prerequisites

- Node.js 22 or newer, npm and Git.
- MongoDB Atlas or a local replica set for demo checkout.
- A Gemini API key for AI-generated suggestions and open-ended chat.

```bash
git clone https://github.com/Meet-Jariwala34/Rayeva-assignment.git
cd Rayeva-assignment
cd server
npm ci
cp .env.example .env
# Fill in the server .env privately.
npm start
```

In another terminal:

```bash
cd client
npm ci
cp .env.example .env
npm run dev
```

Open the Vite URL (normally http://localhost:5173). The API runs on port 3000 by default. `GET /health` returns 200 once MongoDB is connected. Do not use production MongoDB credentials in development or automated tests.

### Environment variables

| Where | Key | Purpose |
| --- | --- | --- |
| server | `PORT` | Listening port; Render supplies it automatically |
| server | `MONGO_URI` | MongoDB connection string, private |
| server | `JWT_KEY` | Long random signing key, private |
| server | `GEMINI_API_KEY` | Gemini credentials, private |
| server | `GEMINI_MODEL` | Model configured for structured JSON |
| server | `CLIENT_ORIGINS` | Comma-separated permitted browser origins |
| server | `DEMO_CATALOG_AUTOFILL` | Set false to disable initial demo catalog |
| client | `VITE_BACKEND_URL` | Public API base URL |

Generate a strong signing key locally, for example `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`. Do not commit actual environment files or secret values. Set private variables in Render, and set only the public API URL in Vercel.

### First-time admin setup (local development)

Customer sign-up is public; admin sign-up is not exposed through HTTP. Against a **new development database only**, run the initial admin script. Set `ADMIN_NAME`, `ADMIN_EMAIL` and `ADMIN_PASSWORD` through your terminal's private environment or a local secret store, then execute:

```bash
cd server
node scripts/create-admin.js
```

The script refuses to run when an admin already exists and never modifies an existing admin. Clear temporary credential environment variables after use. Do not run it on your deployed database.

If the published catalog is empty and no demo listings exist, startup inserts three labeled demo products. It never replaces existing listings or stock. The admin can also add the demo catalog explicitly. Existing images, orders and accounts require no destructive migration.

## Main API endpoints

All customer and admin routes require an appropriate bearer JWT unless marked public. Requests and responses use JSON except JPEG image responses.

| Method | Endpoint | Access |
| --- | --- | --- |
| GET | `/health` | Public |
| POST | `/api/signup/user`, `/api/login/user` | Public |
| POST | `/api/login/admin` | Public |
| GET | `/verify/user`, `/verify/admin` | Matching role |
| GET | `/shop/products?q=&category=&page=` | Public |
| GET | `/shop/products/:id`, `/shop/products/:id/related` | Public |
| GET | `/shop/products/:id/image?v=` | Public, published only |
| POST | `/shop/quote` | Public |
| POST | `/shop/checkout` | Customer |
| GET | `/shop/orders`, `/user/profile` | Customer |
| POST | `/user/profile` | Customer |
| POST | `/customer/ai/chats` | Customer |
| GET | `/customer/ai/history` | Customer |
| POST | `/ai/generate`, `/ai/insert` | Admin |
| GET | `/user/fetchUser` | Admin |
| GET | `/shop/admin/products`, `/shop/admin/orders` | Admin |
| GET | `/shop/admin/analytics?days=30` | Admin |
| POST | `/shop/admin/products/:id`, `/shop/admin/demo-catalog` | Admin |
| GET | `/shop/admin/products/:id/image?v=` | Admin |
| POST | `/shop/admin/orders/:id/status` | Admin |

Checkout body: `{ items: [{ product, quantity }], expectedTotalPaise, requestId }`. The API computes totals and validates stock rather than trusting the cart. Chat body: `{ message, requestId, productId? }`. Product ID is validated against the published catalog. The retired legacy `/order/api/addOrder` endpoint returns 410 after admin authentication.

## Performance and security design

- Paginated catalog and order collection APIs, narrow projections, lean reads and scoped recommendation queries.
- Compound indexes for customer orders, demo-order date analytics, fulfillment, published category, stock, reviewed tags and filters. Indexes support selective queries; actual latency depends on data distribution and deployment. Substring search still uses bounded escaped regex terms, not a dedicated full-text engine.
- Bounded image uploads: browser converts JPEG/PNG/WebP into a JPEG of at most 1200 px and 400 KiB. Backend validates format and size and stores bytes with the product document. Image versions and public caching reduce redundant transfers; draft images require admin authorization; catalog JSON excludes binaries.
- JWT roles, six-hour tokens, bcrypt password hashing, allowed browser origins, bounded inputs, authentication checks, per-process rate limits and AI response validation.
- No publicly writable admin registration, no client-provided order ownership or trusted price, and no real payment credentials.
- React escapes message content. Staff-only socket handshakes and event room; no customer identity or order details in analytics invalidation events.

## Testing and CI

```bash
cd server
npm test
npm audit --omit=dev

cd ../client
npm run lint
npm run build
npm audit --omit=dev
```

Tests cover auth guards, checkout concurrency/rollback/idempotency with a simulated transaction, search validation, profile ownership, image validation, contextual chat, analytics dates and calculations, ranking and event payloads.

The MongoDB integration test is skipped unless `RAYEVA_TEST_MONGO_URI=mongodb://127.0.0.1:27017` is set. It refuses external hosts, creates a uniquely named isolated test database, exercises real aggregations and related-product queries, and removes only that test database afterward. The CI workflow runs it against a temporary MongoDB service, alongside dependency audits, lint and build. No production credentials are needed for CI.

### Manual smoke-test checklist

- Browse and search catalog; product detail and related suggestions, if relevant, render correctly.
- Guest may add to cart but cannot buy without signing in; return path is preserved.
- Customer can edit their display name and view only their own orders.
- In a fresh **development** replica set, test two distinct users ordering a one-unit product simultaneously; exactly one should succeed.
- Admin generates metadata, reviews, saves draft, uploads image, sets valid price/stock, publishes, then checks storefront.
- Ask AI about a specific listing and verify its price, availability and product details without retyping an ID.
- Check admin analytics after demo checkout/stock change; totals and inventory refresh. Test offline/reconnect and mobile layout.

## Deployment

| Vercel | Render |
| --- | --- |
| Project root: `client` | Root directory: `server` |
| Build: `npm run build` | Build: `npm ci` |
| Output: `dist` | Start: `npm start` |
| `VITE_BACKEND_URL` | Private environment variables configured separately |

Set Render health-check path to `/health` and allow the deployed Vercel origin in `CLIENT_ORIGINS`. Deploy backend and frontend from the same main branch. Keep secrets outside source control. Monitor deploy logs and status; free instances can cold-start.

## Trade-offs and roadmap

This is a complete **portfolio demo**, not a production retail service.

- **Scaling:** one Render instance, process-local rate limiting and socket events. For multiple instances use Redis-backed shared rate limits and the Socket.IO adapter or a durable event bus/outbox. Add monitoring, load tests and distributed tracing before claiming scale benchmarks.
- **Search:** add Atlas Search or a dedicated full-text index for fuzzy search and large catalogs when justified by query measurements.
- **Media:** MongoDB stores one bounded image per listing for simple deployment. Move larger/multiple images to object storage with signed uploads and CDN delivery.
- **Authentication:** bearer JWT in browser storage; future work includes HttpOnly cookies with appropriate CSRF protection, email verification, password resets and session revocation.
- **Commerce:** demo checkout only; real payments, refunds/cancellation, shipping, tax and receipt workflows are not implemented.
- **AI:** recommendations are AI-enriched metadata matching, not a personalized model. AI outputs can be wrong. Live human support replies, proposals and sustainability impact reports remain planned.
- **Verification:** local simulated concurrency tests do not establish production transaction performance. Production end-to-end account and checkout testing requires explicit access and isolated demo data.

## Resume-ready project description

**Rayeva — AI-Assisted Commerce & Customer Support | MERN, Gemini, Socket.IO**

- Built a MERN commerce platform integrating Gemini for structured product classification and context-aware customer support, with reviewed catalog metadata and explainable product recommendations.
- Implemented authenticated, idempotent checkout with MongoDB transactions and conditional stock updates to prevent overselling, along with role-based administration and database-backed order tracking.
- Developed a real-time admin dashboard for inventory and demo-order analytics using Socket.IO, indexed MongoDB queries, responsive React UI and automated regression tests.

**Author:** [Meet Jariwala](https://github.com/Meet-Jariwala34)
