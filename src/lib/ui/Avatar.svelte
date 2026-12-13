<script lang="ts">
  // A round initial for a person or a class. Colour comes from the name so it stays the same.
  let { name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" } = $props();
  const hue = $derived([...name].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 360, 7));
</script>

<span class="gk-avatar {size}" style:--h={hue} aria-hidden="true">{(name.trim()[0] ?? "?").toUpperCase()}</span>

<style lang="postcss">
  @reference 'src/app.css';

  .gk-avatar {
    @apply inline-flex shrink-0 items-center justify-center rounded-full font-display font-bold;
    background: oklch(0.88 0.06 var(--h));
    color: oklch(0.3 0.08 var(--h));

    &.sm { @apply size-7 text-sm; }
    &.md { @apply size-10 text-lg; }
    &.lg { @apply size-14 text-2xl; }
  }
</style>
