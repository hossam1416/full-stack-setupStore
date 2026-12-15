import Build from "../models/Build.js";
import Category from "../models/Category.js";
import Product from "../models/Product.js";
import { BUILDER_SLOTS } from "../utils/builderSlots.js";
import { loadSelectedParts } from "../utils/builderParts.js";
import { runChecks, issuesWith } from "../utils/compatibility.js";
import { BUILDER_QUESTIONS } from "../utils/builderQuestions.js";
import { buildProfile } from "../utils/builderProfile.js";
import { recommend } from "../utils/recommender.js";
import { scoreProducts } from "../utils/performance.js";

export const getQuestions = (req, res) => {
  res.status(200).json(BUILDER_QUESTIONS);
};

export const recommendBuild = async (req, res) => {
  const profile = buildProfile(req.body?.answers);
  const result = await recommend(profile);

  res.status(200).json({
    profile: {
      goal: profile.goal,
      targets: profile.targets,
      importance: profile.importance,
      min: profile.min,
    },
    ...result,
  });
};

export const checkCompatibility = async (req, res) => {
  const parts = await loadSelectedParts(req.body?.components);
  const result = runChecks(parts);

  if (parts.cpu && parts.gpu) {
    const [cpus, gpus] = await Promise.all([
      Product.find({ category: parts.cpu.category._id }).lean(),
      Product.find({ category: parts.gpu.category._id }).lean(),
    ]);
    result.performance = {
      cpu: scoreProducts(cpus, "cpuGaming").get(parts.cpu._id.toString())?.score ?? null,
      gpu: scoreProducts(gpus, "gpu").get(parts.gpu._id.toString())?.score ?? null,
    };
  }

  res.status(200).json(result);
};

export const getSlotOptions = async (req, res) => {
  const { slot, components } = req.body ?? {};

  if (!BUILDER_SLOTS.includes(slot)) {
    return res.status(400).json({ message: "Unknown builder slot" });
  }

  const category = await Category.findOne({ builderSlot: slot });
  if (!category) return res.status(200).json([]);

  const [products, chosen] = await Promise.all([
    Product.find({ category: category._id })
      .sort({ price: 1 })
      .select("name slug price images brand specs stock")
      .lean(),
    loadSelectedParts(components),
  ]);

  res.status(200).json(
    products.map((product) => {
      const issues = issuesWith(chosen, slot, product);
      return { ...product, compatible: issues.length === 0, issues };
    }),
  );
};

export const getBuilds = async (req, res) => {
  const builds = await Build.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate(BUILDER_SLOTS.map((slot) => `components.${slot}`).join(" "));

  res.status(200).json(builds);
};

export const createBuild = async (req, res) => {
  const { name, components } = req.body ?? {};

  if (typeof name !== "string" || !name.trim()) {
    return res.status(400).json({ message: "Please provide a build name" });
  }

  const products = await loadSelectedParts(components);

  if (Object.keys(products).length === 0) {
    return res.status(400).json({ message: "Select at least one component" });
  }

  // the price comes from the database, not from the user
  const totalPrice = Object.values(products).reduce((sum, product) => sum + product.price, 0);

  const build = await Build.create({
    user: req.user._id,
    name: name.trim(),
    // save only the product ids: { cpu: id, gpu: id }
    components: Object.fromEntries(
      Object.entries(products).map(([slot, product]) => [slot, product._id]),
    ),
    totalPrice,
  });

  res.status(201).json(build);
};

export const deleteBuild = async (req, res) => {
  const build = await Build.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!build) {
    return res.status(404).json({ message: "Build not found" });
  }

  res.status(200).json({ message: "Build deleted successfully" });
};
