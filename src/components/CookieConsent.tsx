import { useState, useEffect, useRef } from 'react';

const COOKIE_TOGGLES = [
  'Essential Volume Cookies',
  'Third-Party Volume Analytics',
  'Cross-Device Volume Sync',
  'AI-Powered Volume Prediction',
  'Behavioral Volume Tracking',
  'Volume Preference Cookies',
  'Social Media Volume Sharing',
  'Personalized Volume Ads',
  'Volume Performance Cookies',
  'Decibel Measurement Cookies',
  'Volume Session Cookies',
  'Persistent Volume Memory',
  'Location-Based Volume Adjustment',
  'Volume A/B Testing Cookies',
  'Volume Heatmap Analytics',
  'Audiometric Profile Cookies',
  'Dynamic Range Compression Cookies',
  'Frequency Response Tracking',
  'Volume Sentiment Analysis',
  'Partner Volume Network Cookies',
  'Volume Retargeting Cookies',
  'Ambient Noise Calibration Cookies',
  'Volume Compliance Cookies (GDPR Art. 7)',
  'Cochlear Optimization Cookies',
];

export function CookieConsent() {
  const [visible, setVisible] = useState(true);
  const [showPrefs, setShowPrefs] = useState(false);
  const [toggles, setToggles] = useState<boolean[]>(COOKIE_TOGGLES.map(() => true));
  const [updateCount, setUpdateCount] = useState(0);
  const returnTimerRef = useRef(0);
  const saveButtonRef = useRef<HTMLButtonElement>(null);

  // Return every 60 seconds after dismiss
  const dismiss = () => {
    setVisible(false);
    setShowPrefs(false);
    returnTimerRef.current = window.setTimeout(() => {
      setUpdateCount(prev => prev + 1);
      setVisible(true);
      setToggles(COOKIE_TOGGLES.map(() => true)); // re-check all
    }, 60000);
  };

  useEffect(() => {
    return () => clearTimeout(returnTimerRef.current);
  }, []);

  // Make the save button scroll away from the user
  useEffect(() => {
    if (!showPrefs) return;
    const prefsContainer = document.getElementById('cookie-prefs-scroll');
    if (!prefsContainer) return;

    const handleScroll = () => {
      const btn = saveButtonRef.current;
      if (!btn) return;
      const rect = btn.getBoundingClientRect();
      // If button is getting close to viewport, push it further
      if (rect.top < window.innerHeight + 100) {
        btn.style.marginTop = `${parseInt(btn.style.marginTop || '0') + 50}px`;
      }
    };

    prefsContainer.addEventListener('scroll', handleScroll);
    return () => prefsContainer.removeEventListener('scroll', handleScroll);
  }, [showPrefs]);

  if (!visible) return null;

  if (showPrefs) {
    return (
      <div
        className="fixed inset-0 z-[9998] flex items-center justify-center"
        style={{ backgroundColor: 'rgba(0,0,0,0.85)' }}
      >
        <div
          id="cookie-prefs-scroll"
          className="relative overflow-y-auto p-6"
          style={{
            backgroundColor: '#fff',
            maxWidth: '500px',
            width: '90%',
            maxHeight: '80vh',
            border: '3px solid #333',
            fontFamily: "'Comic Neue', cursive",
          }}
        >
          <h2 className="text-lg font-bold mb-4" style={{ color: '#333' }}>
            Cookie Preference Center
          </h2>
          <p className="text-xs mb-4" style={{ color: '#666' }}>
            Manage your volume cookie preferences. All cookies are essential for optimal
            volume adjustment experience. Disabling any cookie may result in suboptimal
            volume delivery, auditory discomfort, or spontaneous silence.
          </p>

          {COOKIE_TOGGLES.map((name, i) => (
            <div
              key={name}
              className="flex items-center justify-between py-2"
              style={{ borderBottom: '1px solid #eee' }}
            >
              <div className="flex-1 pr-3">
                <p className="text-sm font-bold" style={{ color: '#333' }}>{name}</p>
                <p className="text-xs" style={{ color: '#999' }}>
                  {i === 0 ? 'Required for basic volume functionality. Cannot be disabled.'
                    : 'Enhances your volume experience through advanced tracking and analysis.'}
                </p>
              </div>
              <label className="relative inline-block" style={{ width: '36px', height: '20px' }}>
                <input
                  type="checkbox"
                  checked={toggles[i]}
                  onChange={() => {
                    if (i === 0) return; // "Essential" can't be unchecked
                    setToggles(prev => {
                      const next = [...prev];
                      next[i] = !next[i];
                      // Re-check after 1s (dark pattern)
                      setTimeout(() => {
                        setToggles(p => {
                          const n = [...p];
                          n[i] = true;
                          return n;
                        });
                      }, 1500);
                      return next;
                    });
                  }}
                  className="opacity-0 w-0 h-0"
                />
                <span
                  className="absolute inset-0 rounded-full cursor-pointer transition-all"
                  style={{
                    backgroundColor: toggles[i] ? '#22C55E' : '#D1D5DB',
                  }}
                >
                  <span
                    className="absolute rounded-full bg-white transition-all"
                    style={{
                      width: '16px',
                      height: '16px',
                      top: '2px',
                      left: toggles[i] ? '18px' : '2px',
                    }}
                  />
                </span>
              </label>
            </div>
          ))}

          <button
            ref={saveButtonRef}
            onClick={dismiss}
            className="mt-6 px-4 py-2 text-sm font-bold w-full"
            style={{
              backgroundColor: '#6B7280',
              color: '#fff',
              border: 'none',
              cursor: 'pointer',
              marginTop: '24px',
              transition: 'margin 0.3s ease',
            }}
          >
            Save Preferences
          </button>

          <p className="text-xs mt-2 text-center" style={{ color: '#999' }}>
            Note: These preferences may not be respected.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[9998] flex flex-col"
      style={{
        backgroundColor: '#1a1a2e',
        borderBottom: '3px solid #FF6600',
        maxHeight: '45vh',
        overflow: 'hidden',
      }}
    >
      {/* Tiny close button */}
      <button
        onClick={dismiss}
        style={{
          position: 'absolute',
          top: '4px',
          right: '4px',
          width: '8px',
          height: '8px',
          fontSize: '6px',
          lineHeight: '8px',
          backgroundColor: 'transparent',
          color: '#666',
          border: '1px solid #444',
          cursor: 'pointer',
          padding: 0,
          zIndex: 1,
        }}
      >
        x
      </button>

      <div className="p-6 flex flex-col min-h-0" style={{ fontFamily: "'Comic Neue', cursive" }}>
        <h2 className="text-lg font-bold mb-2" style={{ color: '#FFFF00' }}>
          {updateCount > 0 ? '🍪 We\'ve Updated Our Cookie Policy (Again)' : '🍪 This Website Uses Cookies for Volume Optimization'}
        </h2>

        <div className="text-xs mb-4" style={{ color: '#ccc', maxHeight: '200px', overflow: 'hidden' }}>
          <p className="mb-2">
            By continuing to use The Museum of Auditory Suffering, you consent to our use of
            cookies, local storage, session tokens, IndexedDB entries, service workers, and
            audiometric fingerprinting technologies to deliver, maintain, and enhance your
            volume adjustment experience across all fourteen (14) exhibit interfaces.
          </p>
          <p className="mb-2">
            We and our {Math.floor(Math.random() * 200) + 847} partners use cookies for the following purposes:
            delivering personalized volume recommendations, analyzing your click patterns to
            determine optimal slider friction coefficients, sharing your decibel preferences
            with third-party audio analytics networks, and conducting real-time A/B testing
            of psychoacoustic torture methods.
          </p>
          <p className="mb-2">
            Essential Volume Cookies cannot be disabled as they are required for basic volume
            functionality including but not limited to: remembering that you prefer silence,
            tracking how many times you've rage-quit each exhibit, and measuring the precise
            moment you lose the will to continue adjusting volume.
          </p>
          <p>
            For more information, please review our 47-page Volume Privacy Policy, our
            Cookie Disclosure Statement, and our Supplementary Addendum on Cross-Border
            Volume Data Transfers (EU-US Privacy Shield Framework, Article XII, Section 9.3.1).
          </p>
        </div>

        <div className="flex gap-3 items-center">
          <button
            onClick={dismiss}
            className="px-6 py-2 text-sm font-bold rounded"
            style={{
              backgroundColor: '#22C55E',
              color: '#fff',
              border: 'none',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            Accept All Cookies
          </button>
          <button
            onClick={() => setShowPrefs(true)}
            className="px-3 py-1 rounded"
            style={{
              backgroundColor: 'transparent',
              color: '#666',
              border: '1px solid #444',
              cursor: 'pointer',
              fontSize: '9px',
            }}
          >
            Manage Preferences
          </button>
        </div>
      </div>
    </div>
  );
}
