<script lang="ts">
  let { content, readonly, onchange }: { content: string; readonly: boolean; onchange: (text: string) => void } = $props();
  // svelte-ignore state_referenced_locally
  let text = $state(content);
</script>

<textarea
  data-designed
  class="note"
  aria-label="Note"
  {readonly}
  bind:value={text}
  oninput={() => onchange(text)}
  placeholder="Start writing"
></textarea>

<style lang="postcss">
  @reference 'src/app.css';
  .note { @apply min-h-[60dvh] w-full rounded-xl border border-border-muted bg-secondary-tint p-5 text-lg leading-relaxed; }
</style>
