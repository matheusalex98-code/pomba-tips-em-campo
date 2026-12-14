<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Panel data is read in the browser with `useQuery(painelQueryOptions)` from `src/lib/painel.ts` (no loader, no server function): the user wants a client-only, read-only app with visible loading and error states.
- All formatting, filtering, sorting and grouping rules live in `src/lib/painel.ts` and are covered by `src/test/painel.test.ts`; components only render.
- Every JSON field is treated as nullable; format through the `fmt*` helpers so missing values show "–" and decimals use a comma.
- Single dark theme defined on `:root` in `src/styles.css`; shared page chrome (top bar, footer, bottom tabs) lives in `src/components/painel/chrome.tsx` and is mounted in `__root.tsx`.
- The ticket ("Bilhete") is a bottom drawer, not a route; its items live in localStorage via `src/lib/bilhete.ts` (only on this device).
- Data is generated in this repo by `dados/build.py` (Action "Atualizar dados", twice a day) into `dados/painel.json`; the app fetches it from raw.githubusercontent.com, so this repo must stay public. The API key lives only in the `FOOTBALL_DATA_ORG_KEY` Actions secret. Tips arrive already chosen (one per market type — goals, 1st half, BTTS, result, corners, cards, shots on target, team and total — the line whose fair odd is closest to 1,60; real odds must be >= 1,50, negative value is shown, not hidden) and scored (`pontuacao`); the UI only orders and shows them.
- Changes go through GitHub (no Lovable chat, to save credits). Branches named `visual-*` run the "Prints" workflow, which saves phone-size screenshots to the `prints-ci` branch.

