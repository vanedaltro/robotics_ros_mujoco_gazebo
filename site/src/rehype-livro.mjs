import { visit } from 'unist-util-visit';

/** Ajusta os caminhos ao endereço do site, transforma links de .mp4 em player e adia o carregamento das imagens. */
export default function rehypeLivro({ base = '/' } = {}) {
  const raiz = base.replace(/\/$/, '');
  const ajustar = (url) => (url?.startsWith('/') && !url.startsWith('//') ? raiz + url : url);
  const ehVideo = (no) => no.type === 'element' && no.tagName === 'a' && /\.mp4$/.test(no.properties.href ?? '');

  return (arvore) => {
    visit(arvore, 'element', (no) => {
      if (no.properties.href) no.properties.href = ajustar(no.properties.href);
      if (no.tagName === 'img') Object.assign(no.properties, { src: ajustar(no.properties.src), loading: 'lazy', decoding: 'async' });
    });
    visit(arvore, 'element', (no) => {
      if (no.tagName !== 'p') return;
      const partes = no.children.filter((f) => !(f.type === 'text' && !f.value.trim()));
      if (partes.length !== 1 || !ehVideo(partes[0])) return;
      const [link] = partes;
      Object.assign(no, {
        tagName: 'figure',
        properties: { className: ['video'] },
        children: [
          { type: 'element', tagName: 'video', properties: { src: link.properties.href, controls: true, preload: 'none', playsInline: true, loop: true }, children: [] },
          { type: 'element', tagName: 'figcaption', properties: {}, children: link.children },
        ],
      });
    });
  };
}
