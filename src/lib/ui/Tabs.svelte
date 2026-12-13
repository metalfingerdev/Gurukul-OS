<script lang="ts">
  // A row of tabs for switching panels on one page. The page owns which panel shows.
  let {
    tabs,
    value = $bindable(),
    label = "Sections",
  }: { tabs: { id: string; label: string }[]; value: string; label?: string } = $props();
</script>

<div class="class-tabs" data-designed role="tablist" aria-label={label}>
  {#each tabs as t (t.id)}
    <button type="button" role="tab" aria-selected={value === t.id} class:on={value === t.id} onclick={() => (value = t.id)}>
      {t.label}
    </button>
  {/each}
</div>

<style lang="postcss">
  @reference 'src/app.css';

  .class-tabs {
    @apply flex gap-1 overflow-x-auto border-b border-border-muted;

    button {
      @apply -mb-px min-h-11 shrink-0 border-b-2 border-transparent px-4 text-[0.9375rem] font-medium text-text-muted transition-colors hover:text-text;

      &.on {
        @apply border-secondary font-semibold text-primary;
      }
    }
  }
</style>
