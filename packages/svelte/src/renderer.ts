import { createRenderer } from "svelte/renderer"
import {
  insert,
  remove,
  setProp,
  setText,
  SvelteComment,
  SvelteElement,
  SvelteFragment,
  SvelteText,
  type SvelteChild,
  type SvelteContainer,
} from "./nodes.js"

/** The Svelte renderer for OpenTUI. Compiled components import it through `experimental.customRenderer`. */
export default createRenderer<{
  fragment: SvelteFragment
  element: SvelteElement
  text: SvelteText
  comment: SvelteComment
}>({
  createFragment: () => new SvelteFragment(),
  createElement: (name) => new SvelteElement(name),
  createText: (data) => new SvelteText(data),
  createComment: (data) => new SvelteComment(data),

  getNodeType: (node) => node.kind,
  getText: (node) => node.data,
  setText,

  getAttribute: (element, name) => (element.props.get(name) as string | undefined) ?? null,
  hasAttribute: (element, name) => element.props.has(name),
  setAttribute: setProp,
  removeAttribute: (element, name) => setProp(element, name, undefined),

  getFirstChild: (node: SvelteContainer) => node.children[0] ?? null,
  getLastChild: (node: SvelteContainer) => node.children.at(-1) ?? null,
  getNextSibling: (node: SvelteChild) => {
    const siblings = node.parent?.children
    if (!siblings) return null
    return siblings[siblings.indexOf(node) + 1] ?? null
  },
  getParent: (node: SvelteChild) => node.parent,

  insert,
  remove,

  // `onMouseDown` arrives as `MouseDown`; renderables take it back as the `onMouseDown` prop.
  addEventListener: (element, type, handler) => setProp(element, `on${type}`, handler),
  removeEventListener: (element, type, handler) => {
    if (element.props.get(`on${type}`) === handler) setProp(element, `on${type}`, undefined)
  },
})
