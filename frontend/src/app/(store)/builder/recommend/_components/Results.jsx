"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Box, Button, Typography } from "@mui/material";
import CheckCircleOutlinedIcon from "@mui/icons-material/CheckCircleOutlined";
import ErrorOutlinedIcon from "@mui/icons-material/ErrorOutlined";
import { buildService } from "@/services/buildService";
import { useShop } from "@/context/ShopContext";
import MonoLabel from "@/components/MonoLabel";
import FadeIn from "@/components/FadeIn";
import { BUILDER_SLOTS } from "@/utils/builderSlots";
import { formatPrice } from "@/utils/format";
import { FONTS } from "@/theme/theme";
import { HAIRLINE } from "@/theme/patterns";
import { saveDraft, toComponents } from "../../_components/draft";

const TIERS = {
  budget: { title: "Save money", text: "Clearly cheaper, still meets your needs" },
  best: { title: "Best for your budget", text: "The strongest build within your budget" },
  premium: { title: "Worth the extra", text: "A bit over budget, clearly stronger" },
};

// The answer of POST /builder/recommend: notes on top, then a card per build.
// When nothing fits, the reasons and a way back to the questions.
export default function Results({ result, onRestart }) {
  const { results, notes, missing } = result;

  return (
    <Box>
      {notes.length > 0 && (
        <Box sx={{ mb: 3, display: "grid", gap: 1 }}>
          {notes.map((note) => (
            <Alert key={note} severity="info" variant="outlined">
              {note}
            </Alert>
          ))}
        </Box>
      )}

      {results.length === 0 ? (
        <Box>
          {missing.map((reason) => (
            <Alert key={reason} severity="warning" sx={{ mb: 1 }}>
              {reason}
            </Alert>
          ))}
          <Button variant="contained" onClick={onRestart} sx={{ mt: 2 }}>
            Change my answers
          </Button>
        </Box>
      ) : (
        <>
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { md: `repeat(${results.length}, minmax(0, 1fr))` },
              gap: 2,
              alignItems: "start",
            }}
          >
            {results.map((build, i) => (
              <FadeIn key={build.tier} delay={i * 0.1}>
                <BuildCard build={build} />
              </FadeIn>
            ))}
          </Box>
          <Button onClick={onRestart} sx={{ mt: 3 }}>
            Change my answers
          </Button>
        </>
      )}
    </Box>
  );
}

// One recommended build: price, each part with why it was chosen, compatibility, actions
function BuildCard({ build }) {
  const tier = TIERS[build.tier];
  const highlight = build.tier === "best";
  const slots = BUILDER_SLOTS.filter((slot) => build.components[slot.key]);
  const products = Object.fromEntries(
    slots.map((slot) => [slot.key, build.components[slot.key].product]),
  );
  // Parts the user already has: in the build (and in Customize / Save), not in the price or cart
  const toBuy = slots
    .filter((slot) => !build.components[slot.key].owned)
    .map((slot) => products[slot.key]);
  const ownedCount = slots.length - toBuy.length;

  return (
    <Box
      sx={{
        border: highlight ? 2 : 1,
        borderColor: highlight ? "primary.main" : "divider",
        borderRadius: 1,
        bgcolor: "background.paper",
      }}
    >
      <Box sx={{ p: 2.5, borderBottom: HAIRLINE }}>
        <MonoLabel color="primary.main">/ {tier.title}</MonoLabel>
        <Typography sx={{ fontFamily: FONTS.mono, fontSize: 28, mt: 0.5 }}>
          {formatPrice(build.totalPrice)}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {tier.text}
        </Typography>
        {ownedCount > 0 && (
          <MonoLabel sx={{ textTransform: "none", mt: 0.5 }}>
            + {ownedCount} {ownedCount === 1 ? "part" : "parts"} you already have
          </MonoLabel>
        )}
      </Box>

      <Box sx={{ px: 2.5, py: 1 }}>
        {slots.map((slot) => {
          const { product, reason, owned } = build.components[slot.key];
          return (
            <Box key={slot.key} sx={{ py: 1.25, "& + &": { borderTop: HAIRLINE } }}>
              <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
                <MonoLabel sx={{ fontSize: 11 }}>{slot.label}</MonoLabel>
                {owned ? (
                  <MonoLabel color="primary.main" sx={{ fontSize: 11 }}>
                    Yours
                  </MonoLabel>
                ) : (
                  <MonoLabel sx={{ fontSize: 11, textTransform: "none" }}>
                    {formatPrice(product.price)}
                  </MonoLabel>
                )}
              </Box>
              <Typography
                component={Link}
                href={`/products/${product.slug}`}
                variant="body2"
                fontWeight={600}
                sx={{
                  display: "block",
                  color: "text.primary",
                  textDecoration: "none",
                  "&:hover": { color: "primary.main" },
                }}
              >
                {product.name}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {reason}
              </Typography>
            </Box>
          );
        })}
      </Box>

      <Compatibility compatibility={build.compatibility} />

      <Box sx={{ p: 2.5, borderTop: HAIRLINE, display: "grid", gap: 1 }}>
        <Customize products={products} />
        <AddAllToCart products={toBuy} />
        <SaveBuild name={tier.title} components={toComponents(products)} />
      </Box>
    </Box>
  );
}

function Compatibility({ compatibility }) {
  const problems = compatibility.checks.filter((c) => !c.compatible);

  return (
    <Box sx={{ px: 2.5, py: 1.5, borderTop: HAIRLINE }}>
      {problems.length === 0 ? (
        <Box sx={{ display: "flex", gap: 1, alignItems: "center" }}>
          <CheckCircleOutlinedIcon sx={{ fontSize: 18, color: "success.main" }} />
          <Typography variant="body2">
            All {compatibility.checks.length} compatibility checks passed
          </Typography>
        </Box>
      ) : (
        problems.map((c) => (
          <Box key={c.pair} sx={{ display: "flex", gap: 1 }}>
            <ErrorOutlinedIcon sx={{ fontSize: 18, color: "error.main" }} />
            <Typography variant="body2" color="error.main">
              {c.reason}
            </Typography>
          </Box>
        ))
      )}
      {compatibility.estimatedPower > 0 && (
        <MonoLabel sx={{ textTransform: "none" }}>
          ≈ {compatibility.estimatedPower}W power draw
        </MonoLabel>
      )}
    </Box>
  );
}

// Opens the build in the manual builder, to swap any part
function Customize({ products }) {
  const router = useRouter();
  return (
    <Button
      variant="contained"
      onClick={() => {
        saveDraft(products);
        router.push("/builder/manual");
      }}
    >
      Customize this build
    </Button>
  );
}

// Adds every part to the cart, one after another (parts out of stock are skipped)
function AddAllToCart({ products }) {
  const { addToCart } = useShop();
  const [state, setState] = useState({ status: "idle", added: 0 });

  async function addAll() {
    setState({ status: "adding", added: 0 });
    let added = 0;
    for (const product of products) {
      try {
        await addToCart(product._id);
        added += 1;
      } catch {
        // out of stock, or the cart already holds all of it: skip it
      }
    }
    setState({ status: "done", added });
  }

  if (state.status === "done") {
    return (
      <Button component={Link} href="/cart" variant="outlined" color="success">
        Added {state.added} to cart · Go to cart
      </Button>
    );
  }
  return (
    <Button variant="outlined" onClick={addAll} loading={state.status === "adding"}>
      Add all to cart
    </Button>
  );
}

// Saves the build under the tier's name ("Best for your budget")
function SaveBuild({ name, components }) {
  const [state, setState] = useState({ saving: false, saved: false, error: "" });

  async function save() {
    setState({ saving: true, saved: false, error: "" });
    try {
      await buildService.save(name, components);
      setState({ saving: false, saved: true, error: "" });
    } catch (err) {
      setState({ saving: false, saved: false, error: err.message });
    }
  }

  if (state.saved) {
    return (
      <Button component={Link} href="/account/builds" color="success">
        Saved · View my builds
      </Button>
    );
  }
  return (
    <>
      {state.error && <Alert severity="error">{state.error}</Alert>}
      <Button onClick={save} loading={state.saving}>
        Save build
      </Button>
    </>
  );
}
