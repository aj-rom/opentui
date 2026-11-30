<script lang="ts">
  import { useBindings } from "@opentui/keymap/svelte"

  useBindings(() => ({ targetMode: "focus-within", bindings: [{ key: "x", cmd: "missing" }] }))
</script>

<text>local</text>
