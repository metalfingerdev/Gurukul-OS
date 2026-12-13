<script lang="ts">
  import { colName, evaluate, type Cells } from "./formula.js";

  let { content, readonly, onchange }: { content: string; readonly: boolean; onchange: (json: string) => void } = $props();

  const COLS = 14;
  const ROWS = 60;
  const parse = (s: string): Cells => {
    try {
      return (JSON.parse(s) as { cells?: Cells }).cells ?? {};
    } catch {
      return {};
    }
  };
  // svelte-ignore state_referenced_locally
  let cells = $state<Cells>(parse(content));
  let active = $state<string | null>(null);

  const shown = (id: string) => {
    const v = evaluate(cells, id);
    return typeof v === "number" ? String(v) : v;
  };
  const set = (id: string, value: string) => {
    if (value === "") delete cells[id];
    else cells[id] = value.slice(0, 500);
    onchange(JSON.stringify({ cells }));
  };
  const total = $derived(Object.keys(cells).length);
</script>

<div class="sheet" data-designed>
  <p class="formula">
    <b>{active ?? "—"}</b>
    <span>{active ? (cells[active] ?? "") : "Type numbers, text or formulas like =SUM(A1:A5) or =B2*C2"}</span>
  </p>
  <div class="scroll">
    <table>
      <thead>
        <tr>
          <th></th>
          {#each { length: COLS } as _, c (c)}<th>{colName(c)}</th>{/each}
        </tr>
      </thead>
      <tbody>
        {#each { length: ROWS } as _, r (r)}
          <tr>
            <th>{r + 1}</th>
            {#each { length: COLS } as _, c (c)}
              {@const id = colName(c) + (r + 1)}
              <td>
                <input
                  aria-label={id}
                  {readonly}
                  value={active === id ? (cells[id] ?? "") : shown(id)}
                  class:num={typeof evaluate(cells, id) === "number"}
                  onfocus={() => (active = id)}
                  onblur={() => (active = null)}
                  onchange={(e) => set(id, e.currentTarget.value)}
                />
              </td>
            {/each}
          </tr>
        {/each}
      </tbody>
    </table>
  </div>
  <small>{total} filled cells</small>
</div>

<style lang="postcss">
  @reference 'src/app.css';

  .sheet {
    @apply flex flex-col gap-2;
    .formula { @apply flex gap-2 rounded-lg border border-border-muted bg-foreground px-3 py-2 text-sm; b { @apply w-10 text-primary; } span { @apply truncate text-text-muted; } }
    .scroll { @apply max-h-[65dvh] overflow-auto rounded-lg border border-border-muted bg-foreground; }
    table { @apply border-collapse text-sm; }
    th { @apply sticky top-0 z-[1] min-w-24 border border-border-muted bg-midground px-2 py-1 text-center font-medium text-text-muted; }
    tbody th { @apply left-0 z-[2] min-w-10 px-1; }
    td { @apply border border-border-muted p-0; }
    input { @apply block w-24 min-w-24 border-0 bg-transparent px-2 py-1.5 focus:bg-primary-tint focus:ring-0; }
    input.num { @apply text-right tabular-nums; }
    small { @apply text-text-muted; }
  }
</style>
