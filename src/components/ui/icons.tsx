type IconProps = { className?: string };

function Icon({ className = "size-5", children }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"
      strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const AccountIcon = (p: IconProps) => (
  <Icon {...p}><circle cx="12" cy="8" r="3.75" /><path d="M4.5 20.25c.9-3.9 3.7-6 7.5-6s6.6 2.1 7.5 6" /></Icon>
);
export const SunIcon = (p: IconProps) => (
  <Icon {...p}><circle cx="12" cy="12" r="4" /><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M18.7 5.3l-1.4 1.4M6.7 17.3l-1.4 1.4" /></Icon>
);
export const MoonIcon = (p: IconProps) => (
  <Icon {...p}><path d="M20 14.2A8.25 8.25 0 0 1 9.8 4a8.25 8.25 0 1 0 10.2 10.2Z" /></Icon>
);
export const ArrowIcon = (p: IconProps) => (
  <Icon {...p}><path d="M4 12h16M14 6l6 6-6 6" /></Icon>
);
export const PauseIcon = (p: IconProps) => (
  <Icon {...p}><path d="M9 6v12M15 6v12" /></Icon>
);
export const PlayIcon = (p: IconProps) => (
  <Icon {...p}><path d="M8 5.5v13l10.5-6.5Z" /></Icon>
);
export const CheckIcon = (p: IconProps) => (
  <Icon {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Icon>
);
export const BagIcon = (p: IconProps) => (
  <Icon {...p}><path d="M5.25 8.5h13.5l1 11.75H4.25Z" /><path d="M8.75 10.75V7a3.25 3.25 0 0 1 6.5 0v3.75" /></Icon>
);
export const HeartIcon = (p: IconProps) => (
  <Icon {...p}><path d="M12 19.75S4 15 4 9.4A4.15 4.15 0 0 1 12 7.6a4.15 4.15 0 0 1 8 1.8c0 5.6-8 10.35-8 10.35Z" /></Icon>
);
export const SearchIcon = (p: IconProps) => (
  <Icon {...p}><circle cx="10.75" cy="10.75" r="6.25" /><path d="m15.4 15.4 4.85 4.85" /></Icon>
);
export const CloseIcon = (p: IconProps) => (
  <Icon {...p}><path d="m5.5 5.5 13 13M18.5 5.5l-13 13" /></Icon>
);
export const PlusIcon = (p: IconProps) => (
  <Icon {...p}><path d="M12 5.5v13M5.5 12h13" /></Icon>
);
export const MinusIcon = (p: IconProps) => (
  <Icon {...p}><path d="M5.5 12h13" /></Icon>
);
