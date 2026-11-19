"use client";

import Link from "next/link";
import { Box, Container, IconButton, Typography } from "@mui/material";
import InstagramIcon from "@mui/icons-material/Instagram";
import FacebookIcon from "@mui/icons-material/Facebook";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import PaymentsOutlinedIcon from "@mui/icons-material/PaymentsOutlined";
import FactCheckOutlinedIcon from "@mui/icons-material/FactCheckOutlined";
import MailOutlinedIcon from "@mui/icons-material/MailOutlined";
import Logo from "@/components/Logo";
import MonoLabel from "@/components/MonoLabel";
import { loginHref } from "@/components/AuthGuards";
import { DELIVERY_FEE, FREE_DELIVERY_FROM, formatPrice } from "@/utils/format";
import { HAIRLINE } from "@/theme/patterns";

const CONTACT_EMAIL = "22graduationproject@gmail.com";

// Site footer. The header already has the shop sections, the tools and the account
// menu, so the footer doesn't repeat them: it says how the store works
// (delivery, payment, checked builds, contact), then a thin line with © and a few links.
// variant "public" (landing page): links go through login.
export default function Footer({ variant = "store" }) {
  const isPublic = variant === "public";
  const link = (href) => (isPublic ? loginHref(href) : href);

  const facts = [
    {
      icon: <LocalShippingOutlinedIcon />,
      title: `Free delivery over ${formatPrice(FREE_DELIVERY_FROM)}`,
      text: `${formatPrice(DELIVERY_FEE)} below that, to every city in Jordan`,
    },
    {
      icon: <PaymentsOutlinedIcon />,
      title: "Cash on delivery",
      text: "Pay when your order arrives",
    },
    {
      icon: <FactCheckOutlinedIcon />,
      title: "Compatibility-checked builds",
      text: "The PC Builder checks every part against the others",
    },
    {
      icon: <MailOutlinedIcon />,
      title: (
        <Box
          component="a"
          href={`mailto:${CONTACT_EMAIL}`}
          sx={{
            color: "inherit",
            textDecoration: "none",
            wordBreak: "break-all",
            "&:hover": { color: "primary.main" },
          }}
        >
          {CONTACT_EMAIL}
        </Box>
      ),
      text: "Questions about an order or a build",
    },
  ];

  const links = [
    { label: "PC Builder", href: link("/builder") },
    { label: "Compare", href: link("/compare") },
    ...(isPublic ? [] : [{ label: "My orders", href: "/account/orders" }]),
  ];

  return (
    <Box component="footer" sx={{ borderTop: HAIRLINE, bgcolor: "background.paper" }}>
      <Container
        maxWidth="lg"
        sx={{
          display: "grid",
          gridTemplateColumns: { md: "1fr 2.4fr" },
          gap: { xs: 3, md: 6 },
          py: { xs: 3.5, md: 4 },
        }}
      >
        <Brand />
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            columnGap: 4,
            rowGap: 2.5,
          }}
        >
          {facts.map((fact, i) => (
            <Fact key={i} {...fact} />
          ))}
        </Box>
      </Container>

      <Box sx={{ borderTop: HAIRLINE }}>
        <Container
          maxWidth="lg"
          sx={{
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 1.5,
            py: 1.75,
          }}
        >
          <MonoLabel sx={{ textTransform: "none" }}>
            © {new Date().getFullYear()} SetupStore
          </MonoLabel>
          <Box component="nav" sx={{ display: "flex", gap: 2.5 }}>
            {links.map(({ label, href }) => (
              <Box
                key={label}
                component={Link}
                href={href}
                sx={{
                  fontSize: 14,
                  color: "text.secondary",
                  textDecoration: "none",
                  "&:hover": { color: "primary.main" },
                }}
              >
                {label}
              </Box>
            ))}
          </Box>
        </Container>
      </Box>
    </Box>
  );
}

// The logo, one line about the store, the social icons.
function Brand() {
  return (
    <Box>
      <Logo height={28} />
      <Typography variant="body2" color="text.secondary" sx={{ mt: 1.25, maxWidth: 280 }}>
        PC parts, prebuilt PCs and setup furniture, delivered across Jordan.
      </Typography>
      <Box sx={{ display: "flex", gap: 0.5, mt: 1, ml: -1 }}>
        {/* Placeholders: the store has no social pages yet, so these don't link anywhere */}
        <SocialIcon label="Instagram">
          <InstagramIcon fontSize="small" />
        </SocialIcon>
        <SocialIcon label="Facebook">
          <FacebookIcon fontSize="small" />
        </SocialIcon>
      </Box>
    </Box>
  );
}

function SocialIcon({ label, children }) {
  return (
    <IconButton
      aria-label={label}
      title={label}
      size="small"
      sx={{ color: "text.secondary", "&:hover": { color: "primary.main" } }}
    >
      {children}
    </IconButton>
  );
}

// One fact: a small blue icon, a bold line, a grey line under it.
function Fact({ icon, title, text }) {
  return (
    <Box
      sx={{
        display: "flex",
        gap: 1.5,
        alignItems: "flex-start",
        "& > svg": { fontSize: 22, color: "primary.main", mt: "2px", flexShrink: 0 },
      }}
    >
      {icon}
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="body2" fontWeight={600}>
          {title}
        </Typography>
        <Typography variant="body2" color="text.secondary">
          {text}
        </Typography>
      </Box>
    </Box>
  );
}
