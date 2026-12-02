<script lang="ts">
  import { useKeyboard } from "@opentui/svelte"
  import { TabSelect } from "@opentui/svelte/components"
  import AddTaskDialog from "./AddTaskDialog.svelte"
  import { filters, TaskBoard } from "./board.svelte.js"
  import KeyHints from "./KeyHints.svelte"
  import ProgressBar from "./ProgressBar.svelte"
  import TaskDetail from "./TaskDetail.svelte"
  import TaskList from "./TaskList.svelte"
  import { theme } from "./theme.js"

  const board = new TaskBoard()

  let adding = $state(false)
  let status = $state("")
  let filterIndex = $state(0)

  // The tabs and the board share the filter: the tabs write an index, the board reads a value.
  $effect(() => {
    board.filter = filters[filterIndex]!.value
  })

  // A status message clears itself a moment after it is set.
  $effect(() => {
    if (!status) return
    const timer = setTimeout(() => (status = ""), 2000)
    return () => clearTimeout(timer)
  })

  useKeyboard((key) => {
    if (adding) {
      if (key.name === "escape") {
        adding = false
        // Tells the example menu that this Escape is handled.
        key.preventDefault()
      }
      return
    }
    switch (key.name) {
      case "up":
      case "k":
        board.move(-1)
        break
      case "down":
      case "j":
        board.move(1)
        break
      case "space":
        board.toggle()
        break
      case "p":
        board.cyclePriority()
        break
      case "a":
        adding = true
        break
      case "d": {
        const removed = board.remove()
        if (removed) status = `Deleted "${removed.title}"`
        break
      }
      case "tab":
        filterIndex = (filterIndex + (key.shift ? filters.length - 1 : 1)) % filters.length
        break
    }
  })
</script>

<box flexDirection="column" flexGrow={1} backgroundColor={theme.background} padding={1}>
  <box flexDirection="row" justifyContent="space-between" flexShrink={0}>
    <text fg={theme.accent}><b>Task board</b></text>
    <ProgressBar value={board.doneCount} total={board.tasks.length} />
  </box>

  <TabSelect
    options={filters}
    bind:selectedIndex={filterIndex}
    tabWidth={10}
    showDescription={false}
    showUnderline={false}
    backgroundColor={theme.background}
    textColor={theme.muted}
    selectedBackgroundColor={theme.selected}
    selectedTextColor={theme.accent}
    flexShrink={0}
    marginTop={1}
  />

  <box flexDirection="row" flexGrow={1} gap={1}>
    <TaskList {board} />
    <TaskDetail task={board.selected} />
  </box>

  <box flexShrink={0} height={1}>
    {#if status}
      <text fg={theme.done} paddingLeft={1}>{status}</text>
    {:else}
      <KeyHints
        hints={[
          ["j/k", "move"],
          ["space", "toggle"],
          ["p", "priority"],
          ["a", "add"],
          ["d", "delete"],
          ["tab", "filter"],
        ]}
      />
    {/if}
  </box>
</box>

{#if adding}
  <AddTaskDialog
    onSubmit={(title) => {
      board.add(title)
      adding = false
      status = `Added "${title}"`
    }}
  />
{/if}
