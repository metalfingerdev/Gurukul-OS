<script lang="ts">
  import { resolve } from "$app/paths";
  import { useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";
  import Pill from "#lib/ui/Pill.svelte";

  const inst = useInstitute();
  const todo = useQuery(api.assignments.queries.todo, () => (inst.data ? { instituteId: inst.id } : "skip"));
  const now = Date.now();
  const open = $derived((todo.data ?? []).filter((t) => t.state === "assigned").sort((a, b) => (a.dueAt ?? Infinity) - (b.dueAt ?? Infinity)));
  const done = $derived((todo.data ?? []).filter((t) => t.state !== "assigned"));
</script>

<svelte:head><title>To-do | GurukulOS</title></svelte:head>

<section class="todo">
  <h1>To-do</h1>
  {#if todo.isLoading}
    <p class="bone" aria-busy="true">Loading…</p>
  {:else if todo.error}
    <p role="alert">{errorMessage(todo.error)}</p>
  {:else}
    {#snippet row(t: NonNullable<typeof todo.data>[number])}
      <li>
        <a href={resolve("/i/[instituteId]/batches/[batchId]/assignments/[assignmentId]", { instituteId: inst.id, batchId: t.batchId, assignmentId: t._id })}>
          <b>{t.title}</b>
          <small>{t.className}{t.dueAt ? `, due ${dateTime(t.dueAt, inst.data!.timezone)}` : ""}</small>
        </a>
        {#if t.state === "assigned" && t.dueAt && t.dueAt < now}<Pill tone="bad">Late</Pill>
        {:else if t.state === "returned"}<Pill tone="ok">{t.grade !== undefined ? `${t.grade}/${t.points}` : "Returned"}</Pill>
        {:else if t.state === "turned_in"}<Pill>Turned in</Pill>{/if}
      </li>
    {/snippet}
    <h2>To do</h2>
    <ul class="rows">{#each open as t (t._id)}{@render row(t)}{:else}<li class="none">You are all caught up.</li>{/each}</ul>
    {#if done.length}<h2>Done</h2><ul class="rows">{#each done as t (t._id)}{@render row(t)}{/each}</ul>{/if}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';
  section.todo { @apply flex max-w-2xl flex-col gap-3; ul.rows { @apply flex flex-col gap-2; li { @apply flex items-center gap-2 rounded-xl border border-border-muted bg-foreground px-4 py-3; a { @apply mr-auto flex flex-col; b { @apply text-primary; } small { @apply text-text-muted; } } &.none { @apply text-text-muted; } } } }
</style>
