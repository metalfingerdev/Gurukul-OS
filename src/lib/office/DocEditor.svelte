<script lang="ts">
  // A word processor: contenteditable with a toolbar. Stored HTML is cleaned to a small allow-list
  // (no attributes, no links, no scripts) every time it is loaded, because shared files are read by others.
  let { content, readonly, onchange }: { content: string; readonly: boolean; onchange: (html: string) => void } = $props();

  const ALLOWED = new Set(["P", "DIV", "BR", "B", "STRONG", "I", "EM", "U", "H1", "H2", "H3", "UL", "OL", "LI", "BLOCKQUOTE"]);
  const clean = (html: string) => {
    const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
    const walk = (node: Element) => {
      for (const child of [...node.children]) {
        if (!ALLOWED.has(child.tagName)) {
          if (["SCRIPT", "STYLE", "IFRAME", "OBJECT", "EMBED"].includes(child.tagName)) child.remove();
          else {
            walk(child);
            child.replaceWith(...child.childNodes);
          }
          continue;
        }
        for (const a of [...child.attributes]) child.removeAttribute(a.name);
        walk(child);
      }
    };
    walk(doc.body);
    return doc.body.innerHTML;
  };

  let el = $state<HTMLElement>();
  let loaded = false;
  $effect(() => {
    if (el && !loaded) {
      el.innerHTML = clean(content);
      loaded = true;
    }
  });
  const cmd = (name: string, arg?: string) => {
    el?.focus();
    document.execCommand(name, false, arg);
    onchange(clean(el!.innerHTML));
  };
  const words = $derived(content.replace(/<[^>]*>/g, " ").split(/\s+/).filter(Boolean).length);
</script>

<div class="doc" data-designed>
  {#if !readonly}
    <div class="bar" role="toolbar" aria-label="Formatting">
      <button type="button" onclick={() => cmd("bold")} aria-label="Bold"><b>B</b></button>
      <button type="button" onclick={() => cmd("italic")} aria-label="Italic"><i>I</i></button>
      <button type="button" onclick={() => cmd("underline")} aria-label="Underline"><u>U</u></button>
      <button type="button" onclick={() => cmd("formatBlock", "H1")}>H1</button>
      <button type="button" onclick={() => cmd("formatBlock", "H2")}>H2</button>
      <button type="button" onclick={() => cmd("formatBlock", "P")}>Text</button>
      <button type="button" onclick={() => cmd("insertUnorderedList")}>• List</button>
      <button type="button" onclick={() => cmd("insertOrderedList")}>1. List</button>
      <button type="button" onclick={() => window.print()}>Print</button>
    </div>
  {/if}
  <div
    bind:this={el}
    class="page"
    contenteditable={readonly ? "false" : "true"}
    role="textbox"
    aria-multiline="true"
    aria-label="Document"
    tabindex="0"
    oninput={() => onchange(clean(el!.innerHTML))}
  ></div>
  <small>{words} words</small>
</div>

<style lang="postcss">
  @reference 'src/app.css';

  .doc {
    @apply flex flex-col gap-2;
    .bar {
      @apply sticky top-0 z-10 flex flex-wrap gap-1 rounded-lg border border-border-muted bg-foreground p-1.5;
      button {
        @apply min-h-9 min-w-9 rounded-md px-2 text-sm hover:bg-primary-tint;
      }
    }
    .page {
      @apply min-h-[60dvh] rounded-xl border border-border-muted bg-foreground p-5 leading-relaxed outline-none sm:p-10;
      :global(h1) { @apply mb-2 text-3xl font-bold; }
      :global(h2) { @apply mb-2 text-2xl font-semibold; }
      :global(ul) { @apply list-disc pl-6; }
      :global(ol) { @apply list-decimal pl-6; }
      :global(blockquote) { @apply border-l-4 border-border-muted pl-3 text-text-muted; }
    }
    small { @apply text-text-muted; }
  }
  @media print {
    .bar, small { display: none; }
  }
</style>
