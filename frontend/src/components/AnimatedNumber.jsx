"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";

// motion value, so React doesn't render on every frame
export default function AnimatedNumber({ value, format = Math.round, duration = 0.6 }) {
  const reduceMotion = useReducedMotion();
  const current = useMotionValue(reduceMotion ? value : 0);
  const text = useTransform(current, (v) => format(v));

  useEffect(() => {
    const controls = animate(current, value, {
      duration: reduceMotion ? 0 : duration,
      ease: "easeOut",
    });
    return () => controls.stop();
  }, [current, value, duration, reduceMotion]);

  return <motion.span>{text}</motion.span>;
}
