type NavigatorHints = Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };

/** Phones, small machines and visitors who save data keep the photograph. */
export const canDraw = () => {
  const { connection, deviceMemory = 8 } = navigator as NavigatorHints;
  if (connection?.saveData || deviceMemory < 4 || !window.matchMedia("(min-width: 48rem)").matches) return false;
  try {
    const context = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
};
