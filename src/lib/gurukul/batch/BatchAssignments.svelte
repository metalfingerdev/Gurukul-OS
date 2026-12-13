<script lang="ts">
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";
  import Pill from "#lib/ui/Pill.svelte";
  import type { Batch } from "./types.js";

  let { batch }: { batch: NonNullable<Batch> } = $props();
  const inst = useInstitute();
  const client = useConvexClient();
  const list = useQuery(api.assignments.queries.list, () => ({ batchId: batch._id }));

  let adding = $state(false);
  let f = $state({ title: "", instructionsMd: "", points: "10", due: "", allowLate: true });
  let error = $state("");

  const create = async (publish: boolean) => {
    error = "";
    try {
      await client.mutation(api.assignments.mutations.create, {
        batchId: batch._id,
        publish,
        title: f.title,
        instructionsMd: f.instructionsMd,
        points: Number(f.points || 0),
        dueAt: f.due ? new Date(f.due).getTime() : undefined,
        allowLate: f.allowLate,
      });
      f = { title: "", instructionsMd: "", points: "10", due: "", allowLate: true };
      adding = false;
    } catch (err) {
      error = errorMessage(err);
    }
  };
  const stateLabel = (m: { status: string; grade?: number } | null | undefined, points: number) =>
    m === undefined ? "" : m === null ? "Assigned" : m.status === "returned" ? (m.grade !== undefined ? `${m.grade}/${points}` : "Returned") : "Turned in";
</script>

<div class="work">
  {#if list.data?.teacher && !batch.archived}
    {#if adding}
      <form class="new" onsubmit={(e) => { e.preventDefault(); void create(true); }}>
        <label>Title <input bind:value={f.title} required maxlength="200" /></label>
        <label>Instructions <textarea bind:value={f.instructionsMd} rows="4" maxlength="10000"></textarea></label>
        <label>Points (0 for no grade) <input type="number" min="0" max="1000" bind:value={f.points} /></label>
        <label>Due <input type="datetime-local" bind:value={f.due} /></label>
        <label class="inline"><input type="checkbox" bind:checked={f.allowLate} /> Accept late work</label>
        <p>
          <button type="submit">Assign</button>
          <button type="button" onclick={() => create(false)} disabled={!f.title}>Save draft</button>
          <button type="button" onclick={() => (adding = false)}>Cancel</button>
        </p>
      </form>
    {:else}
      <p><button type="button" onclick={() => (adding = true)}>+ New assignment</button></p>
    {/if}
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}

  {#if list.isLoading}
    <p class="bone" aria-busy="true">Loading…</p>
  {:else if list.error}
    <p role="alert">{errorMessage(list.error)}</p>
  {:else}
    <ul class="rows">
      {#each list.data?.items ?? [] as a (a._id)}
        <li>
          <a href={resolve("/i/[instituteId]/batches/[batchId]/assignments/[assignmentId]", { instituteId: inst.id, batchId: batch._id, assignmentId: a._id })}>
            <b>{a.title}</b>
            <small>
              {a.points ? `${a.points} points` : "No grade"}{a.dueAt ? `, due ${dateTime(a.dueAt, inst.data!.timezone)}` : ""}
            </small>
          </a>
          {#if a.status === "draft"}<Pill tone="warn">Draft</Pill>{/if}
          {#if a.turnedIn !== undefined}
            <Pill>{a.turnedIn}/{a.roster} turned in</Pill>
          {:else}
            <Pill tone={a.mine?.status === "returned" ? "ok" : a.mine ? "plain" : "warn"}>{stateLabel(a.mine, a.points)}</Pill>
          {/if}
        </li>
      {:else}
        <li class="none">No assignments yet.</li>
      {/each}
    </ul>
  {/if}
</div>

<style lang="postcss">
  @reference 'src/app.css';

  .work {
    @apply flex max-w-2xl flex-col gap-3;
    form.new { @apply flex flex-col gap-2 rounded-xl border border-border-muted bg-foreground p-4; label.inline { @apply flex items-center gap-2; } }
    ul.rows { @apply flex flex-col gap-2; li { @apply flex flex-wrap items-center gap-2 rounded-xl border border-border-muted bg-foreground px-4 py-3; a { @apply mr-auto flex flex-col no-underline; b { @apply text-primary; } small { @apply text-text-muted; } } &.none { @apply text-text-muted; } } }
  }
</style>
