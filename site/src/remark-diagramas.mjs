import { visit } from 'unist-util-visit';

const escapar = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Blocos ```mermaid viram <pre class="mermaid">, desenhados no navegador por src/diagramas.js. */
export default function remarkDiagramas() {
  return (arvore) => visit(arvore, 'code', (no, i, pai) => {
    if (no.lang === 'mermaid') pai.children[i] = { type: 'html', value: `<pre class="mermaid not-content">${escapar(no.value)}</pre>` };
  });
}
