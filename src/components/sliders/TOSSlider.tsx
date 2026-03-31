import { useState, useRef, useCallback, useEffect } from 'react';
import { SliderProps } from '../../types';

const ABSURD_CLAUSES = [
  'The User hereby acknowledges that Volume Level 47% is the intellectual property of VolumeCorp International.',
  'Any volume adjustment exceeding 3% per calendar day requires written approval from the Chief Volume Officer.',
  'The User agrees not to reverse-engineer, decompile, or disassemble any volume level.',
  'VolumeCorp reserves the right to adjust your volume at any time without notice.',
  'By scrolling past this paragraph, you consent to having your volume preferences shared with our advertising partners.',
  'The User waives all rights to silence. Silence is licensed separately under the Premium Quiet Plan.',
  'Volume levels between 69% and 71% are considered proprietary and require an Enterprise license.',
  'In the event of a volume dispute, binding arbitration shall be conducted at a volume of no less than 85%.',
  'The User agrees that all volume data may be used to train machine learning models for volume prediction.',
  'Failure to read these terms in their entirety constitutes acceptance of all terms herein.',
  'The User acknowledges that volume is a privilege, not a right.',
  'VolumeCorp may revoke volume access at any time for any reason, including but not limited to: vibes.',
  'Any attempt to circumvent these terms by adjusting physical speaker volume is a violation of Section 47.3.',
  'The User shall indemnify VolumeCorp against any emotional damage caused by unexpected volume changes.',
  'This agreement shall be governed by the laws of the jurisdiction in which the volume is loudest.',
  'The User accepts that their optimal volume has been predetermined by our algorithm and any deviation is at their own risk.',
  'Volume changes made between 2:00 AM and 5:00 AM are subject to an additional Late Night Surcharge.',
  'The User agrees to a mandatory 72-hour cooling-off period between volume changes exceeding 10%.',
  'VolumeCorp retains a perpetual, irrevocable license to your preferred volume level for marketing purposes.',
  'By clicking Agree, the User forfeits the right to complain about any volume-related matters, in perpetuity.',
];

function generateLoremBlock(): string {
  const sentences = [
    'Lorem ipsum dolor sit amet, consectetur adipiscing elit.',
    'Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
    'Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.',
    'Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore.',
    'Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia.',
    'Nulla facilisi etiam dignissim diam quis enim lobortis scelerisque.',
    'Viverra accumsan in nisl nisi scelerisque eu ultrices vitae auctor.',
    'Pellentesque habitant morbi tristique senectus et netus et malesuada.',
    'Amet consectetur adipiscing elit pellentesque habitant morbi tristique.',
    'Feugiat pretium nibh ipsum consequat nisl vel pretium lectus quam.',
  ];
  const count = 3 + Math.floor(Math.random() * 4);
  return Array.from({ length: count }, () => sentences[Math.floor(Math.random() * sentences.length)]).join(' ');
}

function generateTOS(): string[] {
  const sections: string[] = [];
  let clauseIdx = 0;
  for (let s = 1; s <= 50; s++) {
    sections.push(`SECTION ${s}. ${['DEFINITIONS', 'SCOPE OF LICENSE', 'RESTRICTIONS', 'TERMINATION', 'LIABILITY', 'INDEMNIFICATION', 'GENERAL PROVISIONS', 'AMENDMENTS', 'COMPLIANCE', 'MISCELLANEOUS'][s % 10].toUpperCase()}`);
    for (let p = 0; p < 3; p++) {
      sections.push(`${s}.${p + 1}. ${generateLoremBlock()}`);
    }
    // Insert an absurd clause every few sections
    if (s % 3 === 0 && clauseIdx < ABSURD_CLAUSES.length) {
      sections.push(`${s}.4. ${ABSURD_CLAUSES[clauseIdx++]}`);
    }
  }
  return sections;
}

export function TOSSlider({ volume, onVolumeChange }: SliderProps) {
  const [tosContent] = useState(() => generateTOS());
  const [agreed, setAgreed] = useState(false);
  const [scrollResets, setScrollResets] = useState(0);
  const [resetMessage, setResetMessage] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const lastResetRef = useRef(0);
  const sliderVolumeRef = useRef(volume);
  sliderVolumeRef.current = volume;

  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault();
    const el = scrollRef.current;
    if (!el) return;

    // Cap scroll speed at 2px per event
    const delta = Math.sign(e.deltaY) * 2;
    el.scrollTop += delta;

    // Scroll reset trap
    const scrollPct = el.scrollTop / (el.scrollHeight - el.clientHeight);
    if (scrollPct > 0.3 && scrollResets < 3 && Date.now() - lastResetRef.current > 20000) {
      lastResetRef.current = Date.now();
      setScrollResets(prev => prev + 1);
      el.scrollTop = 0;
      setResetMessage('Unusual scrolling activity detected. Please read more carefully.');
      setTimeout(() => setResetMessage(''), 3000);
    }
  }, [scrollResets]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el || agreed) return;
    el.addEventListener('wheel', handleWheel, { passive: false });
    return () => el.removeEventListener('wheel', handleWheel);
  }, [handleWheel, agreed]);

  const handleAgree = useCallback(() => {
    setAgreed(true);
  }, []);

  const handleSliderChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newVol = Number(e.target.value);
    onVolumeChange(newVol);
    // Re-lock after any change
    setAgreed(false);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = Math.random() * scrollRef.current.scrollHeight * 0.5;
    }
  }, [onVolumeChange]);

  return (
    <div className="w-full h-full flex flex-col gap-2 p-3" style={{ minHeight: '280px' }}>
      <p className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--museum-text-muted)' }}>
        Volume Adjustment Terms of Service v14.2.1
      </p>

      {/* Reset message */}
      {resetMessage && (
        <p className="text-xs px-2 py-1 rounded" style={{ backgroundColor: '#FEF3C7', color: '#92400E' }}>
          {resetMessage}
        </p>
      )}

      {/* TOS scroll container */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto border p-2"
        style={{
          fontFamily: "'Times New Roman', Georgia, serif",
          fontSize: '10px',
          lineHeight: 1.5,
          maxHeight: '160px',
          borderColor: '#ccc',
          color: '#333',
          textAlign: 'justify',
        }}
      >
        {tosContent.map((para, i) => (
          <p key={i} className={para.startsWith('SECTION') ? 'font-bold mt-3 mb-1' : 'mb-1'}>
            {para}
          </p>
        ))}
      </div>

      {/* Tiny checkbox that dodges the cursor */}
      <div
        className="relative"
        style={{ height: '20px' }}
        onMouseMove={(e) => {
          if (agreed) return;
          const target = e.currentTarget.querySelector('label') as HTMLElement;
          if (!target || Math.random() > 0.6) return;
          const x = (Math.random() - 0.5) * 200;
          target.style.transform = `translateX(${x}px)`;
          target.style.transition = 'transform 0.1s';
        }}
      >
        <label className="flex items-center gap-1 cursor-pointer select-none inline-flex">
          <input
            type="checkbox"
            checked={agreed}
            onChange={handleAgree}
            style={{ width: '4px', height: '4px', cursor: 'pointer' }}
          />
          <span style={{ fontSize: '7px', color: 'var(--museum-text-muted)' }}>
            I have read and agree to the Volume Adjustment Terms of Service
          </span>
        </label>
      </div>

      {/* The actual slider (only when agreed) */}
      {agreed && (
        <div className="flex items-center gap-2">
          <input
            type="range"
            min={0}
            max={100}
            value={volume}
            onChange={handleSliderChange}
            step={1}
            className="flex-1"
            style={{ accentColor: '#6366F1' }}
          />
          <span className="text-xs font-mono" style={{ color: 'var(--museum-text)' }}>
            {volume}%
          </span>
        </div>
      )}
    </div>
  );
}
