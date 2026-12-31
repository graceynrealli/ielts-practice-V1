/** Small inline icons shared by the header, the roadmap and the Của tôi page. */
export const FlameIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4 3-6 1 2 2 2 2 2 0-3 0-5 1-8z" fill="#ff8a1f" />
    <path d="M12 12c1 2 3 3 3 5a3 3 0 0 1-6 0c0-2 2-3 3-5z" fill="#ffd34d" />
  </svg>
);

export const CheckIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 12.5l5 5L20 6.5" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
  </svg>
);

export const StarIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.5l2.9 6 6.6.9-4.8 4.6 1.2 6.5L12 17.4l-5.9 3.1 1.2-6.5L2.5 9.4l6.6-.9z" fill="currentColor" />
  </svg>
);

export const BookIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1z" fill="currentColor" />
  </svg>
);

export const AttemptsIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="4" y="3" width="16" height="18" rx="3" fill="#3aa0ff" />
    <path d="M8 9h8M8 13h8M8 17h5" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const XpIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M13.5 2L4 14h6.5L9.5 22 20 9.5h-6.8z" fill="#ffc21a" stroke="#d99a00" strokeWidth="1.5" strokeLinejoin="round" />
  </svg>
);

export const GearIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </svg>
);

export const LeafIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path d="M20 3C10 3 4 8 4 15c0 1.6.4 3 1.1 4.2C6 15.5 9 12 13 10c-3 3-4.5 6-5 9.5 1 .3 2 .5 3 .5 7 0 9-7 9-17z" />
  </svg>
);

export const ShieldIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z" />
    <path d="M12 8v5M12 16v.5" />
  </svg>
);

export const ChevronRightIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
    <path d="M9 5l7 7-7 7" />
  </svg>
);

export const SpeakerIcon = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M3 9.5h4l5-4v13l-5-4H3z" fill="currentColor" />
    <path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" fill="none" />
  </svg>
);

const Stroke = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d={d} />
  </svg>
);

export const ChartIcon = () => <Stroke d="M5 20v-7M12 20V5M19 20v-10" />;
export const ClockIcon = () => <Stroke d="M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 7v5l3 2" />;
export const BoltIcon = () => <Stroke d="M13 3 5 14h6l-1 7 9-11h-6z" />;
export const SoundIcon = () => <Stroke d="M4 10h4l5-4v12l-5-4H4zM17 9a4 4 0 0 1 0 6" />;
export const GridIcon = () => <Stroke d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />;
export const LogoutIcon = () => <Stroke d="M10 4H5v16h5M15 8l4 4-4 4M19 12H9" />;
export const BackIcon = () => <Stroke d="M15 5l-7 7 7 7" />;
export const LockIcon = () => <Stroke d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" />;
export const CardsIcon = () => <Stroke d="M8 4h11v13H8zM5 7v13h11" />;
export const PenIcon = () => <Stroke d="M4 6h9M4 11h7M4 16h5M14 19l6-6-2-2-6 6v2z" />;
export const HeadphonesIcon = () => <Stroke d="M4 15v-3a8 8 0 0 1 16 0v3M4 14h3v6H4zM17 14h3v6h-3z" />;
export const MicIcon = () => <Stroke d="M9 5a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0zM6 11a6 6 0 0 0 12 0M12 17v4" />;
export const CloseIcon = () => <Stroke d="M6 6l12 12M18 6L6 18" />;
export const HomeIcon = () => <Stroke d="M3 11l9-8 9 8v10h-6v-6H9v6H3z" />;
export const PathIcon = () => <Stroke d="M6 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM18 8a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5zM8.500 18.500H16a3.500 3.500 0 0 0 0-7H8a3.500 3.500 0 0 1 0-7h7.500" />;
export const GamepadIcon = () => <Stroke d="M7 7h10a5.500 5.500 0 0 1 0 11H7A5.500 5.500 0 0 1 7 7zM7 10.500v4M5 12.500h4M16 11.500h.01M18.500 14h.01" />;
export const PersonIcon = () => <Stroke d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-4.400 3.600-7 8-7s8 2.600 8 7" />;
