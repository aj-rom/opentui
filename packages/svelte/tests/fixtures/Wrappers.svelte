<script lang="ts">
  import {
    AsciiFont,
    Code,
    Diff,
    Image,
    LineNumber,
    Markdown,
    ScrollBox,
    TabSelect,
    Text,
    Textarea,
    TimeToFirstDraw,
    Video,
  } from "@opentui/svelte/components"

  type Kind = "textarea" | "code" | "diff" | "markdown" | "ascii-font" | "scrollbox" | "tab-select" | "image" | "video" | "time-to-first-draw"

  let { kind, props = {} }: { kind: Kind; props?: Record<string, any> } = $props()

  // Refs are untyped here because each test picks a different component.
  let ref = $state<any>()
  let inner = $state<any>()
  let index = $state(0)
  let shown = $state(true)

  export const refs = () => ({ ref, inner, index })
  export const setIndex = (next: number) => (index = next)
  export const setProps = (next: Record<string, any>) => (props = next)
  export const hide = () => (shown = false)
</script>

{#if shown}
  {#if kind === "textarea"}
    <Textarea bind:ref {...props} />
  {:else if kind === "code"}
    <LineNumber bind:ref width={30} height={6} minWidth={3} paddingRight={1}>
      <Code bind:ref={inner} width="100%" height="100%" {...props} />
    </LineNumber>
  {:else if kind === "diff"}
    <Diff bind:ref width={50} height={14} {...props} />
  {:else if kind === "markdown"}
    <Markdown bind:ref width={30} height={6} {...props} />
  {:else if kind === "ascii-font"}
    <AsciiFont bind:ref {...props} />
  {:else if kind === "scrollbox"}
    <ScrollBox bind:ref width={12} height={4}>
      {#each Array.from({ length: 20 }, (_, i) => i) as i (i)}
        <Text>item {i}</Text>
      {/each}
    </ScrollBox>
  {:else if kind === "tab-select"}
    <TabSelect bind:ref bind:selectedIndex={index} width={30} {...props} />
  {:else if kind === "image"}
    <Image bind:ref {...props} />
  {:else if kind === "video"}
    <Video bind:ref {...props} />
  {:else if kind === "time-to-first-draw"}
    <TimeToFirstDraw bind:ref {...props} />
  {/if}
{/if}
