<script lang="ts">
  import { TextAttributes, type Renderable, type ScrollBoxRenderable } from "@opentui/core"
  import type { SvelteElement } from "@opentui/svelte"
  import { ScrollBox } from "@opentui/svelte/components"
  import { SvelteMap } from "svelte/reactivity"
  import type { TaskBoard } from "./board.svelte.js"
  import { theme } from "./theme.js"

  let { board }: { board: TaskBoard } = $props()

  let scrollBox = $state<ScrollBoxRenderable>()
  // Reactive, so a row that mounts after the selection moves to it, such as a new task, still scrolls into view.
  const rows = new SvelteMap<number, Renderable>()

  const rowRef = (id: number) => (node: SvelteElement) => {
    rows.set(id, node.renderable as Renderable)
    return () => rows.delete(id)
  }

  // Keep the selected row on screen as the selection moves.
  $effect(() => {
    const row = board.selected && rows.get(board.selected.id)
    if (row) scrollBox?.scrollChildIntoView(row, { align: "nearest" })
  })
</script>

<ScrollBox
  bind:ref={scrollBox}
  style={{
    flexGrow: 1,
    rootOptions: { border: true, borderStyle: "rounded", borderColor: theme.borderFocused, title: " Tasks " },
    viewportOptions: { backgroundColor: theme.panel },
  }}
>
  {#each board.visible as task (task.id)}
    {@const selected = task === board.selected}
    <box
      flexDirection="row"
      paddingLeft={1}
      paddingRight={1}
      backgroundColor={selected ? theme.selected : theme.panel}
      {@attach rowRef(task.id)}
    >
      <text width={2} fg={selected ? theme.accent : theme.panel}>▌</text>
      <text width={2} fg={task.done ? theme.done : theme.muted}>{task.done ? "✓" : "○"}</text>
      <text flexGrow={1} fg={task.done ? theme.muted : theme.text}>
        <span attributes={task.done ? TextAttributes.STRIKETHROUGH : TextAttributes.NONE}>{task.title}</span>
      </text>
      <text fg={theme.priority[task.priority]}>{task.priority}</text>
    </box>
  {:else}
    <text fg={theme.muted} paddingLeft={2}>Nothing here. Press a to add a task.</text>
  {/each}
</ScrollBox>
