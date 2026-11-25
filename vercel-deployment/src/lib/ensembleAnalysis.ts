// The merge step's account of where the models agreed and split, as it arrives
// over the network. The backend validates it, but this is a trust boundary
// (model output, proxied), so the shape is checked again before it is rendered.

export interface DisputedPoint {
  point: string;
  positions: { bot: string; stance: string }[];
}

export interface EnsembleAnalysis {
  agreed: string[];
  disputed: DisputedPoint[];
  /** agreed / (agreed + disputed), 0..1. */
  agreement: number;
}

const isText = (v: unknown): v is string => typeof v === "string" && v.trim().length > 0;

/** A well-formed analysis, or null for anything missing or malformed. */
export function parseEnsembleAnalysis(raw: unknown): EnsembleAnalysis | null {
  if (!raw || typeof raw !== "object") return null;
  const data = raw as Record<string, unknown>;

  const agreed = Array.isArray(data.agreed) ? data.agreed.filter(isText) : [];
  const disputed: DisputedPoint[] = [];
  if (Array.isArray(data.disputed)) {
    for (const item of data.disputed) {
      if (!item || typeof item !== "object") continue;
      const { point, positions } = item as Record<string, unknown>;
      if (!isText(point)) continue;
      const kept = Array.isArray(positions)
        ? positions
            .filter((p): p is { bot: string; stance: string } => !!p && isText((p as any).bot) && isText((p as any).stance))
            .map((p) => ({ bot: p.bot, stance: p.stance }))
        : [];
      disputed.push({ point, positions: kept });
    }
  }

  const total = agreed.length + disputed.length;
  if (total === 0) return null;
  // Recomputed rather than trusted, so a stray value can't render "130%".
  return { agreed, disputed, agreement: agreed.length / total };
}
