"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Box, Button, ButtonBase, Skeleton, Stack, Typography } from "@mui/material";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import { useAuth } from "@/context/AuthContext";
import MonoLabel from "@/components/MonoLabel";
import AnimatedNumber from "@/components/AnimatedNumber";
import OrderProgress from "@/components/OrderProgress";
import { formatPrice } from "@/utils/format";
import { HAIRLINE, PHOTO_HOVER, PHOTO_OUTLINE, PHOTO_SCRIM, tint } from "@/theme/patterns";
import { FONTS } from "@/theme/theme";

// Photos behind the greeting, shown one after another. Replace them here.
// next/image resizes them, so large originals are fine.
const PHOTOS = [
  "/images/hero-setup.jpg",
  "/images/gaming pc setup rgb_1.jpg",
  "/images/gaming pc setup rgb_2.jpg",
  "/images/gaming pc setup rgb_3.jpg",
  "/images/gaming pc setup rgb_4.jpg",
  "/images/gaming pc setup rgb_.jpg",
];
const PHOTO_SECONDS = 6; // how long each photo stays
const FADE_SECONDS = 1.2;
// How blurred the photo is in the empty space beside the card (light mode: less, so the
// brightened photo keeps some shape; dark mode: more)
const SIDE_BLUR_LIGHT_PX = 24;
const SIDE_BLUR_DARK_PX = 48;

// Top of the dashboard: greeting + shortcuts over a slideshow of setups, then a strip
// with the user's numbers (they count up), then the latest order.
// Behind the card, the same photo fills the empty space on both sides of the screen, blurred.
// `overview` comes from the page (null while loading).
export default function Welcome({ overview }) {
  const { user } = useAuth();
  const [current, setCurrent] = useSlideshow();

  const stats = [
    { label: "In cart", value: overview?.cartItems, href: "/cart" },
    {
      label: "Active orders",
      value: overview?.activeOrders,
      href: "/account/orders",
    },
    { label: "Favorites", value: overview?.favorites, href: "/favorites" },
    {
      label: "Saved builds",
      value: overview?.savedBuilds,
      href: "/account/builds",
    },
  ];

  return (
    <Box sx={{ position: "relative" }}>
      <SideGlow current={current} />
      <Box
        sx={{
          position: "relative",
          border: 1,
          borderColor: "divider",
          borderRadius: 1,
          bgcolor: "background.paper",
          overflow: "hidden",
        }}
      >
        <Box
          sx={{
            position: "relative",
            display: "flex",
            alignItems: "center",
            minHeight: { xs: 300, md: 380 },
            p: { xs: 3, md: 5 },
            pb: { xs: 6, md: 6 }, // room for the photo dots
            bgcolor: "grey.900",
          }}
        >
          <Slideshow current={current} onPick={setCurrent} />

          <Box sx={{ position: "relative" }}>
            <Typography
              variant="h3"
              sx={{ fontSize: { xs: 28, md: 40 }, color: "common.white", mt: 0.5, mb: 3 }}
            >
              {greeting()}, {user?.username}.
            </Typography>
            <Stack direction="row" spacing={1.5} sx={{ flexWrap: "wrap", rowGap: 1.5 }}>
              <Button
                component={Link}
                href="/products"
                variant="contained"
                endIcon={<ArrowForwardIcon />}
              >
                Browse the shop
              </Button>
              <Button
                component={Link}
                href="/builder"
                variant="outlined"
                sx={{
                  color: "common.white",
                  borderColor: PHOTO_OUTLINE,
                  "&:hover": { borderColor: "common.white", bgcolor: PHOTO_HOVER },
                }}
              >
                Open PC Builder
              </Button>
            </Stack>
          </Box>
        </Box>

        {/* The user's numbers: a full-width strip under the photos */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" },
            overflow: "hidden",
            // lines between the cells (the -1px hides the ones on the outer edge)
            "& > *": { borderLeft: HAIRLINE, borderTop: HAIRLINE, ml: "-1px", mt: "-1px" },
          }}
        >
          {stats.map((stat) => (
            <StatCell key={stat.label} {...stat} />
          ))}
        </Box>

        {overview?.lastOrder && <LastOrder order={overview.lastOrder} />}
      </Box>
    </Box>
  );
}

// Which photo is shown (the card and the glow beside it show the same one).
// A timeout, not an interval: picking a photo with a dot restarts the wait.
// With reduced motion: the first photo only.
function useSlideshow() {
  const reduceMotion = useReducedMotion();
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const timer = setTimeout(
      () => setCurrent((i) => (i + 1) % PHOTOS.length),
      PHOTO_SECONDS * 1000,
    );
    return () => clearTimeout(timer);
  }, [current, reduceMotion]);

  return [current, setCurrent];
}

// Behind the card, from one edge of the screen to the other: the current photo, very
// blurred, fading out at the top and bottom. It only shows in the empty space on both
// sides (the card covers the middle), so the page around the card takes its colors.
function SideGlow({ current }) {
  return (
    <Box
      aria-hidden
      sx={(theme) => ({
        position: "absolute",
        top: -48,
        bottom: -48,
        left: "calc(50% - 50vw)",
        width: "100vw",
        overflow: "hidden",
        pointerEvents: "none",
        // Light mode: the photos are dark, and a dark blur on a light page looks like a gray
        // stain. Brighter and more saturated, it keeps only the photo's colors (the red and
        // orange of the lights). Dark mode shows the photo as it is.
        opacity: 0.45,
        filter: "saturate(1.9) brightness(1.7)",
        "--side-blur": `${SIDE_BLUR_LIGHT_PX}px`,
        maskImage: "linear-gradient(to bottom, transparent, black 18%, black 82%, transparent)",
        ...theme.applyStyles("dark", {
          opacity: 0.7,
          filter: "none",
          "--side-blur": `${SIDE_BLUR_DARK_PX}px`,
        }),
      })}
    >
      {PHOTOS.map((src, i) => (
        <motion.div
          key={src}
          // scaled up so the blurred edges stay outside the screen
          style={{ position: "absolute", inset: 0, scale: 1.2, filter: "blur(var(--side-blur))" }}
          initial={false}
          animate={{ opacity: i === current ? 1 : 0 }}
          transition={{ duration: FADE_SECONDS }}
        >
          {/* same size as the card's photos, so the browser reuses the same file */}
          <Image
            src={src}
            alt=""
            fill
            loading="eager"
            sizes="(max-width: 1280px) 100vw, 1280px"
            style={{ objectFit: "cover" }}
          />
        </motion.div>
      ))}
    </Box>
  );
}

// The photos, stacked: the current one fades in and slowly zooms, the others wait
// (already loaded, so a change never shows an empty frame). On top: a dark scrim so
// the text reads. Dots pick a photo.
// With reduced motion: no zoom.
function Slideshow({ current, onPick }) {
  const reduceMotion = useReducedMotion();

  return (
    <>
      <Box aria-hidden sx={{ position: "absolute", inset: 0, overflow: "hidden" }}>
        {PHOTOS.map((src, i) => {
          const active = i === current;
          return (
            <motion.div
              key={src}
              style={{ position: "absolute", inset: 0 }}
              initial={false}
              animate={{ opacity: active ? 1 : 0, scale: active && !reduceMotion ? 1.08 : 1 }}
              transition={{
                opacity: { duration: FADE_SECONDS },
                // zoom while shown; reset only after it has faded out
                scale: active
                  ? { duration: PHOTO_SECONDS + FADE_SECONDS, ease: "linear" }
                  : { duration: 0, delay: FADE_SECONDS },
              }}
            >
              <Image
                src={src}
                alt=""
                fill
                // the first one is needed right away; the others load now, not when shown
                preload={i === 0}
                loading="eager"
                sizes="(max-width: 1280px) 100vw, 1280px"
                style={{ objectFit: "cover" }}
              />
            </motion.div>
          );
        })}
        <Box sx={{ position: "absolute", inset: 0, background: PHOTO_SCRIM }} />
      </Box>

      {!reduceMotion && (
        <Box
          sx={{
            position: "absolute",
            left: { xs: 24, md: 40 },
            bottom: 20,
            display: "flex",
            gap: 0.75,
          }}
        >
          {PHOTOS.map((src, i) => (
            <ButtonBase
              key={src}
              onClick={() => onPick(i)}
              aria-label={`Photo ${i + 1} of ${PHOTOS.length}`}
              aria-current={i === current}
              sx={{
                width: i === current ? 24 : 8,
                height: 4,
                borderRadius: 0.5,
                bgcolor: i === current ? "primary.main" : PHOTO_OUTLINE,
                transition: "width 0.3s, background-color 0.3s",
              }}
            />
          ))}
        </Box>
      )}
    </>
  );
}

// "Good morning" / "Good afternoon" / "Good evening" from the user's own clock
function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function StatCell({ label, value, href }) {
  return (
    <Box
      component={Link}
      href={href}
      sx={{
        px: { xs: 3, md: 4 },
        py: 2,
        color: "text.primary",
        textDecoration: "none",
        transition: "background-color 0.2s",
        "&:hover": {
          bgcolor: tint(),
        },
      }}
    >
      <Typography
        sx={{
          fontFamily: FONTS.mono,
          fontSize: 24,
          fontWeight: 500,
          lineHeight: 1.3,
        }}
      >
        {value === undefined ? (
          <Skeleton width={28} />
        ) : (
          <AnimatedNumber value={value} duration={0.8} />
        )}
      </Typography>
      <MonoLabel sx={{ fontSize: 11 }}>{label}</MonoLabel>
    </Box>
  );
}

// A slim strip under the band: the latest order and where it is.
function LastOrder({ order }) {
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const date = new Date(order.createdAt).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
  });

  return (
    <Box
      sx={{
        display: "grid",
        gridTemplateColumns: { xs: "1fr", md: "auto 1fr auto" },
        alignItems: "center",
        gap: { xs: 2, md: 5 },
        px: { xs: 3, md: 4 },
        py: 2.5,
        borderTop: HAIRLINE,
      }}
    >
      <Box>
        <MonoLabel color="primary.main">/ Latest order</MonoLabel>
        <Typography fontWeight={600}>
          #{order._id.slice(-6).toUpperCase()}{" "}
          <MonoLabel sx={{ ml: 1 }}>
            {date} · {itemCount} {itemCount === 1 ? "item" : "items"} ·{" "}
            {formatPrice(order.totalPrice)}
          </MonoLabel>
        </Typography>
      </Box>

      <OrderProgress status={order.status} />

      <Button
        component={Link}
        href="/account/orders"
        size="small"
        endIcon={<ArrowForwardIcon />}
        sx={{ justifySelf: "start" }}
      >
        All orders
      </Button>
    </Box>
  );
}
