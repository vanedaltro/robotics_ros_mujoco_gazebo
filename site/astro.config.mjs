import { existsSync } from 'node:fs';
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import remarkDiagramas from './src/remark-diagramas.mjs';
import rehypeLivro from './src/rehype-livro.mjs';
import roteiro from './src/roteiro.json' with { type: 'json' };

// No GitHub Pages o site mora em /<repositorio>/. Localmente, na raiz.
const base = process.env.BASE ?? '/';
const existe = (p) => ['.md', '/index.md'].some((f) => existsSync(`./src/content/docs/${p}${f}`));

/** Itens do menu de uma parte. Com `grupos` ([nome, primeira página]), as páginas ficam em subpastas. */
function itens(paginas, grupos) {
  const entradas = (lista) => lista.filter(existe).map((slug) => ({ slug }));
  if (!grupos) return entradas(paginas);
  const inicios = grupos.map(([, primeira]) => paginas.indexOf(primeira));
  if (inicios[0] !== 0 || inicios.some((v, i) => i && v <= inicios[i - 1])) throw new Error(`roteiro.json: grupos fora de ordem em ${paginas[0]}`);
  return grupos.map(([label], i) => ({ label, collapsed: true, items: entradas(paginas.slice(inicios[i], inicios[i + 1])) }));
}

export default defineConfig({
  site: process.env.SITE ?? 'http://localhost:4321',
  base,
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath, remarkDiagramas],
      rehypePlugins: [[rehypeKatex, { strict: false, throwOnError: true }], [rehypeLivro, { base }]],
    }),
  },
  integrations: [
    starlight({
      title: 'Robótica em movimento',
      description: 'Curso completo de robótica em português: da álgebra ao Reinforcement Learning, com animações interativas.',
      locales: { root: { label: 'Português', lang: 'pt-BR' } },
      social: [{ icon: 'github', label: 'Repositório', href: 'https://github.com/vanedaltro/robotics_ros_mujoco_gazebo' }],
      customCss: [
        '@fontsource-variable/bricolage-grotesque', '@fontsource/atkinson-hyperlegible/400.css',
        '@fontsource/atkinson-hyperlegible/400-italic.css', '@fontsource/atkinson-hyperlegible/700.css',
        '@fontsource-variable/jetbrains-mono', 'katex/dist/katex.min.css', './src/estilos/tema.css',
      ],
      components: { Head: './src/componentes/Head.astro' },
      tableOfContents: { minHeadingLevel: 2, maxHeadingLevel: 3 },
      sidebar: [
        'comece', 'mapa',
        ...roteiro.map(({ nome, pasta, paginas, grupos }) => ({
          label: nome, collapsed: true,
          items: [{ slug: pasta, label: 'Visão geral' }, ...itens(paginas, grupos)],
        })),
      ],
    }),
  ],
});
