// The task board's state, as a class with rune fields. Components read and change it; nothing else holds task state.

export type Priority = "low" | "medium" | "high"
export type Filter = "all" | "active" | "done"

export interface Task {
  id: number
  title: string
  done: boolean
  priority: Priority
  tags: string[]
  notes: string
}

export const filters: { name: string; description: string; value: Filter }[] = [
  { name: "All", description: "", value: "all" },
  { name: "Active", description: "", value: "active" },
  { name: "Done", description: "", value: "done" },
]

const priorities: Priority[] = ["low", "medium", "high"]

const seed: Omit<Task, "id">[] = [
  {
    title: "Write the Svelte adapter README",
    done: true,
    priority: "high",
    tags: ["docs"],
    notes: "Cover setup under Bun and Node, the components, and what Svelte features are unsupported.",
  },
  {
    title: "Port the plugin slot tests",
    done: true,
    priority: "medium",
    tags: ["tests"],
    notes: "Match React and Solid: modes, fallbacks, and failure placeholders.",
  },
  {
    title: "Add a polished example",
    done: false,
    priority: "high",
    tags: ["examples"],
    notes: "A task board with tabs, a scrolling list, a detail pane and a dialog in a Portal.",
  },
  {
    title: "Document the keymap binding",
    done: true,
    priority: "medium",
    tags: ["docs", "keymap"],
    notes: "provideKeymap, useBindings, useKeymapSelector and reactiveMatcher.",
  },
  {
    title: "Try a Vite recipe",
    done: false,
    priority: "low",
    tags: ["tooling"],
    notes: "Needs vite and @sveltejs/vite-plugin-svelte with the custom renderer option.",
  },
  {
    title: "Share the id counter with Solid",
    done: false,
    priority: "low",
    tags: ["core"],
    notes: "Both adapters number renderables on their own today.",
  },
  {
    title: "Check the packed keymap entry",
    done: false,
    priority: "medium",
    tags: ["tests", "keymap"],
    notes: "The packed-consumer test does not import @opentui/keymap/svelte yet.",
  },
  {
    title: "Publish @opentui/svelte",
    done: false,
    priority: "high",
    tags: ["release"],
    notes: "Waits on Svelte's custom renderer API leaving experimental status.",
  },
]

export class TaskBoard {
  tasks = $state<Task[]>(seed.map((task, index) => ({ ...task, id: index + 1 })))
  filter = $state<Filter>("all")
  selectedId = $state<number>()

  visible = $derived(this.tasks.filter((task) => this.filter === "all" || task.done === (this.filter === "done")))
  // The selection follows the visible list: a filter that hides the selected task selects the first one shown.
  selected = $derived(this.visible.find((task) => task.id === this.selectedId) ?? this.visible[0])
  doneCount = $derived(this.tasks.filter((task) => task.done).length)

  #nextId = seed.length + 1

  move(delta: number): void {
    if (this.visible.length === 0) return
    const index = this.selected ? this.visible.indexOf(this.selected) : 0
    const next = Math.min(this.visible.length - 1, Math.max(0, index + delta))
    this.selectedId = this.visible[next]!.id
  }

  toggle(): void {
    if (this.selected) this.selected.done = !this.selected.done
  }

  cyclePriority(): void {
    const task = this.selected
    if (task) task.priority = priorities[(priorities.indexOf(task.priority) + 1) % priorities.length]!
  }

  remove(): Task | undefined {
    const task = this.selected
    if (!task) return
    const index = this.visible.indexOf(task)
    this.tasks = this.tasks.filter((candidate) => candidate !== task)
    // Keep the selection in place: the next task, or the previous one at the end of the list.
    this.selectedId = (this.visible[index] ?? this.visible[index - 1])?.id
    return task
  }

  add(title: string): void {
    const task: Task = { id: this.#nextId++, title, done: false, priority: "medium", tags: [], notes: "" }
    this.tasks = [...this.tasks, task]
    if (this.filter === "done") this.filter = "all"
    this.selectedId = task.id
  }
}
