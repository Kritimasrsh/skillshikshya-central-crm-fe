/**
 * A {{variable}} in an email, shown in the editor as a chip ("First name")
 * and saved as the text {{first_name}}. A known {{first_name}} that ends up
 * in the text any way (typed, pasted, fixed by hand) turns into a chip too.
 */
import { Node, mergeAttributes } from "@tiptap/core";
import type { JSONContent } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";

/** Labels of the known variables, filled once the list is loaded. */
const labels = new Map<string, string>();

export function setVariableLabels(list: { key: string; label: string }[]) {
  list.forEach((v) => labels.set(v.key, v.label));
}

export function variableLabel(key: string) {
  return labels.get(key) ?? key.replace(/_/g, " ");
}

const TOKEN = /\{\{\s*([A-Za-z_][A-Za-z0-9_]*)\s*\}\}/g;

/** Every {{key}} in the text. A new regex each time: a shared /g one keeps its place. */
function tokens(text: string) {
  return [...text.matchAll(new RegExp(TOKEN.source, "g"))];
}

export const CHIP_CLASS =
  "bg-brand-fixed-dim/25 text-brand-container mx-px inline-block rounded-md px-1.5 py-px align-baseline text-[0.85em] font-medium leading-snug whitespace-nowrap select-none";

export const Variable = Node.create({
  name: "variable",
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,
  draggable: false,

  addAttributes() {
    return {
      key: {
        default: null,
        parseHTML: (el) => el.getAttribute("data-variable"),
        renderHTML: (attrs) => ({ "data-variable": attrs.key }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "span[data-variable]" }];
  },

  renderHTML({ node, HTMLAttributes }) {
    return ["span", mergeAttributes(HTMLAttributes), `{{${node.attrs.key}}}`];
  },

  renderText({ node }) {
    return `{{${node.attrs.key}}}`;
  },

  addNodeView() {
    return ({ node }) => {
      const dom = document.createElement("span");
      dom.className = CHIP_CLASS;
      dom.contentEditable = "false";
      dom.dataset.variable = node.attrs.key;
      dom.textContent = variableLabel(node.attrs.key);
      return { dom };
    };
  },

  addProseMirrorPlugins() {
    const type = this.type;
    return [
      new Plugin({
        key: new PluginKey("variableChips"),
        appendTransaction: (transactions, _old, state) => {
          if (!transactions.some((tr) => tr.docChanged)) return null;
          const found: { from: number; to: number; key: string; marks: typeof state.doc.marks }[] = [];
          state.doc.descendants((node, pos) => {
            if (!node.isText || !node.text) return;
            for (const m of tokens(node.text)) {
              if (!labels.has(m[1])) continue;
              const from = pos + (m.index ?? 0);
              found.push({ from, to: from + m[0].length, key: m[1], marks: node.marks });
            }
          });
          if (found.length === 0) return null;
          const tr = state.tr;
          for (const f of found.reverse()) {
            tr.replaceWith(f.from, f.to, type.create({ key: f.key }, null, f.marks));
          }
          return tr;
        },
      }),
    ];
  },
});

/** Saved body HTML ({{key}} text) as editor HTML, with known variables as chips. */
export function bodyToEditor(html: string): string {
  if (!html) return "";
  const doc = new DOMParser().parseFromString(`<body>${html}</body>`, "text/html");
  const walker = doc.createTreeWalker(doc.body, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  for (const text of texts) {
    const value = text.data;
    const found = tokens(value);
    if (found.length === 0) continue;
    const parts = doc.createDocumentFragment();
    let last = 0;
    for (const m of found) {
      const at = m.index ?? 0;
      if (!labels.has(m[1])) continue;
      if (at > last) parts.append(value.slice(last, at));
      const chip = doc.createElement("span");
      chip.setAttribute("data-variable", m[1]);
      chip.textContent = `{{${m[1]}}}`;
      parts.append(chip);
      last = at + m[0].length;
    }
    if (last === 0) continue;
    parts.append(value.slice(last));
    text.replaceWith(parts);
  }
  return doc.body.innerHTML;
}

/** Editor HTML back to what is saved: chips as {{key}}, an empty email as "". */
export function editorToBody(html: string): string {
  const out = html.replace(/<span data-variable="([A-Za-z0-9_]+)"[^>]*>[^<]*<\/span>/g, "{{$1}}");
  return /^(<p><\/p>)*$/.test(out) ? "" : out;
}

/** A one-line subject as editor content, with known variables as chips. */
export function subjectToEditor(subject: string): JSONContent {
  const content: JSONContent[] = [];
  let last = 0;
  for (const m of tokens(subject)) {
    const at = m.index ?? 0;
    if (!labels.has(m[1])) continue;
    if (at > last) content.push({ type: "text", text: subject.slice(last, at) });
    content.push({ type: "variable", attrs: { key: m[1] } });
    last = at + m[0].length;
  }
  if (last < subject.length) content.push({ type: "text", text: subject.slice(last) });
  return { type: "doc", content: [{ type: "paragraph", content }] };
}
