<script lang="ts">
  import { page } from "$app/state";
  import { resolve } from "$app/paths";
  import { useQuery } from "convex-svelte";
  import { api } from "#convex/_generated/api.js";
  import type { Id } from "#convex/_generated/dataModel.js";
  import { useRequireSignIn } from "#lib/auth/requireSignIn.svelte.js";
  import { errorMessage } from "#lib/gurukul/errors.js";
  import { hasRole, setInstitute } from "#lib/gurukul/institute.svelte.js";

  let { children } = $props();

  const auth = useRequireSignIn();
  const instituteId = $derived(page.params.instituteId as Id<"institutes">);
  const institute = useQuery(api.institutes.queries.get, () =>
    auth.isAuthenticated ? { instituteId } : "skip",
  );
  const notes = useQuery(api.notifications.queries.list, () =>
    institute.data ? { instituteId } : "skip",
  );
  setInstitute({
    get id() {
      return instituteId;
    },
    get data() {
      return institute.data;
    },
  });

  const i = $derived(institute.data);

  type Link = { label: string; href: string };
  type Group = { label: string; links: Link[] };

  // Grouped by the job a person is doing; each person only sees the links their roles can open
  const groups = $derived.by((): Group[] => {
    if (!i) return [];
    const p = { instituteId };
    const staff = hasRole(i, "owner", "admin", "educator");
    const learner = hasRole(i, "student", "parent");
    const manager = hasRole(i, "owner", "admin");
    const owner = hasRole(i, "owner");
    const list: Group[] = [
      {
        label: "Classes",
        links: [
          { label: "Overview", href: resolve("/i/[instituteId]", p) },
          { label: "Timetable", href: resolve("/i/[instituteId]/sessions", p) },
          { label: i.labels.many, href: resolve("/i/[instituteId]/batches", p) },
          { label: "Announcements", href: resolve("/i/[instituteId]/announcements", p) },
          { label: "Messages", href: resolve("/i/[instituteId]/messages", p) },
          { label: notes.data?.unread ? `Notifications (${notes.data.unread})` : "Notifications", href: resolve("/i/[instituteId]/notifications", p) },
        ],
      },
      {
        label: staff ? "Teaching" : "Learning",
        links: [
          { label: "Tests", href: resolve("/i/[instituteId]/tests", p) },
          { label: "Homework", href: resolve("/i/[instituteId]/homework", p) },
          ...(hasRole(i, "student") ? [{ label: "To-do", href: resolve("/i/[instituteId]/todo", p) }] : []),
          ...(hasRole(i, "student") ? [{ label: "My doubts", href: resolve("/i/[instituteId]/doubts", p) }] : []),
          ...(learner ? [{ label: "Progress", href: resolve("/i/[instituteId]/progress", p) }] : []),
          ...(staff && i.kind === "coaching" ? [{ label: "Syllabus", href: resolve("/i/[instituteId]/topics", p) }] : []),
          ...(staff
            ? [
                { label: "Question bank", href: resolve("/i/[instituteId]/questions", p) },
              ]
            : []),
        ],
      },
      ...(hasRole(i, "owner", "admin", "educator", "assistant", "student")
        ? [{ label: "Office", links: [{ label: "Documents and more", href: resolve("/i/[instituteId]/office", p) }] }]
        : []),
      { label: "Money", links: [{ label: "Fees", href: resolve("/i/[instituteId]/fees", p) }] },
    ];
    if (manager) {
      list.push({
        label: "Institute",
        links: [
          { label: "Members", href: resolve("/i/[instituteId]/members", p) },
          { label: "Consents", href: resolve("/i/[instituteId]/consents", p) },
          ...(owner
            ? [
                { label: "Settings", href: resolve("/i/[instituteId]/settings", p) },
                { label: "Data requests", href: resolve("/i/[instituteId]/data-requests", p) },
                { label: "Audit log", href: resolve("/i/[instituteId]/audit", p) },
                { label: "Metrics", href: resolve("/i/[instituteId]/metrics", p) },
              ]
            : []),
        ],
      });
    }
    return list;
  });

  // The four places people go most, as a bar at the bottom of a phone screen
  const quick = $derived.by(() => {
    if (!i) return [];
    const p = { instituteId };
    return [
      { label: "Home", href: resolve("/i/[instituteId]", p), badge: 0 },
      { label: i.labels.many, href: resolve("/i/[instituteId]/batches", p), badge: 0 },
      { label: "Messages", href: resolve("/i/[instituteId]/messages", p), badge: 0 },
      { label: "Alerts", href: resolve("/i/[instituteId]/notifications", p), badge: notes.data?.unread ?? 0 },
    ];
  });
  const overview = $derived(resolve("/i/[instituteId]", { instituteId }));
  const isCurrent = (href: string) =>
    href === overview ? page.url.pathname === href : page.url.pathname.startsWith(href);

  const roles = $derived(
    (i?.myRoles ?? []).map((r, n) => (n === 0 ? r[0].toUpperCase() + r.slice(1) : r)).join(", "),
  );

  // On a phone the links scroll sideways; keep the current one in view
  let strip = $state<HTMLElement>();
  $effect(() => {
    void page.url.pathname;
    strip?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "nearest", inline: "center" });
  });
</script>

<div class="institute">
  {#if institute.error}
    <div class="state">
      <p role="alert">{errorMessage(institute.error)}</p>
      <a href={resolve("/home")}>Back to your institutes</a>
    </div>
  {:else if !i}
    <div class="state" aria-busy="true">
      <span class="bone loading-name">Loading institute</span>
    </div>
  {:else}
    <aside class="board" data-designed>
      <div class="who">
        <strong class="name">{i.name}</strong>
        <span class="roles">{roles}</span>
      </div>
      <nav aria-label="Institute" bind:this={strip}>
        {#each groups as group (group.label)}
          <div class="set">
            <span class="set-label">{group.label}</span>
            {#each group.links as link (link.href)}
              <a href={link.href} aria-current={isCurrent(link.href) ? "page" : undefined}>{link.label}</a>
            {/each}
          </div>
        {/each}
      </nav>
      <a class="home-link" href={resolve("/home")}>All institutes</a>
    </aside>
    <div class="page">
      {@render children()}
    </div>
    <nav class="tabbar" data-designed aria-label="Quick links">
      {#each quick as link (link.href)}
        <a href={link.href} aria-current={isCurrent(link.href) ? "page" : undefined}>
          {link.label}{#if link.badge}<span class="badge">{link.badge}</span>{/if}
        </a>
      {/each}
    </nav>
  {/if}
</div>

<style lang="postcss">
  @reference 'src/app.css';

  div.institute {
    @apply flex min-w-0 flex-1 flex-col lg:grid lg:grid-cols-[16rem_minmax(0,1fr)];

    /* Phone only: four quick links pinned to the bottom edge */
    nav.tabbar {
      @apply fixed inset-x-0 bottom-0 z-30 grid grid-cols-4 border-t border-border-muted bg-foreground lg:hidden;
      padding-bottom: env(safe-area-inset-bottom);

      a {
        @apply relative flex min-h-14 items-center justify-center gap-1 px-1 text-sm font-medium text-text-muted;

        &[aria-current="page"] {
          @apply font-semibold text-primary;
          box-shadow: inset 0 3px 0 var(--color-secondary);
        }
        span.badge {
          @apply rounded-full bg-danger px-1.5 text-xs text-chalk;
        }
      }
    }

    div.state {
      @apply flex flex-col items-start gap-3 p-4 sm:p-6;

      span.loading-name {
        @apply text-2xl;
      }
    }

    /* The rail continues the blackboard under the app bar: a strip on a phone, a column on desktop */
    aside.board {
      @apply flex min-w-0 flex-col bg-board text-chalk lg:sticky lg:top-0 lg:h-[calc(100dvh-3.5rem)] lg:overflow-y-auto lg:border-t lg:border-board-raised;

      div.who {
        @apply flex flex-col gap-0.5 px-4 pt-2 lg:px-5 lg:pt-6 lg:pb-2;

        strong.name {
          @apply truncate text-lg leading-tight font-semibold lg:text-xl lg:whitespace-normal;
          font-family: var(--font-display);
        }
        span.roles {
          @apply text-sm text-chalk-muted;
        }
      }

      nav {
        @apply flex snap-x gap-1 overflow-x-auto px-3 pt-2 pb-3 lg:flex-col lg:gap-5 lg:overflow-visible lg:px-3 lg:pt-4;
        scrollbar-width: none;

        div.set {
          @apply contents lg:flex lg:flex-col lg:gap-0.5;
        }
        span.set-label {
          @apply hidden px-2 pb-1 text-[0.8125rem] font-medium text-chalk-muted lg:block;
        }
        a {
          @apply flex min-h-10 shrink-0 snap-start items-center rounded-lg px-3 text-[0.9375rem] font-medium whitespace-nowrap text-chalk-muted transition-colors lg:min-h-9 lg:px-2;

          &:hover {
            @apply bg-board-raised text-chalk;
          }
          /* The current page is written in chalk with a marigold mark beside it */
          &[aria-current="page"] {
            @apply bg-board-raised font-semibold text-chalk;
            box-shadow: inset 0 -3px 0 var(--color-secondary);

            @media (width >= 64rem) {
              box-shadow: inset 3px 0 0 var(--color-secondary);
            }
          }
          &:focus-visible {
            outline-color: var(--color-secondary);
            outline-offset: -2px;
          }
        }
      }

      a.home-link {
        @apply hidden min-h-10 items-center px-5 pb-5 text-sm font-medium text-chalk-muted underline-offset-4 hover:text-chalk hover:underline lg:mt-auto lg:flex;

        &:focus-visible {
          outline-color: var(--color-secondary);
        }
      }
    }

    div.page {
      @apply max-lg:pb-20;
      @apply mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-4 px-4 pt-5 pb-16 sm:px-6 sm:pt-7 lg:px-10 lg:pt-9;

      /* keep wide form controls and tables inside a 360px screen */
      :global {
        input,
        select,
        textarea,
        fieldset {
          @apply max-w-full min-w-0;
        }

        table {
          @apply block max-w-full overflow-x-auto;
        }
      }
    }
  }
</style>
