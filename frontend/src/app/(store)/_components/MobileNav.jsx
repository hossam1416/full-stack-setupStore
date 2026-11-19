"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Box, Collapse, Divider, Drawer, List, ListItemButton, ListItemText } from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import { useApi } from "@/hooks/useApi";
import { sectionService } from "@/services/sectionService";
import Logo from "@/components/Logo";
import MonoLabel from "@/components/MonoLabel";
import { tint } from "@/theme/patterns";

// Side drawer for phones: the main links, then every section with its categories
// (tap a section to open it). The links and isActive come from the Header.
export default function MobileNav({ open, onClose, links, isActive }) {
  const pathname = usePathname();
  const { data: sections } = useApi(() => sectionService.listWithCategories());
  const [openSection, setOpenSection] = useState(null);

  // Same look as the desktop links: blue line on the left edge for the current page
  const linkSx = (active) => ({
    borderLeft: 2,
    borderColor: active ? "primary.main" : "transparent",
    bgcolor: active ? tint() : "transparent",
  });

  return (
    <Drawer anchor="left" open={open} onClose={onClose}>
      <Box sx={{ width: 280, py: 2 }}>
        <Box sx={{ px: 2, mb: 2 }} onClick={onClose}>
          <Logo href="/dashboard" height={30} />
        </Box>

        <List disablePadding>
          {[...links, { label: "Favorites", href: "/favorites" }].map(({ label, href }) => (
            <ListItemButton
              key={href}
              component={Link}
              href={href}
              onClick={onClose}
              sx={linkSx(isActive(pathname, href))}
            >
              <ListItemText primary={label} slotProps={{ primary: { fontWeight: 600 } }} />
            </ListItemButton>
          ))}
        </List>

        {sections?.length > 0 && (
          <>
            <Divider sx={{ my: 2 }} />
            <MonoLabel sx={{ px: 2 }} color="primary.main">
              / Shop by section
            </MonoLabel>
            <List disablePadding sx={{ mt: 1 }}>
              {sections.map((section) => {
                const expanded = openSection === section._id;
                return (
                  <Box key={section._id}>
                    <ListItemButton onClick={() => setOpenSection(expanded ? null : section._id)}>
                      <ListItemText primary={section.name} />
                      <ExpandMoreIcon
                        sx={{
                          transition: "transform 0.2s",
                          transform: expanded ? "rotate(180deg)" : "none",
                        }}
                      />
                    </ListItemButton>
                    <Collapse in={expanded}>
                      {section.categories.map((category) => (
                        <ListItemButton
                          key={category._id}
                          component={Link}
                          href={`/products?category=${category.slug}`}
                          onClick={onClose}
                          sx={{ pl: 4 }}
                        >
                          <ListItemText
                            primary={category.name}
                            slotProps={{ primary: { color: "text.secondary", fontSize: 14 } }}
                          />
                        </ListItemButton>
                      ))}
                    </Collapse>
                  </Box>
                );
              })}
            </List>
          </>
        )}
      </Box>
    </Drawer>
  );
}
