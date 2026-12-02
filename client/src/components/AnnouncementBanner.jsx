// Code generated with AI assistance (Gemini / Claude), declared per the CIS046-3 brief.
import { useEffect, useState } from 'react';
import { api } from '../api.js';

const ICON = {
  info: '📣',
  event: '🏆',
  warning: '⚠️',
};

export default function AnnouncementBanner() {
  const [items, setItems] = useState([]);

  useEffect(() => {
    let active = true;
    api.announcements()
      .then((d) => { if (active) setItems(d.announcements || []); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="ann-stack" aria-label="Announcements">
      {items.map((a) => (
        <div key={a.id} className={`ann-banner level-${a.level}`} role="status">
          <span className="ann-icon" aria-hidden="true">{ICON[a.level] ?? '📣'}</span>
          <div className="ann-copy">
            <strong>{a.title}</strong>
            <span>{a.body}</span>
          </div>
        </div>
      ))}
    </div>
  );
}
