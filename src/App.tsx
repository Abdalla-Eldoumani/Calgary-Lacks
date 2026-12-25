import { useState, useCallback, useRef, useEffect } from 'react';
import { Gallery } from './components/Gallery';
import { useAudio } from './hooks/useAudio';

const FAKE_POPUPS = [
  {
    title: 'Session Expiring',
    body: 'Your session will expire in 30 seconds. Click to extend.',
    button: 'Extend Session',
    response: 'Session extension failed. Please try again.',
  },
  {
    title: 'Error 418: I\'m a teapot',
    body: 'Volume service temporarily unavailable. The server refuses to brew coffee.',
    button: 'Retry',
    response: 'Error 419: Still a teapot. Have you tried turning your volume off and on again?',
  },
  {
    title: 'Notifications',
    body: 'This website wants to send you notifications about volume changes.',
    button: 'Allow',
    response: 'Notifications enabled. Your volume changes will now be announced to all gallery visitors.',
  },
  {
    title: 'Browser Update Required',
    body: 'Your browser is out of date. Please update to Browser 97.3.1 for optimal volume adjustment.',
    button: 'Update Now',
    response: 'Update failed. Your browser is too old to understand modern volume.',
  },
  {
    title: 'Security Alert',
    body: 'We detected unusual volume activity on your account. Was this you?',
    button: 'Yes, this was me',
    response: 'Suspicious. We\'ve flagged your account for review. Volume privileges may be revoked.',
  },
];

function FakePopupManager() {
  const [popup, setPopup] = useState<typeof FAKE_POPUPS[0] | null>(null);
  const [showResponse, setShowResponse] = useState(false);
  const timerRef = useRef(0);

  useEffect(() => {
    const schedulePopup = () => {
      const delay = 30000 + Math.random() * 15000; // 30-45s
      timerRef.current = window.setTimeout(() => {
        const p = FAKE_POPUPS[Math.floor(Math.random() * FAKE_POPUPS.length)];
        setPopup(p);
        setShowResponse(false);
        schedulePopup();
      }, delay);
    };
    schedulePopup();
    return () => clearTimeout(timerRef.current);
  }, []);

  if (!popup) return null;

  return (
    <div
      className="fixed z-[9999]"
      style={{
        top: '20%',
        left: '50%',
        transform: 'translateX(-50%)',
        width: '380px',
        maxWidth: '94vw',
        backgroundColor: '#f0f0f0',
        border: '2px solid #333',
        boxShadow: '8px 8px 0 rgba(0,0,0,0.4)',
        fontFamily: "'Comic Neue', cursive",
      }}
    >
      {/* Title bar */}
      <div
        className="flex items-center justify-between px-2 py-1"
        style={{ backgroundColor: '#0055AA', color: '#fff' }}
      >
        <span className="text-xs font-bold">{popup.title}</span>
        <button
          onClick={() => setPopup(null)}
          style={{
            width: '10px',
            height: '10px',
            fontSize: '7px',
            lineHeight: '10px',
            backgroundColor: '#CC0000',
            color: '#fff',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          x
        </button>
      </div>

      <div className="p-4">
        <p className="text-sm mb-3" style={{ color: '#333' }}>
          {showResponse ? popup.response : popup.body}
        </p>
        {!showResponse ? (
          <button
            onClick={() => setShowResponse(true)}
            className="px-4 py-1 text-sm font-bold"
            style={{
              backgroundColor: '#0055AA',
              color: '#fff',
              border: '1px outset #888',
              cursor: 'pointer',
            }}
          >
            {popup.button}
          </button>
        ) : (
          <button
            onClick={() => setPopup(null)}
            className="px-4 py-1 text-sm"
            style={{
              backgroundColor: '#ccc',
              color: '#333',
              border: '1px outset #888',
              cursor: 'pointer',
            }}
          >
            OK
          </button>
        )}
      </div>
    </div>
  );
}

function CursorTrail() {
  const trailCountRef = useRef(0);

  useEffect(() => {
    const maxTrail = 20;
    let active = 0;

    const handleMove = (e: MouseEvent) => {
      if (active >= maxTrail) return;

      // Throttle — only every 3rd event
      trailCountRef.current++;
      if (trailCountRef.current % 3 !== 0) return;

      active++;
      const el = document.createElement('div');
      el.textContent = ['🔊', '🔉', '🔈', '🎵', '🎶'][Math.floor(Math.random() * 5)];
      el.style.cssText = `
        position: fixed;
        left: ${e.clientX}px;
        top: ${e.clientY}px;
        pointer-events: none;
        z-index: 9990;
        font-size: 14px;
        opacity: 1;
        transition: opacity 0.5s, transform 0.5s;
        transform: translate(-50%, -50%);
      `;
      document.body.appendChild(el);

      requestAnimationFrame(() => {
        el.style.opacity = '0';
        el.style.transform = 'translate(-50%, -50%) translateY(-20px) scale(0.5)';
      });

      setTimeout(() => {
        el.remove();
        active--;
      }, 500);
    };

    window.addEventListener('mousemove', handleMove);
    return () => window.removeEventListener('mousemove', handleMove);
  }, []);

  return null;
}

export default function App() {
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [entered, setEntered] = useState(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const dodgeCountRef = useRef(0);
  const clickCountRef = useRef(0);

  // Right-click / copy / save protection messages
  const [rightClickMsg, setRightClickMsg] = useState(false);
  const [saveMsg, setSaveMsg] = useState(false);

  const { setVolume, toggleMute, isMuted } = useAudio(audioContext);

  const handleEnter = useCallback(() => {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    audioContextRef.current = ctx;
    setAudioContext(ctx);
    setEntered(true);
  }, []);

  const handleMouseEnter = useCallback(() => {
    if (dodgeCountRef.current < 8) {
      dodgeCountRef.current++;
      const btn = buttonRef.current;
      if (!btn) return;
      // Range grows with each dodge attempt — gets wilder
      const range = 200 + dodgeCountRef.current * 60;
      const x = (Math.random() - 0.5) * range;
      const y = (Math.random() - 0.5) * range;
      btn.style.transform = `translate(${x}px, ${y}px)`;
      btn.style.transition = `transform ${0.08 + Math.random() * 0.1}s ease-out`;
    }
  }, []);

  // Screen shake on every 10th click
  useEffect(() => {
    const handleClick = () => {
      clickCountRef.current++;
      if (clickCountRef.current % 10 === 0) {
        document.body.classList.add('screen-shaking');
        setTimeout(() => document.body.classList.remove('screen-shaking'), 2000);
      }
    };
    window.addEventListener('click', handleClick);
    return () => window.removeEventListener('click', handleClick);
  }, []);

  const handleContextMenu = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setRightClickMsg(true);
    setTimeout(() => setRightClickMsg(false), 2500);
  }, []);

  const handleCopy = useCallback((e: React.ClipboardEvent) => {
    e.preventDefault();
  }, []);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 's') {
      e.preventDefault();
      setSaveMsg(true);
      setTimeout(() => setSaveMsg(false), 2500);
    }
  }, []);

  if (!entered) {
    return (
      <div
        className="min-h-screen flex flex-col items-center justify-center px-4"
        style={{ backgroundColor: 'var(--museum-bg)' }}
      >
        <h1
          className="text-5xl font-bold mb-4 text-center"
          style={{
            fontFamily: "'Bungee Shade', cursive",
            color: 'var(--museum-accent)',
            textShadow: '3px 3px 0 #FF6600, 6px 6px 0 #FFFF00',
          }}
        >
          The Museum of Auditory Suffering
        </h1>
        <p
          className="text-lg mb-8 text-center max-w-md"
          style={{
            fontFamily: "'Comic Neue', cursive",
            color: 'var(--museum-text-muted)',
          }}
        >
          A curated exhibition of fourteen hostile volume sliders.
          <br />
          Audio will play. You have been warned.
        </p>
        <div style={{ position: 'relative', width: '300px', height: '100px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <button
            ref={buttonRef}
            onClick={handleEnter}
            onMouseEnter={handleMouseEnter}
            className="px-8 py-3 text-lg font-semibold transition-all duration-200"
            style={{
              fontFamily: "'Comic Neue', cursive",
              backgroundColor: 'var(--museum-accent)',
              color: '#FFFF00',
              border: '3px dashed #FF6600',
              cursor: 'pointer',
              borderRadius: '0',
              boxShadow: '4px 4px 0 #000',
            }}
          >
            Enter the Museum
          </button>
        </div>
        {dodgeCountRef.current > 0 && dodgeCountRef.current < 8 && (
          <p className="text-sm mt-4" style={{ color: 'var(--museum-text-muted)', fontFamily: "'Comic Neue', cursive" }}>
            {dodgeCountRef.current < 3 ? 'Having trouble? Try harder.'
              : dodgeCountRef.current < 5 ? 'The button fears your click.'
              : dodgeCountRef.current < 7 ? 'Almost... just a few more tries.'
              : 'Fine. You may enter.'}
          </p>
        )}
      </div>
    );
  }

  return (
    <div
      className="min-h-screen"
      style={{ backgroundColor: 'var(--museum-bg)' }}
      onContextMenu={handleContextMenu}
      onCopy={handleCopy}
      onKeyDown={handleKeyDown}
      tabIndex={0}
    >
      <CursorTrail />
      <FakePopupManager />

      {/* Right-click message */}
      {rightClickMsg && (
        <div
          className="fixed z-[9999] px-4 py-2 text-sm font-bold"
          style={{
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            backgroundColor: '#1a1a1a',
            color: '#FF0000',
            border: '2px solid #FF0000',
            fontFamily: "'Comic Neue', cursive",
            boxShadow: '4px 4px 0 #000',
          }}
        >
          Right-click is disabled to protect our intellectual property.
        </div>
      )}

      {/* Save message */}
      {saveMsg && (
        <div
          className="fixed z-[9999] px-4 py-2 text-sm font-bold"
          style={{
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            backgroundColor: '#1a1a1a',
            color: '#FFFF00',
            border: '2px solid #FFFF00',
            fontFamily: "'Comic Neue', cursive",
            boxShadow: '4px 4px 0 #000',
          }}
        >
          You cannot save this page. Volume is experienced, not saved.
        </div>
      )}

      <Gallery
        audioContext={audioContext!}
        setAudioVolume={setVolume}
        isMuted={isMuted}
        onToggleMute={toggleMute}
      />
    </div>
  );
}
