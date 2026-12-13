<script lang="ts">
  type Ev = { id: string; date: string; time: string; title: string };
  let { content, readonly, onchange }: { content: string; readonly: boolean; onchange: (json: string) => void } = $props();

  const parse = (s: string): Ev[] => {
    try {
      return (JSON.parse(s) as { events?: Ev[] }).events ?? [];
    } catch {
      return [];
    }
  };
  // svelte-ignore state_referenced_locally
  let events = $state<Ev[]>(parse(content));
  const today = new Date();
  let year = $state(today.getFullYear());
  let month = $state(today.getMonth());
  let selected = $state(`${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`);
  let title = $state("");
  let time = $state("");

  const iso = (d: number) => `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
  const lead = $derived((new Date(year, month, 1).getDay() + 6) % 7); // weeks start on Monday
  const days = $derived(new Date(year, month + 1, 0).getDate());
  const label = $derived(new Date(year, month, 1).toLocaleDateString("en-IN", { month: "long", year: "numeric" }));
  const step = (d: number) => {
    const n = new Date(year, month + d, 1);
    year = n.getFullYear();
    month = n.getMonth();
  };
  const on = (date: string) => events.filter((e) => e.date === date).sort((a, b) => a.time.localeCompare(b.time));
  const push = () => onchange(JSON.stringify({ events }));
  const add = (e: SubmitEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    events.push({ id: crypto.randomUUID(), date: selected, time, title: title.trim().slice(0, 120) });
    title = time = "";
    push();
  };
  const del = (id: string) => {
    events = events.filter((e) => e.id !== id);
    push();
  };
</script>

<div class="cal" data-designed>
  <div class="head">
    <button type="button" onclick={() => step(-1)} aria-label="Previous month">‹</button>
    <h2>{label}</h2>
    <button type="button" onclick={() => step(1)} aria-label="Next month">›</button>
  </div>
  <div class="grid">
    {#each ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as d (d)}<span class="dow">{d}</span>{/each}
    {#each { length: lead } as _, i (i)}<span></span>{/each}
    {#each { length: days } as _, i (i)}
      <button type="button" class:sel={iso(i + 1) === selected} class:has={on(iso(i + 1)).length > 0} onclick={() => (selected = iso(i + 1))}>
        {i + 1}
      </button>
    {/each}
  </div>
  <h3>{selected}</h3>
  <ul>
    {#each on(selected) as e (e.id)}
      <li>
        <b>{e.time || "All day"}</b> {e.title}
        {#if !readonly}<button type="button" onclick={() => del(e.id)} aria-label="Delete {e.title}">Delete</button>{/if}
      </li>
    {:else}
      <li class="none">Nothing planned.</li>
    {/each}
  </ul>
  {#if !readonly}
    <form onsubmit={add}>
      <input type="time" bind:value={time} aria-label="Time" />
      <input bind:value={title} placeholder="New event" maxlength="120" required aria-label="Event" />
      <button type="submit">Add</button>
    </form>
  {/if}
</div>

<style lang="postcss">
  @reference 'src/app.css';
  .cal {
    @apply flex max-w-xl flex-col gap-3;
    .head { @apply flex items-center justify-between; button { @apply min-h-10 min-w-10 rounded-lg border border-border-muted bg-foreground text-xl; } }
    .grid { @apply grid grid-cols-7 gap-1 text-center; .dow { @apply text-xs text-text-muted; } button { @apply min-h-11 rounded-lg border border-border-muted bg-foreground text-sm; &.has { @apply font-bold text-primary underline decoration-secondary decoration-2; } &.sel { @apply border-primary bg-primary-tint; } } }
    ul { @apply flex flex-col gap-1; li { @apply flex items-center gap-2 rounded-lg border border-border-muted bg-foreground px-3 py-2; button { @apply ml-auto text-sm text-danger; } &.none { @apply text-text-muted; } } }
    form { @apply flex gap-2; input:nth-child(2) { @apply flex-1; } button { @apply rounded-lg bg-primary px-4 text-chalk; } }
  }
</style>
