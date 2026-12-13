<script lang="ts">
  import { resolve } from "$app/paths";
  import { useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";
  import Pill from "#lib/ui/Pill.svelte";

  // A student's next few things to hand in
  const inst = useInstitute();
  const todo = useQuery(api.assignments.queries.todo, () => (inst.data ? { instituteId: inst.id } : "skip"));
  const now = Date.now();
  const open = $derived(
    (todo.data ?? []).filter((t) => t.state === "assigned").sort((a, b) => (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity)).slice(0, 5),
  );
</script>

{#if open.length}
  <section class="todo">
    <h2>To do</h2>
    <ul>
      {#each open as t (t._id)}
        <li>
          <a href={resolve("/i/[instituteId]/batches/[batchId]/assignments/[assignmentId]", { instituteId: inst.id, batchId: t.batchId, assignmentId: t._id })}>
            <b>{t.title}</b>
            <small>{t.className}{t.dueAt ? `, due ${dateTime(t.dueAt, inst.data!.timezone)}` : ""}</small>
          </a>
          {#if t.dueAt && t.dueAt < now}<Pill tone="bad">Late</Pill>{/if}
        </li>
      {/each}
    </ul>
    <a href={resolve("/i/[instituteId]/todo", { instituteId: inst.id })}>See all</a>
  </section>
{/if}

<style lang="postcss">
  @reference 'src/app.css';

  section.todo {
    @apply flex flex-col gap-2;
    h2 { @apply font-display text-xl font-semibold; }
    ul { @apply flex flex-col gap-2; }
    li { @apply flex items-center gap-2 rounded-xl border border-border-muted bg-foreground px-4 py-3; a { @apply mr-auto flex flex-col; b { @apply text-primary; } small { @apply text-text-muted; } } }
  }
</style>
