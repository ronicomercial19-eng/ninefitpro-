import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Activity, Apple, ArrowRight, Heart, Moon, RefreshCw, ShieldAlert, Droplets, Dumbbell, TrendingUp } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { BottomNavigation } from "@/components/9fit/BottomNavigation";
import { displayValue, readMonitor, type Metric } from "@/lib/monitoramento";

function dateLabel(value: string | null) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
}
function MetricCard({ label, metric, unit, icon: Icon }: { label: string; metric: Metric; unit: string; icon: typeof Activity }) {
  const date = dateLabel(metric.observedAt);
  return <article className="rounded-2xl border border-border bg-card p-4">
    <Icon className="mb-3 h-5 w-5 text-primary" aria-hidden="true" />
    <h3 className="text-xs text-muted-foreground">{label}</h3>
    <p className="mt-1 text-lg font-semibold">{displayValue(metric.value, unit)}</p>
    <p className="mt-2 break-words text-xs text-muted-foreground">{metric.source ? `Fonte: ${metric.source}` : "Fonte não informada"}{date ? ` · ${date}` : ""}</p>
    {metric.status === "stale" && <p className="mt-1 text-xs text-amber-500">Leitura anterior</p>}
    {metric.status === "error" && <p className="mt-1 text-xs text-destructive">Leitura indisponível</p>}
  </article>;
}
const shortcuts = [
  { label: "Treino", path: "/9fit/train", icon: Dumbbell },
  { label: "Nutrição e água", path: "/9fit/dieta", icon: Apple },
  { label: "Histórico e evolução", path: "/9fit/progresso", icon: TrendingUp },
];
export default function Recovery() {
  const { user, loading } = useAuth();
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);
  const query = useQuery({
    queryKey: ["monitoramento-nine", user?.id],
    enabled: !!user?.id && online,
    retry: false,
    staleTime: 30_000,
    queryFn: async ({ signal }) => {
      // The server resolves the authenticated athlete. No athlete ID is supplied by the client.
      const { data, error } = await (supabase as any).rpc("fn_get_hub_snapshot").abortSignal(signal);
      if (error) throw error;
      if (!data || typeof data !== "object") throw new Error("Leitura indisponível");
      if (data.status === "no_athlete_profile") throw new Error("Perfil de atleta não vinculado.");
      return readMonitor(data);
    },
  });
  const m = query.data;
  useEffect(() => {
    if (!user?.id || !online) return;
    const refresh = () => { void query.refetch(); };
    const events = ["9fit:sync_updated", "9fit:workout-updated", "9fit:nutrition-updated", "9fit:vitals-updated", "9fit:water-updated", "9fit:day-reviewed"];
    events.forEach(event => window.addEventListener(event, refresh));
    return () => events.forEach(event => window.removeEventListener(event, refresh));
  }, [user?.id, online, query.refetch]);
  return <main className="fitpro-orange min-h-screen bg-background pb-28">
    <div className="mx-auto max-w-5xl space-y-6 px-4 pt-6 sm:px-6">
      <header className="border-b border-border pb-5">
        <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary">Nine Pro / Monitoramento</p>
        <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-4xl">Seu estado e recuperação</h1>
        <p className="mt-2 text-sm text-muted-foreground">Acompanhe os registros do seu dia e da sua semana.</p>
      </header>
      {!online && <p role="status" className="rounded-xl border border-border p-4">Sem conexão. Conecte-se para consultar os dados atualizados.</p>}
      {online && (loading || (user && query.isPending)) && <p role="status">Carregando monitoramento…</p>}
      {!loading && !user && <p role="alert">Entre na sua conta para consultar seus registros.</p>}
      {online && user && query.isError && <div role="alert" className="rounded-2xl border border-border p-4">
        <p>Não foi possível carregar o monitoramento. Verifique sua conexão e tente novamente.</p>
        <button className="mt-3 inline-flex items-center gap-2 text-primary" onClick={() => void query.refetch()}><RefreshCw size={16} /> Tentar novamente</button>
      </div>}
      {online && user && m && !query.isError && <>
        <section className="rounded-3xl border border-primary/25 bg-card p-5">
          <p className="text-xs uppercase tracking-widest text-primary">Resumo diário</p>
          <div className="mt-3 grid gap-4 sm:grid-cols-2">
            <div><p className="text-sm text-muted-foreground">Sync Score</p><p className="text-3xl font-bold">{displayValue(m.sync.value, "/ 100")}</p></div>
            <div><p className="text-sm text-muted-foreground">Prontidão calculada</p><p className="text-2xl font-semibold">{displayValue(m.readiness, "/ 100")}</p></div>
          </div>
          <p className="mt-3 text-xs text-muted-foreground">{dateLabel(m.generatedAt) ? `Atualizado em ${dateLabel(m.generatedAt)}` : "Data da leitura indisponível"}</p>
          {m.hasContext && !m.calibrated && <p className="mt-3 text-sm text-muted-foreground">O check-in diário ainda não está completo. <Link className="text-primary underline" to="/9fit/hub">Abrir o Hub</Link></p>}
          {m.reviewRequired && <div role="alert" className="mt-4 flex gap-2 rounded-xl border border-amber-500/40 p-3 text-sm"><ShieldAlert size={20} className="shrink-0 text-amber-500" /><span>Há sinais que precisam de revisão com seu profissional antes do treino. <Link className="underline" to="/9fit/ajuste-treino">Revisar ajuste</Link></span></div>}
          <p className="mt-3 text-xs text-muted-foreground">Indicadores de acompanhamento não substituem avaliação profissional.</p>
        </section>
        <section>
          <h2 className="mb-3 text-lg font-semibold">Sinais e registros</h2>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <MetricCard label="Variabilidade cardíaca" metric={m.hrv} unit="ms" icon={Activity} />
            <MetricCard label="Frequência cardíaca" metric={m.heartRate} unit="bpm" icon={Heart} />
            <MetricCard label="Água" metric={m.water} unit="ml" icon={Droplets} />
            <MetricCard label="Calorias de atividade" metric={m.calories} unit="kcal" icon={Apple} />
          </div>
        </section>
        <section>
          <h2 className="mb-3 text-lg font-semibold">Dimensões do acompanhamento</h2>
          <p className="mb-3 text-xs text-muted-foreground">Indicadores de acompanhamento calculados pelo Nine Pro a partir dos registros disponíveis.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <MetricCard label="Treino" metric={m.treino} unit="/ 100" icon={Dumbbell} />
            <MetricCard label="Nutrição" metric={m.nutri} unit="/ 100" icon={Apple} />
            <MetricCard label="Sono" metric={m.sono} unit="/ 100" icon={Moon} />
            <MetricCard label="Mobilidade" metric={m.mob} unit="/ 100" icon={Activity} />
            <MetricCard label="Hidratação" metric={m.hidr} unit="/ 100" icon={Droplets} />
          </div>
        </section>
        <section className="rounded-2xl border border-border bg-card p-5">
          <h2 className="text-lg font-semibold">Últimos 7 dias</h2>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[["Treinos", m.workouts], ["Registros de nutrição", m.meals], ["Minutos", m.minutes]].map(([label, value]) =>
              <div key={String(label)}><p className="font-semibold">{displayValue(value as number | null)}</p><p className="text-xs text-muted-foreground">{label}</p></div>)}
          </div>
        </section>
      </>}
      <section className="space-y-2">
        <h2 className="text-lg font-semibold">Continuar no Nine Pro</h2>
        {shortcuts.map(({ label, path, icon: Icon }) => <Link key={path} to={path} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:border-primary">
          <Icon className="h-5 w-5 text-primary" /><span className="flex-1 text-sm font-medium">{label}</span><ArrowRight className="h-4 w-4" />
        </Link>)}
      </section>
      {online && user && <button onClick={() => void query.refetch()} disabled={query.isFetching} className="inline-flex items-center gap-2 text-sm text-primary disabled:opacity-50"><RefreshCw size={16} /> Atualizar leitura</button>}
    </div>
    <BottomNavigation />
  </main>;
}
