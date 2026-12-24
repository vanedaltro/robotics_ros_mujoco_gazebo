// <cena-3d nome="limite"></cena-3d>: carrega a cena só quando ela chega perto da tela e pausa quando sai.
const modulos = import.meta.glob('./*/*.js');
const porNome = Object.fromEntries(Object.entries(modulos).map(([caminho, abrir]) => [caminho.split('/').pop().replace('.js', ''), abrir]));

class Cena3D extends HTMLElement {
  connectedCallback() {
    if (this.montada) return;
    this.montada = true;
    this.classList.add('not-content');
    this.innerHTML = '<div class="cena-tela" role="img"><p class="cena-aviso">Carregando a cena…</p></div><div class="cena-barra"><div class="cena-geral"></div><div class="cena-painel"></div></div><p class="cena-dica"></p>';
    [this.tela, this.barra, this.dica] = this.children;
    this.barra.hidden = true;
    this.vigia = new IntersectionObserver((avisos) => {
      this.visivel = avisos.at(-1).isIntersecting; // podem chegar vários juntos; vale o mais novo
      if (this.visivel && !this.palco && !this.abrindo) this.abrir();
      this.girar();
    }, { rootMargin: '150px' });
    this.vigia.observe(this);
    this.aoTrocarAba = () => this.girar();
    document.addEventListener('visibilitychange', this.aoTrocarAba);
  }

  async abrir() {
    this.abrindo = true;
    const nome = this.getAttribute('nome');
    try {
      if (!porNome[nome]) throw new Error(`Cena desconhecida: ${nome}`);
      const [{ Palco }, cena] = await Promise.all([import('./palco.js'), porNome[nome]()]);
      this.tela.replaceChildren();
      this.tela.setAttribute('aria-label', cena.descricao);
      this.palco = new Palco(this.tela, this.barra.querySelector('.cena-painel'), cena.opcoes);
      this.palco.base = import.meta.env.BASE_URL.replace(/\/$/, '');
      await cena.default(this.palco);
      this.dica.textContent = cena.dica ?? '';
      const geral = this.barra.querySelector('.cena-geral');
      if (cena.estatica !== true) {
        this.pausa = this.palco.botao.call({ painel: geral, tocando: true }, 'Pausar', () => this.alternar());
        this.palco.botao.call({ painel: geral, tocando: true }, 'Recomeçar', () => this.palco.recomecar());
      }
      this.barra.hidden = false;
      this.palco.avancar(0); this.palco.desenhar();
      this.palco.orbita.addEventListener('change', () => { if (!this.palco.tocando) this.pedirDesenho(); });
      // Quem pediu menos movimento no sistema decide quando a cena anda.
      if (matchMedia('(prefers-reduced-motion: reduce)').matches && this.pausa) this.alternar();
      this.dataset.pronta = '';
      this.girar();
    } catch (erro) {
      console.error(erro);
      this.dataset.erro = '';
      this.tela.innerHTML = '<p class="cena-aviso">Não consegui abrir a cena 3D neste navegador. O texto e as figuras do capítulo contam a mesma história.</p>';
    }
  }

  alternar() {
    this.palco.tocando = !this.palco.tocando;
    this.pausa.textContent = this.palco.tocando ? 'Pausar' : 'Continuar';
    this.girar();
  }

  pedirDesenho() {
    this.pedido ??= requestAnimationFrame(() => { this.pedido = null; this.palco.desenhista.render(this.palco.cena, this.palco.camera); this.palco.letreiro.render(this.palco.cena, this.palco.camera); });
  }

  girar() {
    const deve = this.palco?.tocando && this.visivel && !document.hidden && 'pronta' in this.dataset;
    if (!deve) { cancelAnimationFrame(this.laco); this.laco = null; return; }
    if (this.laco) return;
    let antes = performance.now();
    const passo = (agora) => {
      this.laco = requestAnimationFrame(passo);
      // O primeiro quadro pode trazer um horário anterior ao de `antes`.
      this.palco.avancar(Math.max(0, Math.min((agora - antes) / 1000, 0.05)));
      antes = agora;
      this.palco.desenhar();
    };
    this.laco = requestAnimationFrame(passo);
  }

  disconnectedCallback() {
    this.vigia?.disconnect();
    document.removeEventListener('visibilitychange', this.aoTrocarAba);
    cancelAnimationFrame(this.laco); this.laco = null;
    this.palco?.destruir();
  }
}
customElements.define('cena-3d', Cena3D);
