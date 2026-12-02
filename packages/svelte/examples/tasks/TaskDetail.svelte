<script lang="ts">
  import type { Task } from "./board.svelte.js"
  import { theme } from "./theme.js"

  let { task }: { task: Task | undefined } = $props()
</script>

<box
  width={36}
  flexDirection="column"
  border
  borderStyle="rounded"
  borderColor={theme.border}
  title=" Details "
  overflow="hidden"
  backgroundColor={theme.panel}
  paddingLeft={1}
  paddingRight={1}
>
  {#if task}
    <text flexShrink={0} fg={theme.text}><b>{task.title}</b></text>
    <text flexShrink={0}> </text>
    <text flexShrink={0} fg={theme.muted}
      >Status <span fg={task.done ? theme.done : theme.text}>{task.done ? "done" : "active"}</span></text
    >
    <text flexShrink={0} fg={theme.muted}>Priority <span fg={theme.priority[task.priority]}>{task.priority}</span></text>
    <text flexShrink={0} fg={theme.muted}
      >Tags {#each task.tags as tag (tag)}<span fg={theme.accent}>#{tag} </span>{:else}<span>none</span>{/each}</text
    >
    <text flexShrink={0}> </text>
    <text flexShrink={0} fg={theme.text}>{task.notes || "No notes."}</text>
  {:else}
    <text flexShrink={0} fg={theme.muted}>No task selected.</text>
  {/if}
</box>
