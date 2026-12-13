<script lang="ts">
  type Slide = { title: string; body: string };
  let { content, readonly, onchange }: { content: string; readonly: boolean; onchange: (json: string) => void } = $props();

  const parse = (s: string): Slide[] => {
    try {
      const x = (JSON.parse(s) as { slides?: Slide[] }).slides;
      return x?.length ? x : [{ title: "Title", body: "" }];
    } catch {
      return [{ title: "Title", body: "" }];
    }
  };
  // svelte-ignore state_referenced_locally
  let slides = $state<Slide[]>(parse(content));
  let at = $state(0);
  let present = $state(false);
  const cur = $derived(slides[Math.min(at, slides.length - 1)]);
  const push = () => onchange(JSON.stringify({ slides }));
  const add = () => {
    slides.push({ title: "New slide", body: "" });
    at = slides.length - 1;
    push();
  };
  const del = () => {
    if (slides.length < 2) return;
    slides.splice(at, 1);
    at = Math.max(0, at - 1);
    push();
  };
  const move = (d: number) => {
    const j = at + d;
    if (j < 0 || j >= slides.length) return;
    [slides[at], slides[j]] = [slides[j], slides[at]];
    at = j;
    push();
  };
  const key = (e: KeyboardEvent) => {
    if (!present) return;
    if (e.key === "ArrowRight" || e.key === " ") at = Math.min(slides.length - 1, at + 1);
    else if (e.key === "ArrowLeft") at = Math.max(0, at - 1);
    else if (e.key === "Escape") present = false;
  };
</script>

<svelte:window onkeydown={key} />

<div class="slides" data-designed>
  <aside aria-label="Slides">
    {#each slides as s, i (i)}
      <button type="button" class:on={i === at} onclick={() => (at = i)}><small>{i + 1}</small> {s.title || "Untitled"}</button>
    {/each}
    {#if !readonly}<button type="button" class="add" onclick={add}>+ Slide</button>{/if}
  </aside>
  <div class="main">
    <div class="canvas">
      {#if readonly}
        <h2>{cur.title}</h2>
        <p>{cur.body}</p>
      {:else}
        <input aria-label="Slide title" bind:value={cur.title} oninput={push} maxlength="120" />
        <textarea aria-label="Slide text" bind:value={cur.body} oninput={push} rows="8" maxlength="3000"></textarea>
      {/if}
    </div>
    <p class="tools">
      <button type="button" onclick={() => (present = true)}>Present</button>
      {#if !readonly}
        <button type="button" onclick={() => move(-1)}>Move up</button>
        <button type="button" onclick={() => move(1)}>Move down</button>
        <button type="button" onclick={del} disabled={slides.length < 2}>Delete slide</button>
      {/if}
    </p>
  </div>
</div>

{#if present}
  <div class="show" role="dialog" aria-label="Presentation">
    <h1>{cur.title}</h1>
    <p>{cur.body}</p>
    <footer>
      <button type="button" onclick={() => (at = Math.max(0, at - 1))}>Back</button>
      <span>{at + 1} / {slides.length}</span>
      <button type="button" onclick={() => (at = Math.min(slides.length - 1, at + 1))}>Next</button>
      <button type="button" onclick={() => (present = false)}>Exit</button>
    </footer>
  </div>
{/if}

<style lang="postcss">
  @reference 'src/app.css';

  .slides {
    @apply grid gap-3 md:grid-cols-[14rem_1fr];
    aside { @apply flex gap-1 overflow-x-auto md:flex-col md:overflow-y-auto; button { @apply shrink-0 truncate rounded-lg border border-border-muted bg-foreground px-3 py-2 text-left text-sm; small { @apply mr-1 text-text-muted; } &.on { @apply border-primary bg-primary-tint font-semibold; } &.add { @apply border-dashed text-primary; } } }
    .main { @apply flex flex-col gap-2; }
    .canvas { @apply flex aspect-video min-h-64 flex-col gap-3 rounded-xl border border-border-muted bg-foreground p-6; h2 { @apply text-3xl font-bold; } p { @apply whitespace-pre-wrap text-lg; } input { @apply font-display text-2xl font-bold; } textarea { @apply flex-1 resize-none text-lg; } }
    .tools { @apply flex flex-wrap gap-2; button { @apply rounded-lg border border-border-muted bg-foreground px-3 py-2 text-sm disabled:opacity-40; } }
  }
  .show {
    @apply fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-board p-8 text-center text-chalk;
    h1 { @apply text-5xl font-bold; }
    p { @apply max-w-3xl whitespace-pre-wrap text-2xl; }
    footer { @apply absolute bottom-4 flex items-center gap-3 text-sm; button { @apply rounded-lg border border-chalk-muted/40 px-3 py-2; } }
  }
</style>
