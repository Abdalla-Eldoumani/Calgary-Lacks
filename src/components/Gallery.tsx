import { useState, useCallback } from 'react';
import { SliderCard } from './SliderCard';
import { AudioPlayer } from './AudioPlayer';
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
        className="max-w-[1400px] mx-auto px-6 pb-24 grid gap-6"
        style={{
          gridTemplateColumns: 'repeat(auto-fill, minmax(400px, 1fr))',
        }}
      >
        {SLIDER_REGISTRY.map((config, index) => {
          const SliderComponent = config.component;
          return (
            <div
              key={config.id}
              className="animate-fade-in-up"
              style={{
                animationDelay: `${index * 50}ms`,
                transform: `rotate(${(Math.sin(index * 1.7) * 0.8).toFixed(1)}deg)`,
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
