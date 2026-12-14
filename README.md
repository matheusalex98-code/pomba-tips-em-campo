# Pomba Tips Em Campo

Crie o app "Painel PombaTips": um painel em português (pt-BR), pensado primeiro para celular, que mostra os jogos dos próximos dias das grandes ligas europeias com tendências e dicas de aposta de cada partida.

FONTE DE DADOS (somente leitura, sem backend, sem login, sem banco):
Buscar com fetch no navegador este JSON público (CORS liberado):
https://raw.githubusercontent.com/matheusalex98-code/painel-pombatips/main/data/painel.json
Usar React Query com refetch a cada 10 minutos e botão "Atualizar". Mostrar estados de carregando e de erro.

ESTRUTURA DO JSON:
- gerado_em (ISO com fuso), temporada, fonte, aviso (texto)
- ligas[]: { codigo, nome, pais, jogos_disputados, medias: { gols, escanteios, cartoes, over25_pct, btts_pct, mandante_vence_pct }, classificacao[]: { pos, time, pontos, jogos, saldo } }
- jogos[]: {
  id, liga, liga_nome, pais, data ("2026-12-14"), hora ("17:00", horário de Brasília), mandante, visitante, arbitro (string ou null),
  odds: { casa?, empate?, fora?, over25?, under25? },
  previsao: { gols_mandante, gols_visitante, prob: { casa, empate, fora, over15, over25, over35, btts } (0 a 1), escanteios_esperados?, prob_escanteios?: { over85, over95, over105 }, cartoes_esperados?, prob_cartoes?: { over35, over45, over55 } },
  mandante_info e visitante_info: { nome, posicao, pontos, jogos, forma ("VVEDV", mais recente primeiro à direita), forma_lado, pontos_ultimos5, momento, jogos_lado, gols_pro, gols_contra, escanteios_pro, escanteios_contra, cartoes, chutes_no_gol, over25_pct, btts_pct, sem_sofrer_pct } (os números do mandante são em casa, os do visitante são fora),
  arbitro_info: { nome, jogos, cartoes_media, liga_media, usado } ou null,
  confronto_direto[]: { data, mandante, visitante, placar, escanteios, cartoes },
  dicas[]: { mercado_id, mercado, familia ("gols" | "resultado" | "escanteios" | "cartões"), prob (0 a 1), frequencia_liga (0 a 1), odd (ou null), valor (ou null), confianca ("alta" | "média"), motivos[] (textos) },
  destaques[] (textos curtos), dados_suficientes (bool) }
- desempenho: { dicas, acertos, taxa, descricao, mercados_desligados[], por_mercado[]: { mercado, dicas, acertos, taxa, chance_media_prevista, ativo } }
Qualquer campo pode vir null: tratar sem quebrar. Alguns campos numéricos usam ponto decimal; exibir sempre com vírgula (pt-BR).

TELAS:
1) Início (lista de jogos):
- Topo: título "Painel PombaTips", data/hora da última atualização ("Atualizado em 14/12 às 06:17") e botão atualizar.
- Filtros em chips roláveis: dia (Hoje, Amanhã e os próximos dias que existirem nos dados) e liga (Todas + cada liga). Filtro "Só com dica" e filtro "Confiança alta".
- Jogos agrupados por dia e depois por liga. Card do jogo: hora, liga, mandante x visitante com posição na tabela, a forma dos últimos 5 de cada um como bolinhas coloridas (V verde, E cinza, D vermelho), e a melhor dica em destaque (mercado + chance em % + selo de confiança). Se houver mais dicas, mostrar "+2 dicas". Se não houver dica, mostrar "Sem dica forte".
2) Detalhe do jogo (rota /jogo/:id):
- Cabeçalho com times, hora, liga, árbitro.
- Seção "Dicas": cada dica em card com mercado, chance %, odd (se houver), selo de confiança e a lista de motivos.
- Seção "Previsão": placar esperado (gols), barras de probabilidade 1X2, mais de 1,5/2,5/3,5 gols, ambas marcam, escanteios esperados com chances de mais de 8,5/9,5/10,5, cartões esperados com chances de mais de 3,5/4,5/5,5.
- Seção "Comparativo" lado a lado: mandante (em casa) x visitante (fora): posição, pontos, forma, gols pró/contra, escanteios a favor/contra, cartões, chutes no gol, % mais de 2,5, % ambas marcam, % sem sofrer gol.
- Seção "Árbitro": média de cartões dele x média da liga, número de jogos; se null, "Árbitro ainda não divulgado".
- Seção "Destaques" e "Confronto direto" (lista com placar, escanteios e cartões).
3) Ligas (aba): para cada liga, médias (gols, escanteios, cartões, % mais de 2,5, % ambas marcam, % vitória do mandante) e tabela de classificação.
4) Desempenho (aba): taxa geral de acerto do teste, descrição, e tabela por mercado com dicas, acertos, taxa e chance média prevista; mercados desligados marcados como "desligado".
- Navegação inferior fixa com abas: Jogos, Ligas, Desempenho.
- Rodapé em todas as telas com o texto de "aviso" do JSON e "Fonte: football-data.co.uk".

VISUAL: tema escuro esportivo (fundo quase preto, cards em cinza escuro, verde-limão como cor de destaque), tipografia limpa, números grandes e legíveis, bom contraste. Cores dos selos: confiança alta em verde, média em âmbar. Não usar logos de ligas ou clubes nem marcas de casas de aposta.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/f71f5a44-b28c-4460-8594-7f386febe344).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
