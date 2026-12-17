export type Metric = { value: number | null; status: string; source: string | null; observedAt: string | null };
const object = (v: unknown): Record<string, unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
export function finiteNumber(v: unknown): number | null {
  if (typeof v !== "number" && (typeof v !== "string" || !v.trim())) return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
export function readMetric(v: unknown): Metric {
  const m = object(v);
  const status = typeof m.status === "string" ? m.status : "not_collected";
  const source = typeof m.source === "string" ? m.source : Array.isArray(m.source) ? m.source.filter(x => typeof x === "string").join(", ") : null;
  return { value: ["available", "stale"].includes(status) ? finiteNumber(m.value) : null, status, source: source || null, observedAt: typeof m.observed_at === "string" ? m.observed_at : null };
}
export function readMonitor(v: unknown) {
  const s = object(v), d = object(s.dimensions), vit = object(s.vitals), w = object(s.weekly), c = object(s.context), calibration = object(c.calibration), safety = object(c.safety), sync = object(c.sync);
  return {
    sync: readMetric(s.sync), treino: readMetric(d.treino), nutri: readMetric(d.nutri),
    sono: readMetric(d.sono), mob: readMetric(d.mob), hidr: readMetric(d.hidr),
    hrv: readMetric(vit.hrv), heartRate: readMetric(vit.heart_rate),
    water: readMetric(vit.water), calories: readMetric(vit.calories),
    workouts: finiteNumber(w.treinos), meals: finiteNumber(w.nutri), minutes: finiteNumber(w.minutos),
    readiness: finiteNumber(sync.readiness), hasContext: Object.keys(c).length > 0, calibrated: calibration.complete === true,
    reviewRequired: safety.review_required === true,
    generatedAt: typeof s.generated_at === "string" ? s.generated_at : null,
  };
}
export function displayValue(value: number | null, unit = ""): string {
  return value === null ? "Sem registro" : `${new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(value)}${unit ? " " + unit : ""}`;
}
