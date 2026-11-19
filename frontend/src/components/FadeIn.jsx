"use client";

import { motion, useReducedMotion } from "framer-motion";

// The site's one entrance animation: fade in while sliding up a little.
// - inView: wait until the element scrolls into view (for sections lower on the page)
// - delay: stagger several items (0, 0.1, 0.2...)
// Users who turned off animations in their OS settings just see the content.
export default function FadeIn({ children, delay = 0, y = 16, inView = false, ...props }) {
  const reduceMotion = useReducedMotion();

  const hidden = { opacity: 0, y: reduceMotion ? 0 : y };
  const shown = { opacity: 1, y: 0 };

  return (
    <motion.div
      initial={hidden}
      {...(inView
        ? { whileInView: shown, viewport: { once: true, margin: "-60px" } }
        : { animate: shown })}
      transition={{ duration: 0.5, delay, ease: "easeOut" }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
