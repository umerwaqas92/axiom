import type { SVGProps } from "react";

type P = SVGProps<SVGSVGElement>;
const b = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export const HomeIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="m3 10 9-7 9 7v9a2 2 0 0 1-2 2h-4v-6H9v6H5a2 2 0 0 1-2-2v-9Z" /></svg>
);
export const BookIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="M4 19V5a2 2 0 0 1 2-2h12v18H6a2 2 0 0 1-2-2Zm0 0a2 2 0 0 1 2-2h12" /><path d="M8 7h6M8 11h5" /></svg>
);
export const DatabaseIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><ellipse cx="12" cy="5" rx="8" ry="3" /><path d="M4 5v7c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12v7c0 1.7 3.6 3 8 3s8-1.3 8-3v-7" /></svg>
);
export const ZapIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="M13 2 5 14h6l-1 8 8-12h-6l1-8Z" /></svg>
);
export const WorkflowIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /><path d="M10 6.5h4a3 3 0 0 1 3 3V14M6.5 10v4a3 3 0 0 0 3 3H14" /></svg>
);
export const GridIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></svg>
);
export const ActivityIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="M3 12h4l3 8 4-16 3 8h4" /></svg>
);
export const AnalyticsIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>
);
export const FlaskIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="M9 3h6M10 3v6l-5 8a3 3 0 0 0 2.6 4h8.8A3 3 0 0 0 19 17l-5-8V3" /><path d="M7.5 14h9" /></svg>
);
export const ContactsIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></svg>
);
export const RadioIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><circle cx="12" cy="12" r="2" /><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 16.2a6 6 0 0 0 0-8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 19.1a10 10 0 0 0 0-14.2" /></svg>
);
export const TicketIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 6v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-6V7Z" /><path d="M13 5v14" strokeDasharray="2 3" /></svg>
);
export const SettingsIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 0 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 0 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.5-1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 0 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 1 1.5h.1a1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 0 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></svg>
);
export const ChevronDown = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="m6 9 6 6 6-6" /></svg>
);
export const ChevronRight = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="m9 6 6 6-6 6" /></svg>
);
export const SearchIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
);
export const PlusIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="M12 5v14M5 12h14" /></svg>
);
export const DotsIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><circle cx="5" cy="12" r="1" /><circle cx="12" cy="12" r="1" /><circle cx="19" cy="12" r="1" /></svg>
);
export const FilterIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="M3 5h18l-7 8v6l-4 2v-8L3 5Z" /></svg>
);
export const DownloadIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="M12 3v12m0 0 4-4m-4 4-4-4M4 21h16" /></svg>
);
export const ClockIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);
export const CheckCircle = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><circle cx="12" cy="12" r="9" /><path d="m8.5 12 2.5 2.5 4.5-5" /></svg>
);
export const AlertIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="M12 3 2.5 20h19L12 3Z" /><path d="M12 9v5M12 17.5v.5" /></svg>
);
export const BellIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="M18 9a6 6 0 1 0-12 0c0 6-2 7-2 7h16s-2-1-2-7M10 20a2 2 0 0 0 4 0" /></svg>
);
export const SparkIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M5.6 5.6l2.8 2.8M15.6 15.6l2.8 2.8M18.4 5.6l-2.8 2.8M8.4 15.6l-2.8 2.8" /></svg>
);
export const ExternalIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="M14 4h6v6M20 4l-8 8M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" /></svg>
);
export const BotIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><rect x="4" y="8" width="16" height="12" rx="4" /><path d="M12 4v4M9 14h.01M15 14h.01M9 17h6" /></svg>
);
export const GlobeIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><circle cx="12" cy="12" r="9" /><path d="M3 12h18M12 3c2.5 2.5 3.8 5.6 3.8 9S14.5 18.5 12 21c-2.5-2.5-3.8-5.6-3.8-9S9.5 5.5 12 3Z" /></svg>
);
export const MailIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m4 7 8 6 8-6" /></svg>
);
export const PhoneIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" /></svg>
);
export const PlayIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><path d="m8 5 11 7-11 7V5Z" /></svg>
);
export const CardIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M3 10h18M7 15h3" /></svg>
);
export const KeyIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><circle cx="8" cy="15" r="4" /><path d="m11 12 9-9M17 6l2 2M14 9l2 2" /></svg>
);
export const TeamIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><circle cx="9" cy="8" r="3" /><path d="M3 20a6 6 0 0 1 12 0M16 5a3 3 0 0 1 0 6M18 20a5 5 0 0 0-3-4.6" /></svg>
);
export const SlackIcon = (p: P) => (
  <svg viewBox="0 0 24 24" {...b} {...p}><rect x="3" y="3" width="18" height="18" rx="5" /><path d="M8 9h8M8 12h8M8 15h5" /></svg>
);
