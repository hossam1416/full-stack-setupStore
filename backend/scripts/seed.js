// Fills the database with demo data: sections, categories, products, users and orders.
//
//   npm run seed             only runs when the store is empty
//   npm run seed -- --force  deletes the store data first (sections, categories, products,
//                            orders, carts, saved builds)
//   npm run seed -- --add    adds only the sections, categories and products that don't
//                            exist yet (matched by name). Deletes nothing, adds no orders.
//   npm run seed -- --update like --add, and also brings the existing PC parts up to date:
//                            builder categories get any new builder spec, and products get
//                            the specs of seedData.js. Price, stock, sales and photos are
//                            kept (the admin may have changed them). Deletes nothing.
// Users are never deleted: the demo accounts are added next to existing ones.
//
// The data lives in seedData.js. Products are validated with the same rules as the API,
// so the script stops with a clear message if a spec doesn't match its category.
import dotenv from "dotenv";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Section from "../models/Section.js";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import User from "../models/User.js";
import Order from "../models/Order.js";
import Cart from "../models/Cart.js";
import Build from "../models/Build.js";
import { getSpecsError, getProductFieldsError } from "../utils/productValidation.js";
import { SECTIONS, CATEGORIES, PRODUCTS, USERS, ORDERS, SHIPPING_ADDRESS } from "./seedData.js";

dotenv.config();

// Store data the seed replaces. Users are handled separately and never deleted.
const STORE_MODELS = [Order, Cart, Build, Product, Category, Section];
const DAY = 24 * 60 * 60 * 1000;

async function main() {
  const force = process.argv.includes("--force");
  const update = process.argv.includes("--update");
  const addOnly = update || process.argv.includes("--add");

  await mongoose.connect(process.env.MONGO_URI);
  console.log(`Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);

  if (!addOnly) await clearStore(force);

  // Each step reuses what already exists (same name) and creates the rest
  const sections = await createSections();
  const categories = await createCategories(sections, update);
  const products = await createProducts(categories, update);

  if (!addOnly) {
    const users = await createUsers();
    await createOrders(users.demo, products);
  }

  await printSummary();
}

// Refuses to touch a store that has data, unless --force is passed.
async function clearStore(force) {
  const counts = await Promise.all(STORE_MODELS.map((model) => model.countDocuments()));
  const total = counts.reduce((a, b) => a + b, 0);
  if (total === 0) return;

  if (!force) {
    const details = STORE_MODELS.map((model, i) => `${model.modelName}: ${counts[i]}`).join(", ");
    throw new Error(
      `The store is not empty (${details}).\n` +
        "Run `npm run seed -- --force` to delete the store data and seed again (users are kept).",
    );
  }

  await Promise.all(STORE_MODELS.map((model) => model.deleteMany({})));
  // Favorites point to products that no longer exist
  await User.updateMany({}, { favorites: [] });
  console.log(`Deleted ${total} existing documents`);
}

// -> { "PC Parts": sectionDoc, ... }
async function createSections() {
  const byName = {};
  for (const data of SECTIONS) {
    byName[data.name] =
      (await Section.findOne({ name: data.name })) ?? (await Section.create(data));
  }
  return byName;
}

// One by one (not insertMany) so the model hooks run: slugs and the builder specs.
// update: an existing builder category is saved again, so the model adds the builder
// specs it doesn't have yet (e.g. "Gaming Score")
async function createCategories(sections, update) {
  const byName = {};
  let updated = 0;
  for (const { section, ...data } of CATEGORIES) {
    const existing = await Category.findOne({ name: data.name });
    if (existing && update && existing.builderSlot) {
      const before = existing.specifications.length;
      await existing.save();
      if (existing.specifications.length !== before) updated += 1;
    }
    byName[data.name] =
      existing ?? (await Category.create({ ...data, section: sections[section]._id }));
  }
  if (update) console.log(`Categories with new builder specs: ${updated}`);
  return byName;
}

// -> { "AMD Ryzen 5 5600": productDoc, ... }
// update: existing products of builder categories get the specs of seedData.js
async function createProducts(categories, update) {
  const byName = {};
  let created = 0;
  let updated = 0;

  for (const [categoryName, products] of Object.entries(PRODUCTS)) {
    const category = categories[categoryName];
    if (!category) throw new Error(`Unknown category "${categoryName}" in seedData.js`);

    for (const product of products) {
      const error =
        getProductFieldsError(product) || getSpecsError(product.specs, category.specifications);
      if (error) throw new Error(`${product.name}: ${error}`);

      const existing = await Product.findOne({ name: product.name });
      if (existing) {
        if (update && category.builderSlot) {
          // the stored specs first, so a spec the admin filled in and the seed doesn't know stays
          existing.specs = { ...existing.specs, ...product.specs };
          await existing.save();
          updated += 1;
        }
        byName[product.name] = existing;
        continue;
      }

      byName[product.name] = await Product.create({ ...product, category: category._id });
      created += 1;
    }
  }

  console.log(`Products created: ${created}${update ? `, updated: ${updated}` : ""}`);
  return byName;
}

// -> { admin: userDoc, demo: userDoc }
// An account that already exists (same email) is reused as it is.
async function createUsers() {
  const byName = {};
  for (const { password, ...data } of USERS) {
    byName[data.username] =
      (await User.findOne({ email: data.email })) ??
      (await User.create({
        ...data,
        password: await bcrypt.hash(password, 10), // same as the register endpoint
      }));
  }
  return byName;
}

// Creates the orders and applies them to the products like the order controller does:
// stock goes down and `sold` goes up (cancelled orders don't count).
async function createOrders(user, products) {
  for (const { daysAgo, status, items } of ORDERS) {
    const orderItems = items.map(([name, quantity]) => {
      const product = products[name];
      if (!product) throw new Error(`Unknown product "${name}" in ORDERS`);
      return {
        product: product._id,
        quantity,
        priceAtPurchase: product.price,
        nameAtPurchase: product.name,
        imageAtPurchase: product.images[0] ?? "",
      };
    });

    const order = await Order.create({
      user: user._id,
      items: orderItems,
      totalPrice: orderItems.reduce((sum, i) => sum + i.priceAtPurchase * i.quantity, 0),
      status,
      shippingAddress: SHIPPING_ADDRESS,
    });

    // Backdate it (timestamps: false stops Mongoose from overwriting the dates)
    const date = new Date(Date.now() - daysAgo * DAY);
    await Order.updateOne({ _id: order._id }, { createdAt: date, updatedAt: date }, { timestamps: false });

    if (status === "cancelled") continue;
    for (const item of orderItems) {
      await Product.updateOne(
        { _id: item.product },
        { $inc: { stock: -item.quantity, sold: item.quantity } },
      );
    }
  }
}

async function printSummary() {
  const models = [...STORE_MODELS, User];
  const counts = await Promise.all(models.map((model) => model.countDocuments()));
  console.log("\nNow in the database:", models.map((model, i) => `${counts[i]} ${model.modelName}`).join(", "));
  console.log("\nDemo logins (local only):");
  for (const { email, password, role } of USERS) console.log(`  ${role.padEnd(8)} ${email}  /  ${password}`);
}

main()
  .catch((error) => {
    console.error(`\nSeed failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
