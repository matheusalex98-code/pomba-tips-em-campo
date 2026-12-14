# Dados do Painel PombaTips

Jogos dos próximos 7 dias das grandes ligas europeias, com tendências de cada partida
(gols, escanteios, cartões, árbitro, mando de campo, momento) e dicas estatísticas.

- `dados/build.py` baixa os CSVs grátis de [football-data.co.uk](https://www.football-data.co.uk) e gera `dados/painel.json`.
- A Action `Atualizar dados` roda todo dia às 06:17 e 12:17 (Brasília) e salva o JSON no repositório.
- O painel lê: `https://raw.githubusercontent.com/matheusalex98-code/pomba-tips-em-campo/main/dados/painel.json` (o repositório precisa ser público)

Ligas: Premier League, Championship, La Liga, Serie A, Bundesliga, Ligue 1, Primeira Liga, Eredivisie.

## football-data.org (opcional)
Com o segredo `FOOTBALL_DATA_ORG_KEY` cadastrado no repositório, a Action também busca:
- o árbitro dos próximos jogos das ligas (entra no cálculo de cartões);
- os jogos da Champions League, mostrados sem dica automática (times de ligas diferentes).
Sem o segredo, tudo continua funcionando só com o football-data.co.uk.

## Histórico real
`dados/historico.json` guarda cada dica publicada antes do jogo e, quando o resultado sai, marca green ou red.
O painel mostra a taxa e o lucro em unidades (só nas dicas que tinham odd).

## Como as dicas são calculadas
- Gols: modelo de Poisson com força de ataque/defesa de cada time **no seu mando** (casa/fora), comparada à média da liga.
- Escanteios e cartões: mesma ideia; nos cartões entra o perfil do árbitro (temporada atual + 2 anteriores) quando ele tem 4+ jogos.
- Gols usam metade gols reais e metade xG, quando a fonte traz xG.
- Uma dica só aparece se a chance estimada for ≥ 60% e ao menos 8 pontos acima da frequência daquele mercado na liga.
- Com odd conhecida: só entra se a odd for ≥ 1,50 e pagar mais que a chance (valor positivo). Sem odd na fonte (escanteios, cartões, 1º tempo...), a dica aparece com a odd mínima que a casa precisa pagar.
- A correção das chances e os mercados desligados vêm do teste na temporada passada; o teste da temporada atual mede acerto e lucro sem usar as próprias respostas.
- `desempenho` no JSON: teste nos jogos já disputados da temporada, usando só os jogos anteriores a cada um.

Dicas estatísticas não são garantia de resultado. Aposte com responsabilidade.


