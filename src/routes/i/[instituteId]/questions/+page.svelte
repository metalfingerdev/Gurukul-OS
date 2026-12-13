<script lang="ts">
  import MathText from "#lib/gurukul/MathText.svelte";
  import { toQuestions } from "#lib/gurukul/questionCsv.js";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { useInstitute } from "#lib/gurukul/institute.svelte.js";

  type QType = "mcq_single" | "mcq_multi" | "integer" | "numeric" | "short_answer";

  const inst = useInstitute();
  const client = useConvexClient();
  let tab = $state<"draft" | "approved">("draft");
  const list = useQuery(api.questions.queries.list, () => (inst.data ? { instituteId: inst.id, status: tab } : "skip"));

  let type = $state<QType>("mcq_single");
  let stemMd = $state("");
  let optionTexts = $state(["", "", "", ""]);
  let right = $state<string[]>([]);
  let value = $state("");
  let tolerance = $state("0");
  let rubric = $state("");
  let solutionMd = $state("");
  let difficulty = $state(3);
  let subject = $state("Physics");
  let topicId = $state<Id<"topics"> | "">("");
  const subjects = useQuery(api.topics.queries.subjects, {});
  const topics = useQuery(api.topics.queries.list, () => (inst.data ? { instituteId: inst.id, exam: "JEE", subject } : "skip"));
  let message = $state("");
  let editingId = $state<Id<"questions"> | null>(null);

  const reset = () => {
    editingId = null;
    stemMd = solutionMd = rubric = value = "";
    tolerance = "0";
    optionTexts = ["", "", "", ""];
    right = [];
  };
  type Row = NonNullable<typeof list.data>[number];
  const edit = (q: Row) => {
    editingId = q._id;
    type = q.type;
    stemMd = q.stemMd;
    solutionMd = q.solutionMd ?? "";
    difficulty = q.difficulty;
    topicId = q.topicId ?? "";
    optionTexts = ids.slice(0, 4).map((id) => q.options?.find((o) => o.id === id)?.text ?? "");
    const a = q.answer;
    right = [...(a.optionIds ?? [])];
    rubric = a.rubric ?? "";
    value = a.value === undefined ? "" : String(a.value);
    tolerance = String(a.tolerance ?? 0);
    message = "";
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  };

  const isMcq = $derived(type === "mcq_single" || type === "mcq_multi");
  const ids = ["a", "b", "c", "d", "e", "f", "g", "h"];

  const save = async (e: SubmitEvent) => {
    e.preventDefault();
    message = "";
    const options = isMcq ? optionTexts.map((t, i) => ({ id: ids[i], text: t })).filter((o) => o.text.trim()) : undefined;
    try {
      const body = {
        type,
        stemMd,
        options,
        answer: isMcq
          ? { optionIds: right }
          : type === "short_answer"
            ? { rubric }
            : { value: Number(value), tolerance: type === "numeric" ? Number(tolerance) : undefined },
        solutionMd,
        difficulty,
        topicId: topicId || undefined,
      };
      if (editingId) {
        await client.mutation(api.questions.mutations.update, { instituteId: inst.id, questionId: editingId, ...body });
        message = "Changes saved";
      } else {
        const res = await client.mutation(api.questions.mutations.create, { instituteId: inst.id, ...body });
        message = res.duplicateOf ? "Saved. Another question has the same wording." : "Saved as a draft";
      }
      reset();
    } catch (err) {
      message = errorMessage(err);
    }
  };
  let csv = $state("");
  let imported = $state("");
  const importCsv = async (e: SubmitEvent) => {
    e.preventDefault();
    imported = "";
    try {
      const res = await client.mutation(api.questions.mutations.importMany, { instituteId: inst.id, rows: toQuestions(csv) });
      imported = [`${res.added} saved as drafts.`, ...res.errors.map((x) => `Row ${x.row}: ${x.message}`)].join("\n");
      if (!res.errors.length) csv = "";
    } catch (err) {
      imported = errorMessage(err);
    }
  };
  const run = async (fn: () => Promise<unknown>) => {
    message = "";
    try {
      await fn();
    } catch (err) {
      message = errorMessage(err);
    }
  };
</script>

<svelte:head><title>Question bank | GurukulOS</title></svelte:head>

<section class="questions">
  <h1>Question bank</h1>
  <p>
    <button onclick={() => (tab = "draft")}>Drafts</button>
    <button onclick={() => (tab = "approved")}>Approved</button>
  </p>
  {#if message}<p role="status">{message}</p>{/if}

  <ul>
    {#each list.data ?? [] as q (q._id)}
      <li>
        [{q.type}] <MathText text={q.stemMd} />
        {#if q.status === "draft"}
          <button onclick={() => edit(q)}>Edit</button>
          <button onclick={() => run(() => client.mutation(api.questions.mutations.approve, { instituteId: inst.id, questionId: q._id as Id<"questions"> }))}>Approve</button>
        {/if}
        <button onclick={() => run(() => client.mutation(api.questions.mutations.remove, { instituteId: inst.id, questionId: q._id as Id<"questions"> }))}>Delete</button>
      </li>
    {:else}
      <li>None.</li>
    {/each}
  </ul>

  <h2>{editingId ? "Edit draft" : "New question"}</h2>
  <p><small>Maths: write LaTeX between dollar signs, like $x^2$.</small></p>
  <form onsubmit={save}>
    <label>
      Type
      <select bind:value={type}>
        <option value="mcq_single">One right option</option>
        <option value="mcq_multi">One or more right options</option>
        <option value="integer">Whole number</option>
        <option value="numeric">Decimal with tolerance</option>
        <option value="short_answer">Short answer (marked by a teacher)</option>
      </select>
    </label>
    <label>Question <textarea bind:value={stemMd} required maxlength="10000"></textarea></label>
    {#if stemMd.includes("$")}<p>Preview: <MathText text={stemMd} /></p>{/if}
    {#if isMcq}
      {#each optionTexts as _, i (i)}
        <label>
          <input
            type={type === "mcq_single" ? "radio" : "checkbox"}
            name="right"
            checked={right.includes(ids[i])}
            onchange={() => (right = type === "mcq_single" ? [ids[i]] : right.includes(ids[i]) ? right.filter((x) => x !== ids[i]) : [...right, ids[i]])}
          />
          Option {ids[i].toUpperCase()} <input bind:value={optionTexts[i]} />
        </label>
      {/each}
    {:else if type === "short_answer"}
      <label>What a correct answer says <textarea bind:value={rubric} required></textarea></label>
    {:else}
      <label>Answer <input type="number" step="any" bind:value={value} required /></label>
      {#if type === "numeric"}<label>Tolerance (±) <input type="number" step="any" min="0" bind:value={tolerance} /></label>{/if}
    {/if}
    <label>Solution (shown after the test) <textarea bind:value={solutionMd}></textarea></label>
    <label>Difficulty (1 to 5) <input type="number" min="1" max="5" bind:value={difficulty} /></label>
    <label>
      Subject
      <select bind:value={subject} onchange={() => (topicId = "")}>
        {#each subjects.data ?? [] as s (s)}<option value={s}>{s}</option>{/each}
      </select>
    </label>
    <label>
      Topic (for topic mastery and the brief)
      <select bind:value={topicId}>
        <option value="">None</option>
        {#each topics.data ?? [] as t (t._id)}<option value={t._id}>{t.parentId ? "— " : ""}{t.name}</option>{/each}
      </select>
    </label>
    <button type="submit">{editingId ? "Save changes" : "Save draft"}</button>
    {#if editingId}<button type="button" onclick={reset}>Cancel</button>{/if}
  </form>

  <h2>Import from CSV</h2>
  <p><small>Columns: type, question, a, b, c, d, answer, solution, difficulty. Up to 100 rows.</small></p>
  <form onsubmit={importCsv}>
    <label>
      Paste rows
      <textarea bind:value={csv} required rows="5" placeholder={'mcq_single,"What is $2+2$?",3,4,5,6,b,,1'}></textarea>
    </label>
    <button type="submit">Import</button>
  </form>
  {#if imported}<p role="status" class="report">{imported}</p>{/if}
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.questions {
    @apply flex flex-col gap-3;

    form {
      @apply flex max-w-xl flex-col gap-2;
    }
    p.report {
      @apply whitespace-pre-wrap;
    }
  }
</style>
