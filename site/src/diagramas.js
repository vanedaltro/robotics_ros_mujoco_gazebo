// O Mermaid é pesado: só carrega nas páginas que têm diagrama.
const diagramas = [...document.querySelectorAll('pre.mermaid')];
if (diagramas.length) {
  const { default: mermaid } = await import('mermaid');
  const fontes = diagramas.map((d) => d.textContent);
  const desenhar = async () => {
    const escuro = document.documentElement.dataset.theme !== 'light';
    mermaid.initialize({
      startOnLoad: false, theme: 'base', fontFamily: 'Atkinson Hyperlegible, sans-serif',
      themeVariables: escuro
        ? { darkMode: true, background: '#0f171b', primaryColor: '#18242a', primaryTextColor: '#e8efee', primaryBorderColor: '#2ec4b6', lineColor: '#8b9fa3' }
        : { background: '#fcfdfb', primaryColor: '#ebf0ee', primaryTextColor: '#13201f', primaryBorderColor: '#0c7a70', lineColor: '#566a69' },
    });
    diagramas.forEach((d, i) => { d.textContent = fontes[i]; delete d.dataset.processed; });
    await mermaid.run({ nodes: diagramas });
  };
  await desenhar();
  new MutationObserver(desenhar).observe(document.documentElement, { attributeFilter: ['data-theme'] });
}
