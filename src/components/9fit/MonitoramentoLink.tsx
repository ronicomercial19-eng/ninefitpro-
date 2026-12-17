import { Activity, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";

export function MonitoramentoLink() {
  return <Link to="/9fit/recovery" className="flex items-center gap-3 rounded-2xl border border-primary/25 bg-card p-4 text-foreground transition-colors hover:border-primary">
    <span className="rounded-xl bg-primary/10 p-3 text-primary"><Activity className="h-5 w-5" /></span>
    <span className="flex-1"><span className="block font-semibold">Monitoramento</span><span className="block text-xs text-muted-foreground">Sono, recuperação e evolução</span></span>
    <ArrowRight className="h-4 w-4 text-primary" />
  </Link>;
}
