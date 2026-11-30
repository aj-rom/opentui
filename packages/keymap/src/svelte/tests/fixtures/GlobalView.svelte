<script lang="ts">
  import { useBindings } from "@opentui/keymap/svelte"

  // The command lives outside this view, so only the binding goes when the view does.
  useBindings(() => ({ bindings: [{ key: "x", cmd: "global" }] }))
</script>

<text>bindings</text>
