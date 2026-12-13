<script lang="ts">
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import MathText from "#lib/gurukul/MathText.svelte";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";
  import Pill from "#lib/ui/Pill.svelte";

  const inst = useInstitute();
  const client = useConvexClient();
  const assignmentId = $derived(page.params.assignmentId as Id<"assignments">);
  const a = useQuery(api.assignments.queries.get, () => ({ assignmentId }));

  let answer = $state("");
  let link = $state("");
  let error = $state("");
  let grades = $state<Record<string, { grade: string; feedback: string }>>({});
  let filled = false;
  $effect(() => {
    const m = a.data?.mine;
    if (m && !filled) {
      answer = m.answerMd;
      link = m.link ?? "";
      filled = true;
    }
  });

  const run = async (fn: () => Promise<unknown>) => {
    error = "";
    try {
      await fn();
    } catch (err) {
      error = errorMessage(err);
    }
  };
  const submit = (e: SubmitEvent) => {
    e.preventDefault();
    return run(() => client.mutation(api.assignments.mutations.submit, { assignmentId, answerMd: answer, link: link || undefined }));
  };
  const give = (submissionId: Id<"assignmentSubmissions">, points: number) => {
    const g = grades[submissionId];
    return run(() =>
      client.mutation(api.assignments.mutations.grade, {
        submissionId,
        grade: points && g?.grade !== "" && g?.grade !== undefined ? Number(g.grade) : undefined,
        feedbackMd: g?.feedback,
      }),
    );
  };
  const back = $derived(resolve("/i/[instituteId]/batches/[batchId]", { instituteId: inst.id, batchId: page.params.batchId as Id<"batches"> }));
</script>

<svelte:head><title>{a.data?.title ?? "Assignment"} | GurukulOS</title></svelte:head>

<section class="assignment">
  <p><a href="{back}?tab=classwork">← Classwork</a></p>
  {#if a.isLoading}
    <h1 class="bone">Loading</h1>
  {:else if a.error}
    <p role="alert">{errorMessage(a.error)}</p>
  {:else if a.data}
    {@const d = a.data}
    <h1>{d.title} {#if d.status === "draft"}<Pill tone="warn">Draft</Pill>{/if}</h1>
    <p class="facts">
      {d.points ? `${d.points} points` : "No grade"}{d.dueAt ? `, due ${dateTime(d.dueAt, inst.data!.timezone)}` : ""}{d.allowLate ? "" : ". No late work"}
    </p>
    {#if d.instructionsMd}<p><MathText text={d.instructionsMd} /></p>{/if}
    {#if error}<p role="alert">{error}</p>{/if}

    {#if d.teacher}
      <p>
        {#if d.status === "draft"}<button type="button" onclick={() => run(() => client.mutation(api.assignments.mutations.publish, { assignmentId }))}>Assign to class</button>{/if}
        <button type="button" onclick={() => run(() => client.mutation(api.assignments.mutations.remove, { assignmentId }))}>Delete</button>
      </p>
      <h2>Students</h2>
      <ul class="subs">
        {#each d.students as s (s.studentUserId)}
          {@const sub = s.submission}
          <li>
            <header>
              <b>{s.name}</b>
              {#if !sub}<Pill tone="warn">Not turned in</Pill>
              {:else}<Pill tone={sub.status === "returned" ? "ok" : "plain"}>{sub.status === "returned" ? "Returned" : "Turned in"}</Pill>{#if sub.isLate}<Pill tone="bad">Late</Pill>{/if}{/if}
            </header>
            {#if sub}
              {#if sub.answerMd}<p><MathText text={sub.answerMd} /></p>{/if}
              {#if sub.link}<p><a href={sub.link} target="_blank" rel="noopener noreferrer">{sub.link}</a></p>{/if}
              <form class="grade" onsubmit={(e) => { e.preventDefault(); void give(sub._id, d.points); }}>
                {#if d.points}
                  <input type="number" min="0" max={d.points} step="any" aria-label="Grade for {s.name}" placeholder="/{d.points}" value={grades[sub._id]?.grade ?? sub.grade ?? ""}
                    oninput={(e) => (grades[sub._id] = { feedback: grades[sub._id]?.feedback ?? sub.feedbackMd ?? "", grade: e.currentTarget.value })} />
                {/if}
                <input aria-label="Feedback for {s.name}" placeholder="Feedback" value={grades[sub._id]?.feedback ?? sub.feedbackMd ?? ""}
                  oninput={(e) => (grades[sub._id] = { grade: grades[sub._id]?.grade ?? String(sub.grade ?? ""), feedback: e.currentTarget.value })} />
                <button type="submit">{sub.status === "returned" ? "Update" : "Return"}</button>
                {#if sub.status === "returned"}<button type="button" onclick={() => run(() => client.mutation(api.assignments.mutations.reopen, { submissionId: sub._id }))}>Ask to redo</button>{/if}
              </form>
            {/if}
          </li>
        {:else}
          <li>No students enrolled yet.</li>
        {/each}
      </ul>
    {:else}
      {@const m = d.mine}
      {#if m?.status === "returned"}
        <div class="result">
          <b>{m.grade !== undefined ? `${m.grade} / ${d.points}` : "Returned"}</b>
          {#if m.feedbackMd}<p><MathText text={m.feedbackMd} /></p>{/if}
        </div>
      {/if}
      {#if inst.data?.myRoles.includes("student")}
        <form class="turnin" onsubmit={submit}>
          <h2>Your work</h2>
          <textarea bind:value={answer} rows="6" maxlength="10000" placeholder="Type your answer" aria-label="Answer" disabled={m?.status === "returned"}></textarea>
          <input type="url" bind:value={link} placeholder="Link to your work (optional)" aria-label="Link" disabled={m?.status === "returned"} />
          {#if m?.status !== "returned"}<button type="submit">{m ? "Update" : "Turn in"}</button>{/if}
          {#if m?.isLate}<small>Turned in late</small>{/if}
        </form>
      {/if}
    {/if}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';
  section.assignment {
    @apply flex max-w-2xl flex-col gap-3;
    p.facts { @apply text-text-muted; }
    ul.subs { @apply flex flex-col gap-2; li { @apply flex flex-col gap-2 rounded-xl border border-border-muted bg-foreground p-3; header { @apply flex flex-wrap items-center gap-2; } form.grade { @apply flex flex-wrap gap-2; input:first-child { @apply w-24; } } } }
    form.turnin { @apply flex flex-col gap-2 rounded-xl border border-border-muted bg-foreground p-4; }
    .result { @apply rounded-xl border border-secondary bg-secondary-tint p-4; b { @apply text-xl; } }
  }
</style>
