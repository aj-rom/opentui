// State the views read and the tests change, then flush.
export const shared = $state({
  visible: true,
  active: "first" as "first" | "second",
  enabled: false,
  calls: [] as string[],
})

import { counters } from "./counters.js"

export function resetState(): void {
  shared.visible = true
  shared.active = "first"
  shared.enabled = false
  shared.calls = []
  counters.reads = 0
}
