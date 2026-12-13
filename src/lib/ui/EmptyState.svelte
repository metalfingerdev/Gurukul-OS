<script lang="ts">
  import type { Snippet } from "svelte";
  // What to show when a list has nothing yet: say what belongs here and how to add it
  let { title, children }: { title: string; children?: Snippet } = $props();
</script>

<div class="gk-empty">
  <b>{title}</b>
  {#if children}<p>{@render children()}</p>{/if}
</div>

<style lang="postcss">
  @reference 'src/app.css';

  .gk-empty {
    @apply flex flex-col items-center gap-1 rounded-xl border border-dashed border-border-muted p-6 text-center;
    b { @apply font-display text-lg; }
    p { @apply text-text-muted; }
  }
</style>
