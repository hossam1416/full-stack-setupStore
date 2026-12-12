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
import CaseBlueprint from "../../manual/_components/CaseBlueprint";

const TIERS = {
  budget: { title: "Save money", text: "Clearly cheaper, still meets your needs" },
  best: { title: "Best for your budget", text: "Everything you need, without overspending" },
  premium: { title: "Worth the extra", text: "A bit over budget, clearly stronger" },
  // only when "best" leaves a big part of the budget (build.summary says what it adds)
  max: { title: "Most powerful for your budget", text: "Uses your budget for more power" },
};

// What each coverage bar measures (the keys of build.coverage)
const COVERAGE_LABELS = {
  gpu: "Graphics",
  cpuGaming: "CPU · games",
  cpuMulti: "CPU · multi-core",
};

// The answer of POST /builder/recommend: what the builds are made for, the notes,
// then a card per build. When nothing fits, the reasons and a way back to the questions.
export default function Results({ result, onRestart }) {
  const { results, notes, missing, profile } = result;

  return (
    <Box>
      {profile?.goal && (
        <Box sx={{ mb: 3 }}>
          <MonoLabel color="primary.main">/ Built for</MonoLabel>
          <Typography variant="h4" sx={{ fontSize: { xs: 22, md: 26 }, mt: 0.5 }}>
            {profile.goal.charAt(0).toUpperCase() + profile.goal.slice(1)}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            The bars show how much of what you need each build reaches (100% = exactly enough).
          </Typography>
        </Box>
      )}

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
      <Box sx={{ p: 1.5, borderBottom: HAIRLINE }}>
        <CaseBlueprint parts={products} onPickSlot={() => {}} />
      </Box>

      <Box sx={{ p: 2.5, borderBottom: HAIRLINE }}>
        <MonoLabel color="primary.main">/ {tier.title}</MonoLabel>
        <Typography sx={{ fontFamily: FONTS.mono, fontSize: 28, mt: 0.5 }}>
          {formatPrice(build.totalPrice)}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {tier.text}
        </Typography>
        {build.summary && (
          <Typography variant="body2" sx={{ mt: 1 }}>
            {build.summary}
          </Typography>
        )}
        {ownedCount > 0 && (
          <MonoLabel sx={{ textTransform: "none", mt: 0.5 }}>
            + {ownedCount} {ownedCount === 1 ? "part" : "parts"} you already have
          </MonoLabel>
        )}
      </Box>

      {build.coverage && Object.keys(build.coverage).length > 0 && (
        <Coverage coverage={build.coverage} />
      )}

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

// One bar per need: green when reached, orange when close, red when far below.
// Above 100% the bar is full and the number says by how much.
function Coverage({ coverage }) {
  return (
    <Box sx={{ px: 2.5, py: 1.5, borderBottom: HAIRLINE, display: "grid", gap: 1 }}>
      {Object.entries(coverage).map(([key, pct]) => {
        const color = pct >= 100 ? "success.main" : pct >= 80 ? "warning.main" : "error.main";
        return (
          <Box
            key={key}
            sx={{
              display: "grid",
              gridTemplateColumns: "110px 1fr 48px",
              gap: 1,
              alignItems: "center",
            }}
          >
            <MonoLabel sx={{ fontSize: 11 }}>{COVERAGE_LABELS[key] ?? key}</MonoLabel>
            <Box sx={{ height: 6, borderRadius: 3, bgcolor: "divider", overflow: "hidden" }}>
              <Box
                sx={{
                  height: "100%",
                  width: `${Math.min(pct, 100)}%`,
                  bgcolor: color,
                  transition: "width 0.6s",
                }}
              />
            </Box>
            <MonoLabel color={color} sx={{ fontSize: 11, textAlign: "right" }}>
              {pct}%
            </MonoLabel>
          </Box>
        );
      })}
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
