import { useId } from 'react';

interface IconProps {
  className?: string;
  filled?: boolean;
}

export function TrackbackLogo({ className = 'w-6 h-8' }: { className?: string }) {
  const gradId = useId();
  return (
    <svg
      viewBox="0 0 28 36"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="15%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#FF2EA6" />
          <stop offset="52%" stopColor="#DB19DF" />
          <stop offset="100%" stopColor="#8B2CF5" />
        </linearGradient>
      </defs>
      <path
        d="M17.8 1.5L4.5 19.6h8.2L9.8 34.5l14.2-19h-8.4l2.2-14z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
}

export function PlusCircleIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="10" cy="10" r="8.5" fill="currentColor" />
      <path
        d="M10 6.2v7.6M6.2 10h7.6"
        stroke="#0E0E0E"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function PlusIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M12 5v14M5 12h14"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HomeIcon({ className = 'w-4 h-4', filled = true }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill={filled ? 'currentColor' : 'none'} className={className} aria-hidden="true">
      <path
        d="M3.5 10.6L12 3.5l8.5 7.1V20a1 1 0 0 1-1 1h-5.2v-5.8h-4.6V21H4.5a1 1 0 0 1-1-1v-9.4z"
        stroke="currentColor"
        strokeWidth={filled ? '1.2' : '1.9'}
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CommunityIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <circle cx="9" cy="8.5" r="3.2" />
      <path d="M3 19.2c0-3 2.7-5.2 6-5.2s6 2.2 6 5.2v.8H3v-.8z" />
      <circle cx="16.5" cy="9.5" r="2.5" opacity="0.88" />
      <path d="M15.8 14.3c2.5.4 4.7 2.2 4.7 4.9v.8h-4.3v-.8c0-1.9-.7-3.6-1.9-4.7.5-.1 1-.2 1.5-.2z" opacity="0.88" />
    </svg>
  );
}

export function HighlightsIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 2.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zm0 2.5a4 4 0 1 1 0 8 4 4 0 0 1 0-8z" opacity="0.25" />
      <circle cx="12" cy="9" r="6" />
      <path d="M8.5 14.2L7 21.5l5-2.6 5 2.6-1.5-7.3a7.2 7.2 0 0 1-7 0z" />
    </svg>
  );
}

export function NewsIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect
        x="3.5"
        y="4"
        width="17"
        height="14.5"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.9"
      />
      <path
        d="M8.5 18.5L12 21.5l3.5-3"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.2 8.5h9.6M7.2 11.7h9.6M7.2 14.8h6.2"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ChargeIcon({ className = 'w-6 h-6', filled = false }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      className={className}
      aria-hidden="true"
    >
      <path
        d="M13.6 2.5L5.2 13.4h6.1l-1.2 8.1 8.7-11.2h-6.1l.9-7.8z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CommentIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 5.5h15a2 2 0 0 1 2 2v8.2a2 2 0 0 1-2 2h-4.7L12 20.6l-2.8-2.9H4.5a2 2 0 0 1-2-2V7.5a2 2 0 0 1 2-2z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <circle cx="8.5" cy="11.6" r="1.15" fill="currentColor" />
      <circle cx="12" cy="11.6" r="1.15" fill="currentColor" />
      <circle cx="15.5" cy="11.6" r="1.15" fill="currentColor" />
    </svg>
  );
}

export function BookmarkIcon({ className = 'w-6 h-6', filled = false }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      className={className}
      aria-hidden="true"
    >
      <path
        d="M6.2 4h11.6a1 1 0 0 1 1 1v15.5l-6.8-4.4-6.8 4.4V5a1 1 0 0 1 1-1z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ShareIcon({ className = 'w-6 h-6' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M9.8 7.5L4.5 12l5.3 4.5v-2.7c4.5 0 7.7 1.3 9.7 4.2-.8-4.7-3.6-8.2-9.7-8.7V7.5z"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SearchIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="11" cy="11" r="6.8" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M16.2 16.2L20.5 20.5"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function FilterLinesIcon({ className = 'w-3.5 h-3.5' }: IconProps) {
  return (
    <svg viewBox="0 0 16 16" fill="none" className={className} aria-hidden="true">
      <rect x="2" y="2.5" width="12" height="11" rx="2" stroke="currentColor" strokeWidth="1.2" opacity="0.65" />
      <path
        d="M4.5 6h7M5.5 8.5h5M6.8 11h2.4"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CloseIcon({ className = 'w-5 h-5' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M6 6l12 12M18 6L6 18"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ArrowLeftIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M19 12H5m0 0l6 6m-6-6l6-6"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CheckCircleIcon({ className = 'w-4 h-4' }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M8.2 12.2l2.5 2.6 5.2-5.4"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
