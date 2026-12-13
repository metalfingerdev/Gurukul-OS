<script lang="ts">
  import { resolve } from "$app/paths";
  import { useConvexClient, useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { clock, day } from "#lib/gurukul/format.js";
  import { hasRole, useInstitute } from "#lib/gurukul/institute.svelte.js";
  import ClassCards from "#lib/gurukul/ClassCards.svelte";
  import TodoPanel from "#lib/gurukul/TodoPanel.svelte";
  import Notice from "#lib/ui/Notice.svelte";
  import Pill from "#lib/ui/Pill.svelte";

  const inst = useInstitute();
  const client = useConvexClient();
  const isStudent = $derived(hasRole(inst.data, "student"));

  const from = Date.now() - 60 * 60 * 1000;
  const today = useQuery(api.schedule.queries.sessions, () =>
    inst.data ? { instituteId: inst.id, from, to: from + 2 * 24 * 60 * 60 * 1000 } : "skip",
  );
  const batches = useQuery(api.batches.queries.list, () => (inst.data ? { instituteId: inst.id } : "skip"));
  const attendance = useQuery(api.attendance.queries.summary, () =>
    inst.data && isStudent ? { instituteId: inst.id } : "skip",
  );

  const waiting = $derived((batches.data ?? []).filter((b) => b.waitingForConsent));
  let parentLink = $state("");
  let error = $state("");

  const askParent = async () => {
    error = "";
    try {
      const token = await client.mutation(api.guardians.mutations.createRequest, { instituteId: inst.id });
      parentLink = `${location.origin}${resolve("/guardian/[token]", { token })}`;
    } catch (err) {
      error = errorMessage(err);
    }
  };

  const tz = $derived(inst.data?.timezone ?? "Asia/Kolkata");
</script>

<svelte:head><title>{inst.data?.name ?? "Institute"} | GurukulOS</title></svelte:head>

<section class="overview" data-designed>
  <header class="intro">
    <h1>{day(Date.now(), tz)}</h1>
    <p>Your next two days at {inst.data?.name}.</p>
  </header>

  {#if isStudent}<TodoPanel />{/if}
  <ClassCards />

  {#if waiting.length}
    <Notice tone="warn" role="alert">
      <strong>Waiting for your parent's consent</strong>
      <span>
        You joined {waiting.map((b) => b.name).join(", ")}. A parent or guardian has to agree before you can see
        classes, notes and tests.
      </span>
      {#if parentLink}
        <span>Send this link to your parent. It works for 7 days.</span>
        <input class="link" readonly value={parentLink} onfocus={(e) => e.currentTarget.select()} />
        <a class="share" href={`https://wa.me/?text=${encodeURIComponent(parentLink)}`} target="_blank" rel="noopener">
          Share on WhatsApp
        </a>
      {:else}
        <button type="button" class="ask" onclick={askParent}>Make a link for my parent</button>
      {/if}
      {#if error}<span class="problem">{error}</span>{/if}
    </Notice>
  {/if}

  {#if isStudent && attendance.data}
    {@const a = attendance.data}
    <div class="attendance">
      <span class="figure">{a.percent === null ? "No sessions yet" : `${a.percent}%`}</span>
      <span class="label">Your attendance</span>
      <span class="split">{a.present} present, {a.late} late, {a.absent} absent</span>
    </div>
  {/if}

  <div class="part">
    <h2>Next classes</h2>
    {#if today.isLoading}
      <div class="bone placeholder">Loading classes</div>
    {:else if today.error}
      <p class="problem-box" role="alert">{errorMessage(today.error)}</p>
    {:else if !today.data?.length}
      <p class="empty">No sessions in the next two days.</p>
    {:else}
      <ol class="classes">
        {#each today.data as s (s._id)}
          <li class:cancelled={s.cancelled}>
            <a href={resolve("/i/[instituteId]/sessions/[sessionId]", { instituteId: inst.id, sessionId: s._id })}>
              <span class="time">
                <b>{clock(s.startsAt, tz)}</b>
                <span>{day(s.startsAt, tz)}</span>
              </span>
              <span class="what">
                <b>{s.batchName}</b>
                <span>{s.subject}</span>
              </span>
              {#if s.cancelled}<Pill tone="bad">Cancelled</Pill>{/if}
            </a>
          </li>
        {/each}
      </ol>
    {/if}
  </div>
</section>

<style lang="postcss">
  @reference 'src/app.css';

  section.overview {
    @apply flex flex-col gap-6;

    header.intro {
      @apply flex flex-col gap-1;

      h1 {
        @apply text-[2rem] leading-tight font-semibold tracking-[-0.02em] sm:text-[2.5rem];
      }
      p {
        @apply text-text-muted;
      }
    }

    input.link {
      @apply min-h-11 w-full rounded-lg border border-border bg-foreground px-3 text-sm;
    }
    a.share,
    button.ask {
      @apply inline-flex min-h-11 items-center rounded-lg bg-primary px-4 font-semibold text-foreground;
    }
    span.problem {
      @apply font-semibold text-danger;
    }

    /* The one number a student checks every day */
    div.attendance {
      @apply grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-0.5 rounded-xl border border-border-muted bg-foreground p-4 sm:p-5;

      span.figure {
        @apply row-span-2 text-5xl leading-none font-semibold tracking-tight text-primary;
        font-family: var(--font-display);
      }
      span.label {
        @apply font-semibold;
      }
      span.split {
        @apply text-sm text-text-muted;
      }
    }

    div.part {
      @apply flex flex-col gap-3;

      h2 {
        @apply text-xl font-semibold;
      }
    }
    div.placeholder {
      @apply h-48 rounded-xl;
    }
    p.empty {
      @apply rounded-xl border border-dashed border-border px-4 py-8 text-center text-text-muted;
    }
    p.problem-box {
      @apply rounded-lg border border-danger/40 bg-danger-tint px-3.5 py-2.5;
    }

    /* Each class reads like a line on the timetable: the time large, then batch and subject */
    ol.classes {
      @apply flex flex-col overflow-hidden rounded-xl border border-border-muted bg-foreground;

      li + li {
        @apply border-t border-border-muted;
      }
      a {
        @apply grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3.5 transition-colors hover:bg-midground;
      }
      span.time {
        @apply flex flex-col;

        b {
          @apply text-xl leading-tight font-semibold tabular-nums;
          font-family: var(--font-display);
        }
        span {
          @apply text-xs text-text-muted;
        }
      }
      span.what {
        @apply flex min-w-0 flex-col;

        b {
          @apply truncate font-semibold;
        }
        span {
          @apply truncate text-sm text-text-muted;
        }
      }
      li.cancelled span.what b,
      li.cancelled span.time b {
        @apply text-text-muted line-through;
      }
    }
  }
</style>
