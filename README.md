# SetupStore

A full-stack store for PC parts, gaming PCs and setup furniture, built around a **PC builder
that checks every part against the others** and a **recommendation engine** that turns a short
questionnaire into three ready-to-buy builds.

**Live demo:** https://full-stack-setup-store.vercel.app
&nbsp;·&nbsp; Demo account: `demo@setupstore.dev` / `Demo12345`

> The backend runs on Render's free plan: the first request after a quiet period can take
> about a minute while the server wakes up.

![Dashboard](screenshots/dashboard.png)

## Screenshots

| | |
|---|---|
| ![PC builder in 3D](screenshots/builder-3d.png) **PC builder** (3D view) | ![Recommendation results](screenshots/recommend.png) **Recommendation results** |
| ![Shop with filters](screenshots/shop.png) **Shop** with spec filters | ![Product page](screenshots/product.png) **Product page** |
| ![Compare](screenshots/compare.png) **Compare** | ![Cart](screenshots/cart.png) **Cart** |
| ![Admin dashboard](screenshots/admin.png) **Admin dashboard** | ![Dark mode](screenshots/dark.png) **Dark mode** |

## Highlights

### PC builder
- Built in the real order: motherboard first, then the CPU, cooler, memory, storage, graphics
  card, power supply and case. Each step lists only the parts that fit what is already chosen,
  and explains why the others don't.
- **11 compatibility checks** on the server: CPU socket, memory type, cooler socket and the
  CPU's heat, board size for the case, graphics card length, cooler height or radiator size,
  M.2 / SATA storage, a display output (a GPU or integrated graphics), PSU size for the case,
  and PSU wattage with headroom and the GPU maker's minimum.
- A **2D blueprint** and a **3D model** of the build (React Three Fiber): parts drop into place,
  the ones in conflict turn red and shake, and the power button boots the PC in a real order
  (PSU, board, CPU, memory, storage, case fans, graphics card, airflow).
- Performance and power: estimated wattage, CPU / GPU balance, and tips for the build.
- Builds are kept as a draft in the browser and can be saved to the account.

### Recommendation engine
1. A **branching questionnaire** (gaming, content creation, work, AI) served by the API. Every
   question has a "not sure" answer.
2. The answers become a **profile**: target speeds on absolute benchmark scales (GPU on a
   3DMark Time Spy scale, CPU on Cinebench and a gaming score), how much each speed matters,
   and minimum specs (VRAM, RAM, cores, storage).
3. The engine tries **every CPU × GPU pair** with the cheapest sound platform around it
   (board, cooler, RAM, SSD, PSU, case that all fit together) and scores it: first reach the
   targets, then extra speed is worth less, so the money goes into a balanced build.
4. Up to three builds: **Save money**, **Best for your budget**, and **Worth the extra**
   (or **Most powerful for your budget** when the need costs far less than the budget).
   Every part comes with the reason it was chosen.

It is covered by **expert scenario tests**: "a 4K gamer gets a high-end card", "office work
gets integrated graphics", "an esports player gets a fast gaming CPU, not a 24-core chip"...

### Store
- Sections (PC parts, gaming PCs, furniture...) and categories created by the admin, each
  category with its own **specification schema** (text, number, select, multi-select).
- Shop filters built from those specs (socket, VRAM, wattage...), search, sort and pages.
- Product comparison (up to 4, with the better value highlighted), favorites, cart with undo,
  checkout (cash on delivery) and order tracking.
- Light and dark theme.

### Admin
- Dashboard: revenue, orders by status, latest orders, low stock.
- Products, categories (with their spec schema), sections and orders.
- Product photos uploaded to **Cloudinary**.

### Security and reliability
- Passwords hashed with bcrypt; JWT sessions valid 7 days. Changing the password **logs out
  every other device**, and an expired session sends the user back to the login page.
- Rate limits on login, register and password reset; reset links are single-use, stored
  hashed, valid 15 minutes.
- Placing an order is a **MongoDB transaction**: stock taken, order created and cart emptied
  all together, so two buyers can never take the same last unit.
- Inputs validated on the server (types, NoSQL operators, spec values against the category).

## Tech stack

| | |
|---|---|
| **Frontend** | Next.js 16 (App Router), React 19, Material UI 9, Framer Motion, React Three Fiber / three.js |
| **Backend** | Node.js, Express 5, MongoDB with Mongoose 9, JWT, bcrypt, Multer, Nodemailer |
| **Services** | MongoDB Atlas, Cloudinary (images), Vercel (frontend), Render (backend) |
| **Quality** | `node:test` (76 tests), ESLint, Prettier |

## Architecture

```mermaid
flowchart LR
  Browser["Next.js frontend<br/>(Vercel)"] -- "REST API + JWT" --> API["Express API<br/>(Render)"]
  API --> DB[("MongoDB Atlas")]
  API --> CDN["Cloudinary<br/>(product photos)"]
  API --> Mail["Gmail SMTP<br/>(password reset)"]
  Browser -- "photos" --> CDN
```

Inside the API, the builder logic is plain functions with no database access, which is what
makes it easy to test:

```
answers ──> builderProfile ──> recommender ──> 3 builds
                                   │
parts ─────> compatibility (11 checks) · performance (scores, power)
```

## Project structure

```
backend/
  controllers/    one per resource (products, orders, builder...)
  models/         Mongoose schemas
  routes/         Express routers
  middleware/     auth, errors, uploads, rate limits
  utils/          builder engine: builderProfile, recommender, compatibility, performance
  scripts/        seed data (126 PC parts and more) and the seed script
  tests/          unit and scenario tests
frontend/src/
  app/            pages (App Router): (auth), (store), admin
  components/     shared components
  context/        auth, cart / favorites, compare
  services/       one file per API resource
  theme/          MUI theme and shared styles
```

## Run it locally

**Requirements:** Node.js 20+, a MongoDB database that supports transactions (MongoDB Atlas,
even the free tier, or a local replica set).

**1. Backend**

```bash
cd backend
npm install
npm run seed    # sections, categories, products and the two demo accounts
npm run dev     # http://localhost:5000
```

`backend/.env`:

| Variable | |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `JWT_SECRET` | any long random string |
| `FRONTEND_URL` | `http://localhost:3000` (CORS and the reset-password link) |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | photo uploads from the admin (optional) |
| `EMAIL_USER`, `EMAIL_PASS` | Gmail address and app password for password reset emails (optional) |

**2. Frontend**

```bash
cd frontend
npm install
npm run dev     # http://localhost:3000
```

`frontend/.env.local`: `NEXT_PUBLIC_API_URL=http://localhost:5000/api`

**Tests:** `cd backend && npm test`

The full API reference is in [backend/README.md](backend/README.md).
