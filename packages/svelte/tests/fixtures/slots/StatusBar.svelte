<script lang="ts">
  import { usePluginContext } from "@opentui/svelte"

  let { user }: { user: string } = $props()
  const context = usePluginContext<{ appName: string }>()
</script>

<text>plugin {context.appName} {user}</text>
