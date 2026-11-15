// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { animate } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';

// Number that rolls up to its new value.
export default function CountUp({ value, from }) {
  const [shown, setShown] = useState(from ?? value);
  const last = useRef(from ?? value);

  useEffect(() => {
    const start = last.current;
    last.current = value;
    const controls = animate(start, value, { duration: 0.9, ease: 'easeOut', onUpdate: (v) => setShown(Math.round(v)) });
    return () => controls.stop();
  }, [value]);

  return <span>{shown.toLocaleString()}</span>;
}
