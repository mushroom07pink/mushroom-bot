export function MushroomLogo({ className = "w-9 h-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 44 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="mbGlassGrad" x1="4" y1="4" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="55%" stopColor="#7C5DFA" />
          <stop offset="100%" stopColor="#A855F7" />
        </linearGradient>
      </defs>
      <rect width="44" height="44" rx="13" fill="url(#mbGlassGrad)" />
      <rect x="0.75" y="0.75" width="42.5" height="42.5" rx="12.25" stroke="white" strokeOpacity="0.35" strokeWidth="1.5" />
      <path
        d="M10.5 24.5C10.5 16.2 15.6 11 22 11C28.4 11 33.5 16.2 33.5 24.5H10.5Z"
        fill="white"
        fillOpacity="0.96"
      />
      <circle cx="17.2" cy="17.8" r="2.1" fill="#7C5DFA" />
      <circle cx="24.8" cy="15.8" r="2.5" fill="#6366F1" />
      <circle cx="28.6" cy="20.6" r="1.5" fill="#A855F7" />
      <path
        d="M18.2 24.5H25.8V30.2C25.8 31.8569 24.4569 33.2 22.8 33.2H21.2C19.5431 33.2 18.2 31.8569 18.2 30.2V24.5Z"
        fill="white"
        fillOpacity="0.88"
      />
    </svg>
  );
}
