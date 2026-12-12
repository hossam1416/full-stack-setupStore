# SetupStore

SetupStore is a full-stack store for PC parts, gaming PCs and setup furniture. Customers shop, compare products and order. The PC builder checks that every part works with the others, and it can recommend a full PC from a few questions.

This is my graduation project. I built it to work on harder backend logic (a compatibility engine and a recommendation engine) together with a complete store and admin panel.

**Live demo:** [https://full-stack-setup-store.vercel.app](https://full-stack-setup-store.vercel.app)

**Demo account**

| Role     | Email               | Password  |
| -------- | ------------------- | --------- |
| Customer | demo@setupstore.dev | Demo12345 |

## Screenshots

| Dashboard | PC builder (3D) |
| --- | --- |
| ![Dashboard](screenshots/dashboard.png) | ![PC builder](screenshots/builder-3d.png) |

| Recommendation | Shop |
| --- | --- |
| ![Recommendation](screenshots/recommend.png) | ![Shop](screenshots/shop.png) |

| Product page | Compare |
| --- | --- |
| ![Product page](screenshots/product.png) | ![Compare](screenshots/compare.png) |

| Cart | Dark mode |
| --- | --- |
| ![Cart](screenshots/cart.png) | ![Dark mode](screenshots/dark.png) |

| Admin panel |
| --- |
| ![Admin panel](screenshots/admin.png) |

## Features

**Customers**
- Register and log in, edit the profile and change the password.
- Browse the shop by section and category, with filters, search and sorting.
- Compare up to 4 products side by side.
- Save favorites, manage the cart, check out (cash on delivery) and follow the order status.
- Build a PC step by step. Each step only shows the parts that fit the ones already chosen.
- See the build in 2D or 3D and save it to the account.
- Answer a few questions and get up to 3 recommended PCs.
- Light and dark mode.

**Admins**
- Dashboard with revenue, orders and low stock.
- Manage products and upload their photos.
- Manage sections and categories, and the specs each category has.
- Manage orders: ship, deliver or cancel.

## Try it

1. Log in with the demo account.
2. Open PC Builder, choose Build it yourself and pick the parts, starting with the motherboard. Switch to 3D and press the power button.
3. Open PC Builder, choose Get a recommendation, answer the questions and see the builds.
4. Add a few products to Compare from the shop.
5. Add something to the cart and place an order.

## How it works

Every product has specs (socket, memory type, length, wattage...). When a part is added to a build, the backend runs 11 compatibility checks on the whole build, like the CPU socket, the memory type, the graphics card length in the case and the power supply wattage. That's how the builder knows which parts still fit.

For a recommendation, the answers become the speed the PC needs. The engine tries every CPU and graphics card pair, adds the cheapest parts that fit them and gives each build a score. Reaching what the user needs counts the most, so the money goes into a balanced PC instead of one expensive part. It returns up to 3 builds: a cheaper one, the best one for the budget and a stronger one.

## Tech stack

- **Frontend:** Next.js (App Router), React, Material UI, React Three Fiber (3D)
- **Backend:** Node.js, Express
- **Database:** MongoDB with Mongoose
- **Auth:** JWT and bcrypt
- **Images:** Cloudinary

## Project structure

```
backend/
  config/         database and Cloudinary
  controllers/    request handlers
  middleware/     auth, errors, uploads
  models/         Mongoose models
  routes/         API routes
  utils/          compatibility checks, recommendation engine
  scripts/        demo data
  tests/          tests
  server.js

frontend/
  src/
    app/          pages (store, PC builder, /admin, login, register)
    components/   shared UI
    context/      auth, cart and favorites, compare
    services/     API calls
    theme/        Material UI theme
```

## API overview

All routes start with `/api`.

| Route | Purpose |
| --- | --- |
| `/auth` | register, login, forgot and reset password |
| `/users` | current user, profile, password |
| `/sections` | shop sections |
| `/categories` | categories and their specs |
| `/products` | products and filters |
| `/cart` | cart |
| `/favorites` | favorites |
| `/orders` | orders and admin stats |
| `/compare` | compare products |
| `/builder` | compatibility, recommendation, saved builds |
| `/uploads` | product photos |

Routes that change data need a token, and the admin routes also check that the user is an admin.

## Getting started

You need Node.js 20 or newer and a MongoDB Atlas database.

**1. Clone the project**

```
git clone https://github.com/hossam1416/full-stack-setupStore.git
cd full-stack-setupStore
```

**2. Backend**

```
cd backend
npm install
```

Create a `.env` file in `backend/`:

```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=a_long_random_string
FRONTEND_URL=http://localhost:3000
```

Add the demo data (sections, categories, products and a demo account), then start it:

```
npm run seed
npm run dev
```

**3. Frontend**

```
cd frontend
npm install
```

Create a `.env.local` file in `frontend/`:

```
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Start it:

```
npm run dev
```

The app runs on `http://localhost:3000` and the API on `http://localhost:5000`.

**4. Create an admin**

There is no admin sign up. Register a normal account, then open the `users` collection in MongoDB and change the `role` of that user from `customer` to `admin`.

## What I would add next

- [ ] Product reviews and ratings.
- [ ] A shareable link for a PC build.
- [ ] Online payment.
- [ ] Order confirmation emails.
- [ ] Arabic language support.

## Author

Hossam Abuhamda

[LinkedIn](https://www.linkedin.com/in/hossam-abuhamda-45238a330/)
