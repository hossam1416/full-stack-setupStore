"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";

// A number that counts to its value: from 0 when it first appears, then from the old
// value to the new one whenever it changes (e.g. the cart total).
// `format` turns the number into text (default: a whole number).
// The number is a motion value, so React doesn't re-render on every frame.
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
