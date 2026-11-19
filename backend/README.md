# SetupStore API

Express 5 + MongoDB (Mongoose) REST API for the SetupStore frontend.

## Setup

```bash
cd backend
npm install
npm run dev        # nodemon, http://localhost:5000
npm test           # unit tests (no database needed)
```

`.env`:

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 5000) |
| `MONGO_URI` | MongoDB connection string |
| `NODE_ENV` | `production` hides internal error messages |
| `JWT_SECRET` | Secret used to sign login tokens |
| `EMAIL_USER`, `EMAIL_PASS` | Gmail account + app password for reset emails |
| `FRONTEND_URL` | Allowed CORS origin, also used in reset links |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | Product image uploads (Cloudinary console → Settings → API Keys) |
| `TRUST_PROXY` | Set to `1` when deployed behind a proxy (Render, Railway...) so rate limiting sees real IPs. Leave unset locally |

> **MongoDB must be a replica set** (MongoDB Atlas is one by default). Orders use
> transactions, which a standalone local `mongod` does not support.

## Conventions

- Auth: send `Authorization: Bearer <token>` (token from login/register).
- 🔒 = logged in, 👑 = admin only.
- Errors always look like `{ "message": "..." }` with a proper status code
  (400 invalid input, 401 not logged in, 403 not admin, 404 not found, 409 duplicate).

## Adding data (no static data in the code)

Everything lives in the database and is created through the API (or the admin panel):

1. **Sections**: the top level of the shop (`PC Parts`, `Prebuilt PCs`, `Furniture`...).
2. **Categories**: each belongs to a section and defines its own specifications.
   A category linked to a **builder slot** (`builderSlot: "cpu"`) gets the specs the
   PC builder needs added automatically (see [Builder specs](#builder-specs)).
3. **Products**: belong to a category; `specs` must follow the category's specifications.

---

## Endpoints

### Auth `/api/auth`

| Method | Path | Body |
|---|---|---|
| POST | `/register` | `{ username, email, password }` → user + `token` |
| POST | `/login` | `{ email, password }` → user + `token` |
| POST | `/forgot-password` | `{ email }`: always the same answer, emails a reset link |
| POST | `/reset-password/:token` | `{ password }` |

Passwords: 8 to 72 characters.

Rate limits per IP (`429 Too Many Requests` after that): login 10 / 15 min,
register 10 / hour, forgot + reset password 5 / hour.

### Users `/api/users` 🔒

| Method | Path | Body |
|---|---|---|
| GET | `/me` | current user, including `favorites` (product ids) |
| PUT | `/profile` | `{ username }`. The email cannot be changed: sending `email` is a 400 |
| PUT | `/password` | `{ currentPassword, newPassword }` |

### Sections `/api/sections`

| Method | Path | Notes |
|---|---|---|
| GET | `/` | all sections, sorted by `order` |
| POST 👑 | `/` | `{ name, description?, image?, order? }` |
| PUT 👑 | `/:id` | same fields |
| DELETE 👑 | `/:id` | refused while categories use it |

### Categories `/api/categories`

| Method | Path | Notes |
|---|---|---|
| GET | `/` | `?section=<slug or id>`, `?builderSlot=cpu` |
| POST 👑 | `/` | `{ name, section, builderSlot?, description?, image?, specifications? }`. `image`: a URL or a path in the frontend's `public/` ("" = none) |
| PUT 👑 | `/:id` | same fields; `builderSlot: null` unlinks from the builder. A spec change that would make existing products invalid is refused, naming them |
| DELETE 👑 | `/:id` | refused while products use it |

A specification:

```json
{ "name": "Socket", "type": "select", "unit": "", "options": ["AM4", "AM5"], "compare": "none" }
```

- `type`: `text`, `number`, `select` (one option) or `multiselect` (a list of options).
- `compare`: `higher` / `lower` / `none`: which value wins on the compare page.
- Names must be unique and cannot contain `.` or start with `$`.

### Products `/api/products`

| Method | Path | Notes |
|---|---|---|
| GET | `/` | list with filters (below) |
| GET | `/filters?category=<slug>` or `?section=<slug>` | data to build the filter sidebar |
| GET | `/:slug` | one product |
| POST 👑 | `/` | `{ name, description, price, category, brand?, specs?, images?, stock? }` |
| PUT 👑 | `/:id` | same fields |
| DELETE 👑 | `/:id` | also removes it from carts, favorites and saved builds |

**List filters**:

| Param | Example |
|---|---|
| `search` | `search=ryzen` (name or brand) |
| `category` | `category=processors` (slug, name or id) |
| `section` | `section=pc-parts`: every category of the section (ignored when `category` is set) |
| `brand` | `brand=AMD,Intel` |
| `specs.<name>` | `specs.Socket=AM5,AM4` (select / text / multiselect) |
| `specs.<name>.min` / `.max` | `specs.Cores.min=8` (number specs) |
| `minPrice`, `maxPrice` | `minPrice=100&maxPrice=500` |
| `inStock` | `inStock=true` |
| `sort` | `newest` (default), `price_asc`, `price_desc`, `name`, `best_selling` |
| `page`, `limit` | `page=2&limit=12` (limit max 100) |

Response: `{ products, total, currentPage, totalPages }`. Spec filters only work together with `category`.
An unknown `category` or `section` returns an empty list.

**`/filters` response**:

```json
{
  "category": { "_id": "...", "name": "Processors", "slug": "processors" },
  "section": null,
  "brands": [{ "value": "AMD", "count": 6 }],
  "price": { "min": 89, "max": 649 },
  "specs": [
    { "name": "Socket", "type": "select", "unit": "", "values": [{ "value": "AM5", "count": 4 }] },
    { "name": "Cores", "type": "number", "unit": "", "min": 6, "max": 24 }
  ]
}
```

With `?section=` instead, `category` is null, `section` is set, and `specs` is empty
(spec filters only make sense inside one category).

Validation errors name the exact problem, e.g. `"Socket" must be one of: AM4, AM5`.

Products have a `sold` counter
maintained by orders.

### Uploads `/api/uploads` 👑

| Method | Path | Body |
|---|---|---|
| POST | `/` | multipart form, one image in the field `image` (5 MB at most) → `{ url }` |

The image is stored on Cloudinary (shrunk to 1200 px at most) and the returned URL is
served with `f_auto,q_auto` (lightest format per browser). Save it in `product.images`.

### Cart `/api/cart` 🔒

| Method | Path | Body |
|---|---|---|
| GET | `/` | cart with populated products |
| POST | `/` | `{ productId, quantity? }`: adds to the existing quantity |
| PUT | `/` | `{ productId, quantity }`: sets the quantity |
| DELETE | `/:productId` | removes one product |

Quantities are checked against stock.

### Favorites `/api/favorites` 🔒

| Method | Path | Returns |
|---|---|---|
| GET | `/` | favorite products (full details) |
| POST | `/:productId` | updated list of favorite ids |
| DELETE | `/:productId` | updated list of favorite ids |

### Orders `/api/orders` 🔒

| Method | Path | Notes |
|---|---|---|
| POST | `/` | `{ shippingAddress }`: turns the cart into an order (one transaction: stock, order, empty cart). Delivery is 3 JOD under 100 JOD of items (`deliveryFee`, included in `totalPrice`) |
| GET | `/` | my orders |
| GET | `/:id` | one of my orders |
| GET 👑 | `/admin/all` | `?status=&page=&limit=` → `{ orders, total, currentPage, totalPages }` |
| GET 👑 | `/admin/stats` | dashboard numbers (below) |
| PUT 👑 | `/:id/status` | `{ status }`: `pending`, `shipped`, `delivered`, `cancelled` (cancel restores stock) |

Order items keep `priceAtPurchase`, `nameAtPurchase` and `imageAtPurchase`, so old
orders stay readable after a product changes or is deleted.

`/admin/stats` returns `{ revenue, averageOrderValue, ordersByStatus, productsCount,
customersCount, recentOrders, lowStock }` (revenue ignores cancelled orders).

### Compare `/api/compare` 🔒

`GET /?ids=<id1>,<id2>`: up to 4 products, in the requested order, with their category
(and its specifications).

### PC Builder `/api/builder` 🔒

| Method | Path | Body |
|---|---|---|
| GET | `/questions` | the recommendation wizard (below) |
| POST | `/recommend` | `{ answers }` → up to 3 builds |
| POST | `/check-compatibility` | `{ components: { cpu: id, motherboard: id, ... } }`. With a CPU and a GPU, also `performance: { cpu, gpu }` (0-100, strongest in the store = 100) |
| POST | `/options` | `{ slot, components }` → every product of the slot, cheapest first, each with `compatible` and `issues` (the problems it would cause with the parts already chosen) |
| POST | `/` | `{ name, components }`: save a build (price computed on the server) |
| GET | `/` | my saved builds |
| DELETE | `/:id` | delete my build |

Slots: `cpu`, `motherboard`, `ram`, `gpu`, `storage`, `psu`, `case`, `cooler`.
A product is only accepted in the slot of its category's `builderSlot`.

**Compatibility checks**: CPU ↔ motherboard socket, RAM ↔ motherboard memory type,
cooler ↔ CPU socket, cooler TDP ↔ CPU power, motherboard ↔ case form factor,
GPU length ↔ case, air cooler height ↔ case, liquid radiator ↔ case,
NVMe ↔ M.2 slot, graphics output (no GPU needs integrated graphics), PSU wattage.

```json
{ "overallCompatible": false, "estimatedPower": 540, "recommendedWattage": 750,
  "checks": [{ "pair": "GPU & Case", "compatible": false, "reason": "GPU (340mm) is too long..." }] }
```

#### Recommendation wizard

`GET /questions` returns the questions in order. The frontend shows a question only when
its `showIf` matches the answers so far (every listed question must have one of the
listed values; for multi answers any selected value counts). Questions with
`group: "extra"` are optional preferences for a last, skippable screen.

`POST /recommend` with `{ "answers": { "usage": "gaming", "games": ["cs2"], "budget": 1200, ... } }`:

```json
{
  "profile": { "weights": { "cpu": 0.4, "gpu": 0.6 }, "cpuFocus": "single", "min": { "ramGB": 16 } },
  "notes": ["High refresh rates need a fast CPU"],
  "results": [
    {
      "tier": "best",
      "totalPrice": 1180,
      "score": 78.4,
      "components": {
        "cpu": { "product": { "...": "..." }, "reason": "...", "scoreSource": "admin" }
      },
      "compatibility": { "overallCompatible": true, "checks": [] }
    }
  ],
  "missing": []
}
```

- Tiers: `budget` (clearly cheaper), `best` (within budget), `premium` (clearly stronger,
  slightly above budget; not offered when the budget is strict).
- `missing` explains why nothing was found (no part matches, or budget too low).
- `scoreSource`: `admin` (real benchmark) or `estimated` (from specs: less accurate).
- Owned parts: the `owned_parts` question has `type: "parts"`; its answer maps a slot to a
  store product, e.g. `"owned_parts": { "gpu": "<productId>" }` (a wrong id or a product
  from another slot is a 400). Each owned part is the only choice of its slot and every
  compatibility check applies to it. In the result it has `"owned": true`; its `price`
  is the store price, but it is not counted in `totalPrice`. A part the user has that is
  not in the store is simply not sent: the engine picks one.

How it works: answers → profile (`utils/builderProfile.js`: tune the tables there to change
recommendations) → engine (`utils/recommender.js`): tries every CPU × GPU pair, builds the
cheapest compatible platform around it, scores it, then spends leftover budget on upgrades.

#### Builder specs

These spec names are read by the builder. They are added automatically when a category is
linked to a slot (`utils/builderSpecs.js`), and their type cannot be changed.

| Slot | Specs |
|---|---|
| cpu | Socket, Cores, Threads, Boost Clock (GHz), Power Consumption (W), Integrated Graphics, **Performance Score** |
| gpu | Chipset, VRAM (GB), Boost Clock (MHz), Power Consumption (W), Length (mm), Display Outputs, **Performance Score**, Color, RGB |
| motherboard | Socket, Memory Type, Form Factor, M2 Slots, WiFi |
| ram | Type, Capacity (GB, whole kit), Speed (MHz), Color, RGB |
| storage | Type, Interface, Capacity (GB), Read Speed (MB/s) |
| psu | Wattage (W), Efficiency |
| case | Supported Form Factors (list), Max GPU Length, Max Cooler Height, Max Radiator Size (mm), Color, RGB |
| cooler | Type (Air / Liquid), Socket Support (list), Max TDP (W), Height (mm), Radiator Size (mm), Noise Level (dBA), Color, RGB |

**Performance Score**: enter a real benchmark number (the same benchmark for every CPU,
and the same one for every GPU, e.g. PassMark). Without it the score is estimated from the
specs, which is rough, especially for GPUs. Products with neither a score nor the needed
specs are never recommended.

## Project structure

```
backend/
├── config/db.js
├── controllers/     request handlers, one file per resource
├── middleware/      auth (protect, adminOnly), errors, rate limiting
├── models/          Mongoose schemas
├── routes/          URL → controller
├── utils/
│   ├── builderParts.js     loads builder parts from the database
│   ├── builderSlots.js     the 8 builder slots
│   ├── builderSpecs.js     specs each slot needs
│   ├── builderQuestions.js the wizard questions
│   ├── builderProfile.js   answers → profile (tunable tables)
│   ├── recommender.js      the recommendation engine
│   ├── compatibility.js    compatibility rules
│   ├── performance.js      hybrid performance score
│   ├── productValidation.js  product fields + specs validation
│   ├── findBySlugOrId.js     lookup by id, slug or name
│   ├── httpError.js, validators.js, sendEmail.js
├── tests/           node:test unit tests + a realistic parts catalog fixture
└── server.js
```
