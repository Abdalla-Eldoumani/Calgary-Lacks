import { useState, useCallback, useEffect, useRef } from 'react';
import { SliderCard } from './SliderCard';
import { AudioPlayer } from './AudioPlayer';
import { CookieConsent } from './CookieConsent';
import { SLIDER_REGISTRY } from './sliderRegistry';

interface GalleryProps {
  audioContext: AudioContext;
  setAudioVolume: (volume: number) => void;
  isMuted: boolean;
  onToggleMute: () => void;
}

export function Gallery({ audioContext, setAudioVolume, isMuted, onToggleMute }: GalleryProps) {
  const [activeSlider, setActiveSlider] = useState(SLIDER_REGISTRY[0].id);

  const [volumes, setVolumes] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    SLIDER_REGISTRY.forEach(s => { initial[s.id] = 0; });
    return initial;
  });

  // Card order shuffle state
  const [cardOrder, setCardOrder] = useState<number[]>(() =>
    SLIDER_REGISTRY.map((_, i) => i)
  );
  const shuffleTimerRef = useRef(0);
  const scrollTimerRef = useRef(0);

  // Silently shuffle two cards every 25 seconds
  useEffect(() => {
    shuffleTimerRef.current = window.setInterval(() => {
      setCardOrder(prev => {
        const next = [...prev];
        const a = Math.floor(Math.random() * next.length);
        let b = Math.floor(Math.random() * next.length);
        while (b === a) b = Math.floor(Math.random() * next.length);
        [next[a], next[b]] = [next[b], next[a]];
        return next;
      });
    }, 25000);
    return () => clearInterval(shuffleTimerRef.current);
  }, []);

  // Auto-scroll troll: every 15-25s, scroll to a random position
  useEffect(() => {
    const scheduleScroll = () => {
      const delay = 15000 + Math.random() * 10000;
      return window.setTimeout(() => {
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const target = Math.random() * maxScroll;
        window.scrollTo({ top: target, behavior: 'smooth' });
        scrollTimerRef.current = scheduleScroll();
      }, delay);
    };
    scrollTimerRef.current = scheduleScroll();
    return () => clearTimeout(scrollTimerRef.current);
  }, []);

  const handleVolumeChange = useCallback((sliderId: string, volume: number) => {
    setVolumes(prev => ({ ...prev, [sliderId]: volume }));
    if (sliderId === activeSlider) {
      setAudioVolume(volume);
    }
  }, [activeSlider, setAudioVolume]);

  const handleActivate = useCallback((sliderId: string) => {
    setActiveSlider(sliderId);
    setAudioVolume(volumes[sliderId] ?? 0);
  }, [volumes, setAudioVolume]);

  const activeConfig = SLIDER_REGISTRY.find(s => s.id === activeSlider);

  return (
    <>
      <CookieConsent />

      {/* Skip to content (accessibility) */}
      <a
        href="#gallery-grid"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[10000] focus:px-4 focus:py-2 focus:text-sm focus:font-bold"
        style={{ backgroundColor: '#FFFF00', color: '#000' }}
      >
        Skip to exhibits
      </a>

      {/* Header */}
      <header className="text-center pt-12 pb-8 px-4">
        <p
          className="text-sm tracking-[0.3em] uppercase mb-3"
          style={{
            fontFamily: "'Comic Neue', cursive",
            color: 'var(--museum-text-muted)',
            animation: 'subtle-drift 3s ease-in-out infinite',
          }}
        >
          Calgary Lacks 2026 Presents
        </p>
        <h1
          className="text-4xl font-bold mb-3"
          style={{
            fontFamily: "'Bungee Shade', cursive",
            color: 'var(--museum-accent)',
            textShadow: '2px 2px 0 #FF6600, 4px 4px 0 #FFFF00',
            letterSpacing: '2px',
          }}
        >
          The Museum of Auditory Suffering
        </h1>
        <p
          className="text-base max-w-xl mx-auto"
          style={{
            fontFamily: "'Comic Neue', cursive",
            color: 'var(--museum-text-muted)',
          }}
        >
          A curated exhibition of fourteen volume sliders, each more hostile than the last.
          Click any exhibit to hear its effect. We apologize in advance.
        </p>
        <div
          className="mt-4 text-xs font-bold overflow-hidden whitespace-nowrap"
          style={{ color: '#D50000' }}
        >
          <div style={{ display: 'inline-block', animation: 'scroll-left 20s linear infinite' }}>
            *** NOTICE: Management is not responsible for any emotional damage caused by these volume controls ***
            &nbsp;&nbsp;&nbsp;🔊&nbsp;&nbsp;&nbsp;
            *** NOTICE: By scrolling you agree to our Volume Adjustment Terms of Service ***
            &nbsp;&nbsp;&nbsp;🔊&nbsp;&nbsp;&nbsp;
          </div>
        </div>
      </header>

      {/* Gallery grid */}
      <main
        id="gallery-grid"
        aria-label="Volume slider exhibits"
        className="max-w-[1400px] mx-auto px-6 pb-24 grid gap-6"
        style={{
          gridTemplateColumns: 'repeat(auto-fill, minmax(min(400px, 100%), 1fr))',
        }}
      >
        {SLIDER_REGISTRY.map((config, index) => {
          const SliderComponent = config.component;
          const order = cardOrder.indexOf(index);
          return (
            <div
              key={config.id}
              className="animate-fade-in-up"
              style={{
                animationDelay: `${index * 50}ms`,
                transform: `rotate(${(Math.sin(index * 1.7) * 0.8).toFixed(1)}deg)`,
                order,
                transition: 'order 0.5s ease',
              }}
            >
              <SliderCard
                exhibitNumber={config.exhibitNumber}
                title={config.title}
                description={config.description}
                volume={volumes[config.id]}
                isActive={activeSlider === config.id}
                onActivate={() => handleActivate(config.id)}
              >
                <SliderComponent
                  volume={volumes[config.id]}
                  onVolumeChange={(v) => handleVolumeChange(config.id, v)}
                  audioContext={audioContext}
                />
              </SliderCard>
            </div>
          );
        })}
      </main>

      {/* Audio bar */}
      <AudioPlayer
        activeSliderTitle={activeConfig?.title ?? ''}
        volume={volumes[activeSlider] ?? 0}
        isMuted={isMuted}
        onToggleMute={onToggleMute}
      />
    </>
  );
}
