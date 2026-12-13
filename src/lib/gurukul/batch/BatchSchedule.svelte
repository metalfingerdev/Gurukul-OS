<script lang="ts">
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { WEEKDAYS } from "#lib/gurukul/format.js";
  import type { Batch } from "./types.js";

  let { batch }: { batch: Batch } = $props();
  const client = useConvexClient();
  const weekly = useQuery(api.schedule.queries.weekly, () => ({ batchId: batch._id }));

  let oneOff = $state(false);
  let form = $state({
    weekday: 1,
    date: "",
    startTime: "07:00",
    durationMin: 90,
    subject: "",
    mode: "offline" as "offline" | "online",
    location: "",
  });
  let error = $state("");

  const add = async (e: SubmitEvent) => {
    e.preventDefault();
    error = "";
    const slot = {
      batchId: batch._id,
      startTime: form.startTime,
      durationMin: Number(form.durationMin),
      subject: form.subject,
      mode: form.mode,
      location: form.location,
    };
    try {
      if (oneOff) await client.mutation(api.schedule.mutations.addSession, { ...slot, date: form.date });
      else await client.mutation(api.schedule.mutations.addWeekly, { ...slot, weekday: Number(form.weekday) });
    } catch (err) {
      error = errorMessage(err);
    }
  };
  const remove = async (scheduleId: Id<"schedules">) => {
    error = "";
    try {
      await client.mutation(api.schedule.mutations.removeWeekly, { instituteId: batch.instituteId, scheduleId });
    } catch (err) {
      error = errorMessage(err);
    }
  };
</script>

<section class="batch-schedule">
  <h2>Weekly timetable</h2>
  <ul>
    {#each weekly.data ?? [] as w (w._id)}
      <li>
        <b>{WEEKDAYS[w.weekday]} {w.startTime}</b>
        <small>{w.subject}, {w.durationMin} min, {w.mode === "online" ? "online" : w.location}</small>
        {#if batch.canTeach}<button onclick={() => remove(w._id)}>Remove (future classes)</button>{/if}
      </li>
    {:else}
      <li>No weekly classes yet.</li>
    {/each}
  </ul>

  {#if batch.canTeach}
    <form onsubmit={add}>
      <label><input type="checkbox" bind:checked={oneOff} /> One-off class</label>
      {#if oneOff}
        <label>Date <input type="date" bind:value={form.date} required /></label>
      {:else}
        <label>
          Day
          <select bind:value={form.weekday}>
            {#each WEEKDAYS as d, i (d)}<option value={i}>{d}</option>{/each}
          </select>
        </label>
      {/if}
      <label>Start <input type="time" bind:value={form.startTime} required /></label>
      <label>Minutes <input type="number" min="10" max="600" bind:value={form.durationMin} required /></label>
      <label>
        Subject
        <select bind:value={form.subject} required>
          <option value="" disabled>Choose</option>
          {#each batch.subjects as s (s)}<option value={s}>{s}</option>{/each}
        </select>
      </label>
      <label>
        Mode
        <select bind:value={form.mode}>
          <option value="offline">In person</option>
          <option value="online">Online</option>
        </select>
      </label>
      <label>{form.mode === "online" ? "Meeting link (https://…)" : "Room"} <input bind:value={form.location} /></label>
      <button type="submit">Add</button>
    </form>
  {/if}
  {#if error}<p role="alert">{error}</p>{/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.batch-schedule {
    @apply flex flex-col gap-2;

    form {
      @apply flex flex-wrap items-end gap-2;
    }
  }
</style>
