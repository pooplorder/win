import React from 'react';

interface CosmicBackdropProps {
  children: React.ReactNode;
}

export const CosmicBackdrop: React.FC<CosmicBackdropProps> = ({children}) => {
  return (
    <div className="min-h-dvh w-full uyanik-cosmic-bg relative overflow-hidden md:flex md:items-center md:justify-center md:p-5">
      {/* Soft bokeh light spheres & subtle cosmic motifs on desktop background */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden hidden md:block"
      >
        <div className="absolute -top-20 left-[12%] h-72 w-72 rounded-full bg-violet-400/20 blur-3xl" />
        <div className="absolute top-[22%] right-[14%] h-80 w-80 rounded-full bg-indigo-400/15 blur-3xl" />
        <div className="absolute bottom-[10%] left-[22%] h-64 w-64 rounded-full bg-fuchsia-400/10 blur-3xl" />

        {/* Subtle luminous bokeh stars */}
        <span className="absolute top-[18%] left-[24%] h-2 w-2 rounded-full bg-white/60 shadow-[0_0_14px_4px_rgba(255,255,255,0.45)]" />
        <span className="absolute top-[34%] left-[16%] h-1.5 w-1.5 rounded-full bg-violet-200/70 shadow-[0_0_12px_3px_rgba(216,180,254,0.45)]" />
        <span className="absolute top-[62%] left-[27%] h-2.5 w-2.5 rounded-full bg-white/50 shadow-[0_0_18px_5px_rgba(255,255,255,0.35)]" />
        <span className="absolute top-[28%] right-[23%] h-2 w-2 rounded-full bg-white/60 shadow-[0_0_16px_4px_rgba(255,255,255,0.4)]" />
        <span className="absolute top-[52%] right-[19%] h-3 w-3 rounded-full bg-violet-100/55 shadow-[0_0_22px_6px_rgba(221,214,254,0.38)]" />
        <span className="absolute bottom-[20%] right-[28%] h-1.5 w-1.5 rounded-full bg-white/65 shadow-[0_0_12px_3px_rgba(255,255,255,0.4)]" />
      </div>

      {/* Desktop: realistic smartphone frame; Mobile: edge-to-edge full-screen app */}
      <div className="relative z-10 w-full h-dvh md:h-[min(856px,calc(100dvh-2.25rem))] md:w-[404px] md:rounded-[48px] md:bg-gradient-to-b md:from-[#3d3852] md:via-[#1e1b2c] md:to-[#35304a] md:p-[11px] md:shadow-[0_32px_90px_rgba(8,3,24,0.72)]">
        {/* Side hardware button accents on desktop frame */}
        <div
          aria-hidden="true"
          className="hidden md:block absolute -left-[3px] top-[132px] h-8 w-[3px] rounded-l bg-[#4b4564]"
        />
        <div
          aria-hidden="true"
          className="hidden md:block absolute -left-[3px] top-[180px] h-12 w-[3px] rounded-l bg-[#4b4564]"
        />
        <div
          aria-hidden="true"
          className="hidden md:block absolute -right-[3px] top-[168px] h-16 w-[3px] rounded-r bg-[#4b4564]"
        />

        {/* Inner phone screen */}
        <div className="relative h-full w-full uyanik-screen-bg md:rounded-[38px] overflow-hidden flex flex-col text-white">
          {/* Decorative background geometric line motifs inside the phone screen */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 840"
            className="pointer-events-none absolute inset-0 h-full w-full opacity-20"
            fill="none"
          >
            <rect
              x="26"
              y="26"
              width="20"
              height="20"
              rx="2"
              stroke="#C4B5FD"
              strokeWidth="1.2"
            />
            <path
              d="M322 30 Q332 22 342 30 T362 30 T382 30"
              stroke="#C4B5FD"
              strokeWidth="1.3"
            />
            <path
              d="M322 40 Q332 32 342 40 T362 40 T382 40"
              stroke="#C4B5FD"
              strokeWidth="1.3"
            />
            <path
              d="M322 50 Q332 42 342 50 T362 50 T382 50"
              stroke="#C4B5FD"
              strokeWidth="1.3"
            />
            <polygon
              points="28,225 40,204 52,225"
              stroke="#C4B5FD"
              strokeWidth="1.2"
            />
            <circle cx="332" cy="705" r="9" stroke="#C4B5FD" strokeWidth="1.2" />
            <path
              d="M30 710 L58 738 M42 710 L70 738 M54 710 L82 738"
              stroke="#C4B5FD"
              strokeWidth="1.2"
            />
            <path
              d="M334 520 Q344 512 354 520 T374 520"
              stroke="#C4B5FD"
              strokeWidth="1.3"
            />
            <path
              d="M334 530 Q344 522 354 530 T374 530"
              stroke="#C4B5FD"
              strokeWidth="1.3"
            />
          </svg>

          {/* Subtle top notch on desktop frame only */}
          <div
            aria-hidden="true"
            className="hidden md:flex justify-center pt-2 pb-0.5 shrink-0 z-20"
          >
            <div className="h-5 w-28 rounded-full bg-black/85 border border-white/10 flex items-center justify-center gap-2">
              <span className="h-1.5 w-8 rounded-full bg-white/15" />
              <span className="h-2 w-2 rounded-full bg-indigo-950 ring-1 ring-white/15" />
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
};
