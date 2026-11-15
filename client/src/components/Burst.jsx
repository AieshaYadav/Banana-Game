// Code generated with AI assistance (Claude, Anthropic), declared per the CIS046-3 brief.
import { motion } from 'framer-motion';
import { useMemo } from 'react';

// Ring of banana-yellow crescents that fly outward when you win.
export default function Burst() {
  const pieces = useMemo(
    () => Array.from({ length: 16 }, (_, i) => {
      const angle = (i / 16) * Math.PI * 2;
      const distance = 90 + Math.random() * 70;
      return { x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, spin: Math.random() * 360 - 180, size: 0.7 + Math.random() * 0.7 };
    }),
    []
  );
  return (
    <div className="burst" aria-hidden="true">
      {pieces.map((p, i) => (
        <motion.span
          key={i}
          className="crescent"
          initial={{ x: 0, y: 0, opacity: 1, scale: 0 }}
          animate={{ x: p.x, y: p.y, opacity: 0, scale: p.size, rotate: p.spin }}
          transition={{ duration: 0.95, ease: 'easeOut' }}
        />
      ))}
    </div>
  );
}
