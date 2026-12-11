import type { ReactNode } from 'react'
const I = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>{children}</svg>
)
export const IHome = () => <I><path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" /></I>
export const IList = () => <I><path d="M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></I>
export const IBill = () => <I><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 8h8M8 12h8M8 16h5" /></I>
export const IMore = () => <I><path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3" /></I>
export const IPlus = () => <I><path d="M12 5v14M5 12h14" strokeWidth="2.4" /></I>
export const IPrev = () => <I><path d="M15 6l-6 6 6 6" /></I>
export const INext = () => <I><path d="M9 6l6 6-6 6" /></I>
export const IMoon = () => <I><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /></I>
export const ISun = () => <I><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" /></I>
export const IGrid = () => <I><path d="M4 4h16v16H4zM4 12h16M12 4v16" /></I>
export const IDots = () => <I><path d="M6 6h.01M12 6h.01M18 6h.01M6 12h.01M12 12h.01M18 12h.01M6 18h.01M12 18h.01M18 18h.01" strokeWidth="3" /></I>
