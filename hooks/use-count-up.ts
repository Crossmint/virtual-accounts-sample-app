"use client";

import { useEffect, useRef, useState } from "react";

/** Eases toward `target` on change. Starts at `from` when given, else at
 *  target with no first-render animation. */
export function useCountUp(target: number, duration = 500, from?: number) {
  const [value, setValue] = useState(from ?? target);
  const valueRef = useRef(from ?? target);

  useEffect(() => {
    const from = valueRef.current;
    if (from === target) return;

    let frame: number;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = from + (target - from) * eased;
      valueRef.current = next;
      setValue(next);
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);

  return value;
}
