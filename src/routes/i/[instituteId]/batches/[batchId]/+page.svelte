<script lang="ts">
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { dateTime } from "#lib/gurukul/format.js";
  import Pill from "#lib/ui/Pill.svelte";
  import { useInstitute, useLabels } from "#lib/gurukul/institute.svelte.js";
  import BatchAssignments from "#lib/gurukul/batch/BatchAssignments.svelte";
  import BatchGrades from "#lib/gurukul/batch/BatchGrades.svelte";
  import BatchContent from "#lib/gurukul/batch/BatchContent.svelte";
  import BatchFees from "#lib/gurukul/batch/BatchFees.svelte";
  import BatchSchedule from "#lib/gurukul/batch/BatchSchedule.svelte";
  import BatchStaff from "#lib/gurukul/batch/BatchStaff.svelte";
  import BatchStudents from "#lib/gurukul/batch/BatchStudents.svelte";
  import BatchStream from "#lib/gurukul/batch/BatchStream.svelte";
  import Tabs from "#lib/ui/Tabs.svelte";

  const inst = useInstitute();
  const labels = useLabels();
  const client = useConvexClient();
  const batchId = $derived(page.params.batchId as Id<"batches">);
  const batch = useQuery(api.batches.queries.get, () => (inst.data ? { batchId } : "skip"));
  let error = $state("");
  const now = Math.floor(Date.now() / 60000) * 60000;
  const live = useQuery(api.schedule.queries.live, () => (inst.data ? { batchId, now } : "skip"));
  const TABS = ["stream", "classwork", "grades", "people", "schedule", "settings"];
  const first = page.url.searchParams.get("tab") ?? "";
  let tab = $state(TABS.includes(first) ? first : "stream");
  let editing = $state(false);
  let f = $state({ name: "", exam: "", subjects: "", startDate: "", endDate: "", capacity: "" });
  const startEdit = (b: NonNullable<typeof batch.data>) => {
    f = {
      name: b.name,
      exam: b.exam ?? "",
      subjects: b.subjects.join(", "),
      startDate: b.startDate ?? "",
      endDate: b.endDate ?? "",
      capacity: b.capacity ? String(b.capacity) : "",
    };
    editing = true;
  };
  const saveEdit = (e: SubmitEvent) => {
    e.preventDefault();
    return run(async () => {
      await client.mutation(api.batches.mutations.update, {
        batchId,
        name: f.name,
        exam: f.exam || undefined,
        subjects: f.subjects.split(","),
        startDate: f.startDate || undefined,
        endDate: f.endDate || undefined,
        capacity: f.capacity ? Number(f.capacity) : undefined,
      });
      editing = false;
    });
  };

  const run = async (fn: () => Promise<unknown>) => {
    error = "";
    try {
      await fn();
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<svelte:head><title>{batch.data?.name ?? labels.one} | GurukulOS</title></svelte:head>

<section class="batch">
  {#if batch.isLoading}
    <h1 class="bone">Loading batch</h1>
  {:else if batch.error}
    <p role="alert">{errorMessage(batch.error)}</p>
  {:else if batch.data}
    {@const b = batch.data}
    <h1>{b.name}</h1>
    <p class="facts">
      {[b.exam, b.subjects.join(", ")].filter(Boolean).join(": ")}{b.startDate
        ? `. ${b.startDate} to ${b.endDate ?? "no end date"}`
        : ""}
      {#if b.archived}<Pill>Archived, read-only</Pill>{/if}
    </p>
    {#if live.data}
      {@const l = live.data}
      <div class="live">
        <span>
          <b>{l.underway ? "Live now" : "Next class"}: {l.subject}</b>
          <small>{dateTime(l.startsAt, inst.data!.timezone)}, {l.durationMin} min</small>
        </span>
        {#if l.join}
          <a class="join" href={l.join} target="_blank" rel="noopener noreferrer">Join class</a>
        {:else if l.mode === "online"}
          <small>Join opens 10 minutes before</small>
        {/if}
      </div>
    {/if}
    {#if error}<p role="alert">{error}</p>{/if}
    <Tabs
      label="Class sections"
      bind:value={tab}
      tabs={[
        { id: "stream", label: "Stream" },
        { id: "classwork", label: "Classwork" },
        ...(b.canAssist ? [{ id: "grades", label: "Grades" }] : []),
        { id: "people", label: "People" },
        { id: "schedule", label: "Schedule" },
        ...(b.canTeach ? [{ id: "settings", label: "Settings" }] : []),
      ]}
    />

    {#if tab === "stream"}
      <BatchStream batch={b} />
    {:else if tab === "classwork"}
      <BatchAssignments batch={b} />
      {#if b.canAssist}
        <div class="jump">
          <a href={resolve("/i/[instituteId]/batches/[batchId]/inbox", { instituteId: inst.id, batchId })}>
            <b>Doubt inbox</b>
            <span>Questions students asked, grouped</span>
          </a>
          <a href={resolve("/i/[instituteId]/batches/[batchId]/brief", { instituteId: inst.id, batchId })}>
            <b>Next-class brief</b>
            <span>What was covered and who fell behind</span>
          </a>
          <a href={resolve("/i/[instituteId]/homework", { instituteId: inst.id })}>
            <b>Homework</b>
            <span>Set and check homework</span>
          </a>
          <a href={resolve("/i/[instituteId]/tests", { instituteId: inst.id })}>
            <b>Tests</b>
            <span>Build, run and review tests</span>
          </a>
        </div>
      {/if}
      <BatchContent batch={b} />
    {:else if tab === "grades" && b.canAssist}
      <BatchGrades batch={b} />
    {:else if tab === "people"}
      <BatchStaff batch={b} />
      {#if b.canAssist}<BatchStudents batch={b} />{/if}
    {:else if tab === "schedule"}
      <BatchSchedule batch={b} />
    {:else if tab === "settings" && b.canTeach}
      {#if !b.archived}
        {#if editing}
          <form class="edit" onsubmit={saveEdit}>
            <label>Name <input bind:value={f.name} required maxlength="100" /></label>
            <label>Exam or programme (optional) <input bind:value={f.exam} maxlength="50" /></label>
            <label>Subjects (comma separated) <input bind:value={f.subjects} /></label>
            <label>Start date <input type="date" bind:value={f.startDate} /></label>
            <label>End date <input type="date" bind:value={f.endDate} /></label>
            <label>Seats <input type="number" min="1" bind:value={f.capacity} /></label>
            <p>
              <button type="submit">Save</button>
              <button type="button" onclick={() => (editing = false)}>Cancel</button>
            </p>
          </form>
        {:else}
          <p><button onclick={() => startEdit(b)}>Edit details</button></p>
        {/if}
      {/if}
      {#if b.canManage}
        <p>
          <button onclick={() => run(() => client.mutation(api.batches.mutations.rotateCode, { batchId }))}>New join code</button>
          <button onclick={() => run(() => client.mutation(api.batches.mutations.setArchived, { batchId, archived: !b.archived }))}>
            {b.archived ? "Unarchive" : "Archive"}
          </button>
        </p>
        {#if inst.data}<BatchFees batch={b} currency={inst.data.currency} />{/if}
      {/if}
    {/if}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.batch {
    @apply flex flex-col gap-4;

    div.live {
      @apply flex flex-wrap items-center justify-between gap-3 rounded-xl border border-secondary bg-secondary-tint px-4 py-3;

      span {
        @apply flex flex-col;

        small {
          @apply text-text-muted;
        }
      }
      a.join {
        @apply rounded-lg bg-primary px-4 py-2 font-semibold text-chalk;
      }
    }
    form.edit {
      @apply flex max-w-md flex-col gap-2;
    }
    p.facts {
      @apply flex flex-wrap items-center gap-2 text-text-muted;
    }
    /* The two places a teacher goes from a batch before class */
    div.jump {
      @apply grid gap-3 sm:grid-cols-2;

      a {
        @apply flex flex-col gap-0.5 rounded-xl no-underline border border-border-muted bg-foreground px-4 py-3.5 transition-colors hover:border-primary;

        b {
          @apply font-semibold text-primary;
        }
        span {
          @apply text-sm text-text-muted;
        }
      }
    }
  }
</style>
