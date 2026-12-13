<script lang="ts">
  import { useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import type { Batch } from "./types.js";

  let { batch }: { batch: NonNullable<Batch> } = $props();
  // Minute-rounded so the live query isn't re-keyed every render
  const now = Math.floor(Date.now() / 60000) * 60000;
  const book = useQuery(api.grades.queries.forBatch, () => ({ batchId: batch._id, now }));

  const csv = () => {
    const d = book.data;
    if (!d) return;
    const esc = (x: string | number | null) => `"${String(x ?? "").replaceAll('"', '""')}"`;
    const lines = [
      ["Student", ...d.assignments.map((a) => `${a.title} (/${a.points})`), "Assignments %", "Attendance %"].map(esc).join(","),
      ...d.rows.map((r) => [r.name, ...r.cells.map((c) => c.grade), r.percent, r.attendance].map(esc).join(",")),
    ];
    const url = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${batch.name}-grades.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
</script>

<div class="grades">
  {#if book.isLoading}
    <p class="bone" aria-busy="true">Loading…</p>
  {:else if book.error}
    <p role="alert">{errorMessage(book.error)}</p>
  {:else if book.data}
    <p><button type="button" onclick={csv}>Download CSV</button></p>
    <div class="scroll">
      <table>
        <thead>
          <tr>
            <th>Student</th>
            {#each book.data.assignments as a (a._id)}<th>{a.title}<small>/{a.points}</small></th>{/each}
            <th>Assignments</th>
            <th>Attendance</th>
          </tr>
        </thead>
        <tbody>
          {#each book.data.rows as r (r.studentUserId)}
            <tr>
              <td>{r.name}</td>
              {#each r.cells as c (c.assignmentId)}
                <td class:missing={c.state === "missing"}>{c.grade ?? (c.state === "turned_in" ? "Turned in" : c.state === "returned" ? "Returned" : "Missing")}</td>
              {/each}
              <td><b>{r.percent === null ? "-" : `${r.percent}%`}</b></td>
              <td>{r.attendance === null ? "-" : `${r.attendance}%`}</td>
            </tr>
          {:else}
            <tr><td colspan="9">No students yet.</td></tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
</div>

<style lang="postcss">
  @reference 'src/app.css';
  .grades { @apply flex flex-col gap-2; .scroll { @apply overflow-x-auto; } td.missing { @apply text-text-muted; } th small { @apply ml-1 font-normal text-text-muted; } }
</style>
