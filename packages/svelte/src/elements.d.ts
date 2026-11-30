// svelte-check types lowercase tags as HTML and lowercases their attribute names, so these stay loose. The wrapper
// components carry the real prop types.
type LooseElement = Record<string, any>

declare namespace svelteHTML {
  interface IntrinsicElements {
    box: LooseElement
    text: LooseElement
    code: LooseElement
    diff: LooseElement
    markdown: LooseElement
    input: LooseElement
    select: LooseElement
    textarea: LooseElement
    scrollbox: LooseElement
    "ascii-font": LooseElement
    "tab-select": LooseElement
    "line-number": LooseElement
    image: LooseElement
    video: LooseElement
    span: LooseElement
    br: LooseElement
    b: LooseElement
    strong: LooseElement
    i: LooseElement
    em: LooseElement
    u: LooseElement
    a: LooseElement
    portal: LooseElement
    "slot-content": LooseElement
    "time-to-first-draw": LooseElement
  }
}
