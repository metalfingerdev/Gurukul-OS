<script lang="ts">
  // A grey block that stands in for content while it loads
  let { lines = 3 }: { lines?: number } = $props();
</script>

<div class="gk-skeleton" aria-busy="true" aria-label="Loading">
  {#each { length: lines } as _, i (i)}<span class="bone" style:width="{90 - i * 15}%"></span>{/each}
</div>

<style lang="postcss">
  @reference 'src/app.css';
  .gk-skeleton { @apply flex flex-col gap-2; span { @apply block h-4 rounded; } }
</style>
