"use client";

import { motion, useReducedMotion } from "framer-motion";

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
