import type { ReactNode } from "react";

// Small stroke icons (Lucide-style) so we don't need an icon dependency.
function Svg({ children, size = 18 }: { children: ReactNode; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const IconShield = ({ size }: { size?: number }) => (
  <Svg size={size}><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z" /><path d="M9 12l2 2 4-4" /></Svg>
);
export const IconGrid = ({ size }: { size?: number }) => (
  <Svg size={size}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></Svg>
);
export const IconMonitor = ({ size }: { size?: number }) => (
  <Svg size={size}><rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" /></Svg>
);
export const IconUsers = ({ size }: { size?: number }) => (
  <Svg size={size}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5" /><path d="M16 4.6a3.5 3.5 0 010 6.8M18 14.8c2 .7 3.3 2.4 3.7 5.2" /></Svg>
);
export const IconSearch = ({ size }: { size?: number }) => (
  <Svg size={size}><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></Svg>
);
export const IconMoon = ({ size }: { size?: number }) => (
  <Svg size={size}><path d="M21 13A9 9 0 1111 3a7 7 0 0010 10z" /></Svg>
);
export const IconSun = ({ size }: { size?: number }) => (
  <Svg size={size}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></Svg>
);
export const IconTrash = ({ size }: { size?: number }) => (
  <Svg size={size}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Svg>
);
export const IconIdCard = ({ size }: { size?: number }) => (
  <Svg size={size}><rect x="2.5" y="5" width="19" height="14" rx="2" /><circle cx="8.5" cy="11" r="2" /><path d="M5.5 16c.5-1.6 1.6-2.4 3-2.4s2.5.8 3 2.4M14 10h5M14 13.5h4" /></Svg>
);
export const IconDownload = ({ size }: { size?: number }) => (
  <Svg size={size}><path d="M12 4v11M7 11l5 5 5-5M5 20h14" /></Svg>
);
export const IconArrowUp =({ size }: { size?: number }) => (
  <Svg size={size}><path d="M12 19V5M5 12l7-7 7 7" /></Svg>
);
export const IconArrowDown = ({ size }: { size?: number }) => (
  <Svg size={size}><path d="M12 5v14M19 12l-7 7-7-7" /></Svg>
);
export const IconSort = ({ size }: { size?: number }) => (
  <Svg size={size}><path d="M8 4v16M4 8l4-4 4 4M16 20V4M12 16l4 4 4-4" /></Svg>
);
export const IconServer =({ size }: { size?: number }) => (
  <Svg size={size}><rect x="3" y="4" width="18" height="7" rx="2" /><rect x="3" y="13" width="18" height="7" rx="2" /><path d="M7 7.5h.01M7 16.5h.01" /></Svg>
);
export const IconUser =({ size }: { size?: number }) => (
  <Svg size={size}><circle cx="12" cy="8" r="4" /><path d="M4 21c.7-4 3.7-6 8-6s7.3 2 8 6" /></Svg>
);
export const IconCheckCircle = ({ size }: { size?: number }) => (
  <Svg size={size}><circle cx="12" cy="12" r="9" /><path d="M8 12.5l2.8 2.8L16 9.5" /></Svg>
);
export const IconXCircle = ({ size }: { size?: number }) => (
  <Svg size={size}><circle cx="12" cy="12" r="9" /><path d="M9 9l6 6M15 9l-6 6" /></Svg>
);
export const IconAlert = ({ size }: { size?: number }) => (
  <Svg size={size}><path d="M12 3l10 18H2L12 3z" /><path d="M12 10v5M12 18h.01" /></Svg>
);
export const IconLock =({ size }: { size?: number }) => (
  <Svg size={size}><rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 018 0v4" /></Svg>
);
export const IconFilter =({ size }: { size?: number }) => (
  <Svg size={size}><path d="M3 5h18l-7 8v6l-4 2v-8L3 5z" /></Svg>
);
export const IconChevronLeft =({ size }: { size?: number }) => (
  <Svg size={size}><path d="M15 6l-6 6 6 6" /></Svg>
);
export const IconChevronRight = ({ size }: { size?: number }) => (
  <Svg size={size}><path d="M9 6l6 6-6 6" /></Svg>
);
export const IconEdit = ({ size }: { size?: number }) => (
  <Svg size={size}><path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4" /></Svg>
);
export const IconReport = ({ size }: { size?: number }) => (
  <Svg size={size}><path d="M6 3h8l4 4v14H6V3zM14 3v4h4M9 12h6M9 16h6M9 9h2" /></Svg>
);
export const IconColumns = ({ size }: { size?: number }) => (
  <Svg size={size}><rect x="3.5" y="5" width="17" height="14" rx="2" /><path d="M9.5 5v14M14.5 5v14" /></Svg>
);
export const IconWindows = ({ size }: { size?: number }) => (
  <Svg size={size}><rect x="3" y="3" width="8" height="8" rx="1" fill="currentColor" /><rect x="13" y="3" width="8" height="8" rx="1" fill="currentColor" /><rect x="3" y="13" width="8" height="8" rx="1" fill="currentColor" /><rect x="13" y="13" width="8" height="8" rx="1" fill="currentColor" /></Svg>
);
export const IconApple = ({ size }: { size?: number }) => (
  <Svg size={size}><path d="M12 20.94c1.5 0 2.75 1.06 4 1.06 3 0 6-8 6-12.22A4.91 4.91 0 0 0 17 5c-2.22 0-4 1.44-5 2-1-.56-2.78-2-5-2a4.9 4.9 0 0 0-5 4.78C2 14 5 22 8 22c1.25 0 2.5-1.06 4-1.06z" /><path d="M10 2c1 .5 2 2 2 5" /></Svg>
);
export const IconTerminal = ({ size }: { size?: number }) => (
  <Svg size={size}><path d="M4 17l6-6-6-6M12 19h8" /></Svg>
);
export const IconUserPlus = ({ size }: { size?: number }) => (
  <Svg size={size}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20c.6-3.5 3.2-5.5 6.5-5.5s5.9 2 6.5 5.5M19 8v6M16 11h6" /></Svg>
);

// Picks the icon that matches an operating system name or Sophos platform value.
export function OsIcon({ os, platform, size = 15 }: { os?: string | null; platform?: string | null; size?: number }) {
  const s = `${os ?? ""} ${platform ?? ""}`.toLowerCase();
  if (s.includes("windows")) return <IconWindows size={size} />;
  if (/mac|darwin|ios/.test(s)) return <IconApple size={size} />;
  if (/linux|ubuntu|debian|centos|red hat|rhel|fedora|suse/.test(s)) return <IconTerminal size={size} />;
  return <IconMonitor size={size} />;
}
export const IconInfo = ({ size }: { size?: number }) => (
  <Svg size={size}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></Svg>
);export const IconKey = ({ size }: { size?: number }) => (
  <Svg size={size}><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M16 7l3 3M14 9l2 2" /></Svg>
);
export const IconSettings = ({ size }: { size?: number }) => (
  <Svg size={size}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z" /></Svg>
);