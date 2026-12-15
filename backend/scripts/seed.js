// npm run seed              fill an empty store
// npm run seed -- --force   delete the store data first
// npm run seed -- --add     add only what is missing
// npm run seed -- --update  like --add, and update the specs of the PC parts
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

const STORE_MODELS = [Order, Cart, Build, Product, Category, Section];
const DAY = 24 * 60 * 60 * 1000;

async function main() {
  const force = process.argv.includes("--force");
  const update = process.argv.includes("--update");
  const addOnly = update || process.argv.includes("--add");

  await mongoose.connect(process.env.MONGO_URI);
  console.log(`Connected to ${mongoose.connection.host}/${mongoose.connection.name}`);

  if (!addOnly) await clearStore(force);

  const sections = await createSections();
  const categories = await createCategories(sections, update);
  const products = await createProducts(categories, update);

  if (!addOnly) {
    const users = await createUsers();
    await createOrders(users.demo, products);
  }

  await printSummary();
}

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
  await User.updateMany({}, { favorites: [] });
  console.log(`Deleted ${total} existing documents`);
}

async function createSections() {
  const byName = {};
  for (const data of SECTIONS) {
    byName[data.name] =
      (await Section.findOne({ name: data.name })) ?? (await Section.create(data));
  }
  return byName;
}

// one by one, because insertMany doesn't run the save hooks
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
          // keep the specs that the admin added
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

async function createUsers() {
  const byName = {};
  for (const { password, ...data } of USERS) {
    byName[data.username] =
      (await User.findOne({ email: data.email })) ??
      (await User.create({
        ...data,
        password: await bcrypt.hash(password, 10),
      }));
  }
  return byName;
}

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

    // old dates, so the orders don't all look new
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
