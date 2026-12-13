<script lang="ts">
  import { page } from "$app/state";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import Pill from "#lib/ui/Pill.svelte";
  import { dateTime } from "#lib/gurukul/format.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  type Status = "present" | "absent" | "late" | "excused";

  const inst = useInstitute();
  const client = useConvexClient();
  const sessionId = $derived(page.params.sessionId as Id<"sessions">);
  const session = useQuery(api.schedule.queries.session, () => (inst.data ? { instituteId: inst.id, sessionId } : "skip"));
  const roster = useQuery(api.attendance.queries.roster, () =>
    session.data?.canAssist ? { instituteId: inst.id, sessionId } : "skip",
  );

  // Everyone starts as present; tap to change (F-09)
  let changes = $state<Record<string, Status>>({});
  const statusOf = (s: { studentUserId: string; status: Status | null }) => changes[s.studentUserId] ?? s.status ?? "present";
  let message = $state("");
  let saving = $state(false);

  const save = async () => {
    message = "";
    saving = true;
    try {
      await client.mutation(api.attendance.mutations.mark, {
        instituteId: inst.id,
        sessionId,
        marks: (roster.data ?? []).map((s) => ({ studentUserId: s.studentUserId, status: statusOf(s) })),
      });
      changes = {};
      message = "Saved";
    } catch (err) {
      message = errorMessage(err);
    } finally {
      saving = false;
    }
  };
  const setCancelled = async (cancelled: boolean) => {
    message = "";
    try {
      await client.mutation(api.schedule.mutations.setCancelled, { instituteId: inst.id, sessionId, cancelled });
    } catch (err) {
      message = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Class | GurukulOS</title></svelte:head>

<section class="session">
  {#if session.error}
    <p role="alert">{errorMessage(session.error)}</p>
  {:else if session.data}
    {@const s = session.data}
    <h1>{s.subject}: {s.batchName}</h1>
    <p class="when">
      {dateTime(s.startsAt, inst.data!.timezone)}, {s.durationMin} min.
      {#if s.mode === "online" && s.location.startsWith("https://")}<a href={s.location} target="_blank" rel="noopener noreferrer">Join online</a>{:else if s.mode !== "online"}{s.location}{/if}
      {#if s.cancelled}<Pill tone="bad">Cancelled</Pill>{/if}
    </p>
    {#if s.canTeach}
      <button onclick={() => setCancelled(!s.cancelled)}>{s.cancelled ? "Restore class" : "Cancel class"}</button>
    {/if}

    {#if s.canAssist && !s.cancelled}
      <h2>Attendance</h2>
      {#if roster.isLoading}
        <p class="bone" aria-busy="true">Loading…</p>
      {:else}
        <table>
          <thead><tr><th>Student</th><th>Status</th></tr></thead>
          <tbody>
            {#each roster.data ?? [] as st (st.studentUserId)}
              <tr>
                <td>{st.name}</td>
                <td>
                  {#each ["present", "late", "absent", "excused"] as const as option (option)}
                    <label>
                      <input
                        type="radio"
                        name={st.studentUserId}
                        checked={statusOf(st) === option}
                        onchange={() => (changes[st.studentUserId] = option)}
                      />
                      {option}
                    </label>
                  {/each}
                  {#if !st.status}<small>Not saved yet</small>{/if}
                </td>
              </tr>
            {:else}
              <tr><td colspan="2">No active students in this batch.</td></tr>
            {/each}
          </tbody>
        </table>
        <button class="save" onclick={save} disabled={saving || !roster.data?.length}>
          {saving ? "Saving…" : "Save attendance"}
        </button>
      {/if}
    {/if}
    {#if message}<p role="status">{message}</p>{/if}
  {/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.session {
    @apply flex flex-col gap-3;

    p.when {
      @apply flex flex-wrap items-center gap-x-2 gap-y-1 text-text-muted;
    }
    /* The one action on this page; it stays reachable at the bottom of a long roster */
    button.save {
      @apply sticky bottom-3 inline-flex min-h-12 items-center justify-center self-stretch rounded-lg bg-primary px-6 font-semibold text-foreground shadow-float disabled:opacity-60 sm:self-start;
    }
  }
</style>
