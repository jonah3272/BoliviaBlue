import { useLayoutEffect, useRef, useState } from 'react';
import { observeGuide, pilot } from '../utils/guidePilot.js';

export default function GuidePlacement({ language, observation }) {
  const mount = useRef(null);
  const iso = useRef(null);
  const [shown, show] = useState(false);
  useLayoutEffect(() => { iso.current = observation; }, [observation]);
  useLayoutEffect(() => observeGuide(pilot, mount.current, () => iso.current, () => show(true)), []);
  if (!pilot || (pilot.owner && !pilot.owner.isConnected && !mount.current)) return null;
  // A zero-height observation point in the holdout. Inside the preceding
  // answer so the parent's Tailwind space-y utilities add no control gap.
  if (!pilot.treatment) return <div ref={mount} style={{ height: 0 }} data-guide-control="" />;
  const label = language === 'en' ? 'Advertisements' : 'Anuncios';
  return (
    <aside className="google-anno-skip" data-guide-placement="" aria-label={shown ? label : undefined}
      style={{ paddingBlock: 32, paddingRight: 80 }}>
      <div style={{ maxWidth: 480, marginInline: 'auto', textAlign: 'center' }}>
        <div className="text-xs text-gray-600 dark:text-gray-300" style={{ minHeight: 24 }}>{shown ? label : null}</div>
        <div ref={mount} style={{ minHeight: 100 }} data-guide-mount="">
          {shown && pilot.c.mode === 'sponsor' && <div className="flex min-h-[100px] items-center justify-center border-y border-gray-300 text-base font-semibold break-all">
            {pilot.c.sponsor.trim()}
          </div>}
        </div>
      </div>
    </aside>
  );
}
