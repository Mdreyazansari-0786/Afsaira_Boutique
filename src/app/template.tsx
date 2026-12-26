import { ScrollEffects } from "@/components/motion/scroll-effects";

/** Re-created on every navigation: gives pages a soft entrance and fresh scroll effects. */
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <div className="page-enter">
      {children}
      <ScrollEffects />
    </div>
  );
}
