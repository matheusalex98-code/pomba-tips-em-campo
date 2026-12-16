import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";

import { EmptyState, ErrorState, LoadingState, Meter, Panel } from "@/components/painel/ui";
import {
  dataCompleta,
  diaMes,
  fmtInt,
  fmtOdd,
  fmtProb,
  fmtRoi,
  fmtUnidades,
  painelQueryOptions,
} from "@/lib/painel";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/desempenho")({
  head: () => ({
    meta: [
      { title: "Acertos das dicas — PombaTips" },
      {
        name: "description",
        content: "Dicas publicadas com green e red, lucro em unidades e o teste da temporada por mercado.",
      },
      { property: "og:title", content: "Acertos das dicas — PombaTips" },
      {
        property: "og:description",
        content: "Dicas publicadas com green e red, lucro em unidades e o teste da temporada por mercado.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DesempenhoPage,
});

function Numero({ valor, rotulo, destaque = false }: { valor: string; rotulo: string; destaque?: boolean }) {
  return (
    <div className="min-w-0">
      <div className={cn("wide text-2xl font-extrabold leading-none", destaque ? "text-primary" : "text-foreground")}>
        {valor}
      </div>
      <div className="mt-1.5 text-xs leading-snug text-muted-foreground">{rotulo}</div>
    </div>
  );
}

function DesempenhoPage() {
  const { data, isPending, refetch } = useQuery(painelQueryOptions);
  if (!data) {
    return isPending ? <LoadingState /> : <ErrorState onRetry={() => void refetch()} />;
  }
  const h = data.historico;
  const d = data.desempenho;
  const desligados = new Set(d?.mercados_desligados ?? []);
  const mercados = d?.por_mercado ?? [];
  const ativos = mercados.filter((m) => m.ativo !== false && !(m.mercado_id != null && desligados.has(m.mercado_id)));
  const inativos = mercados.filter((m) => !ativos.includes(m));

  return (
    <div className="mx-auto max-w-2xl pt-4">
      <Link to="/resultados" className="inline-flex items-center gap-1 px-1 text-sm font-semibold text-primary">
        <ChevronLeft className="size-4" aria-hidden="true" /> Resultados por jogo
      </Link>
      <h1 className="wide mt-3 px-1 text-3xl font-extrabold text-foreground">Acerto acumulado</h1>
      <p className="mt-1 px-1 text-xs text-muted-foreground">
        Cada dica fica registrada antes do jogo e é conferida quando o resultado sai.
        {h?.inicio ? ` Registro desde ${dataCompleta(h.inicio)}.` : ""}
      </p>
      {!h || !h.publicadas ? (
        <Panel className="mt-3 p-5 text-sm text-muted-foreground">
          Ainda não há dicas registradas. Elas aparecem aqui a partir da próxima atualização.
        </Panel>
      ) : (
        <>
          <Panel className="mt-3 grid grid-cols-3 gap-4 p-5">
            <Numero valor={fmtProb(h.taxa)} rotulo={`acerto em ${fmtInt(h.fechadas)} conferidas`} destaque />
            <Numero valor={`${fmtInt(h.greens)}/${fmtInt(h.reds)}`} rotulo="greens e reds" />
            <Numero valor={fmtInt(h.pendentes)} rotulo="aguardando o jogo" />
            <Numero valor={fmtUnidades(h.lucro_unidades)} rotulo={`lucro em ${fmtInt(h.com_odd)} dicas com odd`} />
            <Numero valor={fmtRoi(h.roi)} rotulo="retorno sobre o apostado" />
            <Numero valor={fmtInt(h.publicadas)} rotulo="dicas publicadas" />
          </Panel>
          {h.ultimas && h.ultimas.length > 0 ? (
            <Panel className="mt-3 px-4">
              <ul className="divide-y divide-border">
                {h.ultimas.slice(0, 30).map((u, i) => (
                  <li key={i} className="flex items-center gap-3 py-3">
                    <span
                      className={cn(
                        "w-14 shrink-0 rounded-md py-1 text-center text-[11px] font-bold",
                        u.resultado === "green" && "bg-foreground text-background",
                        u.resultado === "red" && "bg-destructive text-destructive-foreground",
                        (u.resultado == null || u.resultado === "sem dado") && "border border-border text-muted-foreground",
                      )}
                    >
                      {u.resultado === "green" ? "GREEN" : u.resultado === "red" ? "RED" : u.resultado ?? "aguarda"}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">{u.mercado}</p>
                      <p className="truncate text-xs text-muted-foreground">
                        {u.mandante} {u.placar ?? "x"} {u.visitante}, {diaMes(u.data)}
                      </p>
                    </div>
                    <div className="shrink-0 text-right text-xs text-muted-foreground">
                      <p className="wide text-sm font-bold text-foreground">{fmtProb(u.prob)}</p>
                      {u.odd != null ? <p>odd {fmtOdd(u.odd)}</p> : <p>sem odd</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          ) : null}
        </>
      )}

      <h2 className="mt-9 px-1 text-base font-semibold text-foreground">Teste da temporada</h2>
      {!d ? (
        <EmptyState>O teste das dicas ainda não foi calculado.</EmptyState>
      ) : (
        <>
          <Panel className="mt-3 p-5">
            <div className="grid grid-cols-3 gap-4">
              <Numero valor={fmtProb(d.taxa)} rotulo={`acerto em ${fmtInt(d.dicas)} dicas`} destaque />
              <Numero valor={fmtRoi(d.roi_160)} rotulo={`retorno apostando tudo a ${fmtOdd(d.odd_alvo ?? 1.6)}`} />
              <Numero valor={fmtRoi(d.roi)} rotulo={`retorno nas ${fmtInt(d.com_odd)} dicas com odd real`} />
            </div>
            {d.descricao ? <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{d.descricao}</p> : null}
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              Apostando a 1,60, só dá lucro quem acerta mais de 62,5% das vezes. O primeiro retorno simula todas as dicas
              a 1,60; o segundo usa a odd real de fechamento, quando a fonte tem.
            </p>
          </Panel>

          {d.principal ? (
            <Panel className="mt-3 p-4 text-sm text-muted-foreground">
              Só a dica principal de cada jogo (a que aparece na lista):{" "}
              <span className="font-semibold text-foreground">{fmtProb(d.principal.taxa)}</span> de acerto em{" "}
              {fmtInt(d.principal.dicas)}, retorno a 1,60 de{" "}
              <span className="font-semibold text-foreground">{fmtRoi(d.principal.roi_160)}</span>.
            </Panel>
          ) : null}

          {d.por_liga && d.por_liga.length > 0 ? (
            <>
              <h3 className="mt-6 px-1 text-sm font-semibold text-foreground">Por liga</h3>
              <Panel className="mt-3 px-4">
                <ul className="divide-y divide-border">
                  {d.por_liga.map((l, i) => (
                    <li key={i} className="flex items-baseline gap-3 py-2.5">
                      <span className="min-w-0 flex-1 text-sm text-foreground">{l.liga}</span>
                      <span className="text-xs text-muted-foreground">
                        {fmtInt(l.dicas)} dicas, a 1,60: {fmtRoi(l.roi_160)}
                      </span>
                      <span className="wide w-12 shrink-0 text-right text-sm font-bold text-foreground">{fmtProb(l.taxa)}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            </>
          ) : null}

          <h3 className="mt-6 px-1 text-sm font-semibold text-foreground">Por mercado</h3>
          <p className="mt-1 px-1 text-xs text-muted-foreground">
            A barra é o acerto real. O risco branco é a chance que o modelo previa em média.
          </p>
          <Panel className="mt-3 px-4">
            <ul className="divide-y divide-border">
              {[...ativos, ...inativos].map((m, i) => {
                const off = inativos.includes(m);
                return (
                  <li key={m.mercado_id ?? m.mercado ?? i} className="py-3">
                    <div className="flex items-baseline gap-3">
                      <span className={cn("min-w-0 flex-1 text-sm", off ? "text-muted-foreground" : "text-foreground")}>
                        {m.mercado ?? "–"}
                        {off ? <span className="ml-2 text-xs">desligado</span> : null}
                      </span>
                      <span className={cn("wide shrink-0 text-base font-bold", off ? "text-muted-foreground" : "text-foreground")}>
                        {fmtProb(m.taxa)}
                      </span>
                    </div>
                    <div className="mt-2">
                      <Meter value={m.taxa} destaque={!off} marca={m.chance_media_prevista} />
                    </div>
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      {fmtInt(m.acertos)} de {fmtInt(m.dicas)}, previsto {fmtProb(m.chance_media_prevista)}
                      {`, retorno a 1,60: ${fmtRoi(m.roi_160)}`}
                      {m.com_odd ? `, com odd real: ${fmtRoi(m.roi)}` : ""}
                    </p>
                  </li>
                );
              })}
            </ul>
          </Panel>
        </>
      )}
    </div>
  );
}
