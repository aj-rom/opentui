// svelte-check types lowercase tags as HTML and lowercases their attribute names, so these stay loose. The wrapper
// components carry the real prop types.
declare namespace svelteHTML {
  interface IntrinsicElements {
    box: Record<string, any>
    text: Record<string, any>
    input: Record<string, any>
  }
}
