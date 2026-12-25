import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';
import { Line2 } from 'three/addons/lines/Line2.js';
import { LineGeometry } from 'three/addons/lines/LineGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

/** Mesmas cores das figuras do livro: turquesa primeiro, laranja depois. */
export const COR = { fundo: 0x10181d, chao: 0x17242a, risco: 0x47606a, claro: 0xe8efee, apagado: 0x7d9199, turquesa: 0x2ec4b6, laranja: 0xff9f1c, vermelho: 0xef5b5b, amarelo: 0xffd166, azul: 0x5aa9e6 };

// As linhas são calculadas por pixel: ficam nítidas de perto e não embolam de longe.
const PISO = {
  vertexShader: 'varying vec2 q; void main() { q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 q; uniform float raio, lado; uniform vec3 fundo, risco;
    void main() {
      vec2 g = q / lado, largura = fwidth(g);
      vec2 d = abs(fract(g - 0.5) - 0.5) / largura;
      float linha = (1.0 - min(min(d.x, d.y) / 1.3, 1.0)) * (1.0 - smoothstep(0.15, 0.6, max(largura.x, largura.y)));
      gl_FragColor = vec4(mix(fundo, risco, linha), 1.0 - smoothstep(0.35, 1.0, length(q) / raio));
      #include <colorspace_fragment>
    }`,
};

/**
 * O palco cuida do que toda cena precisa: câmera, luz, tempo, controles e limpeza.
 * Convenção do livro: z aponta para cima e as unidades são SI.
 */
export class Palco {
  constructor(caixa, painel, { camera = [4, -6, 4], alvo = [0, 0, 0], plano = false, altura = 4, zoom = false, girar = true, proporcao = 1.6 } = {}) {
    Object.assign(this, { caixa, painel, THREE, COR, tempo: 0, tocando: true });
    this.aoQuadro = []; this.aoReiniciar = []; this.linhas = []; this.limpezas = [];
    this.cena = new THREE.Scene();
    this.cena.background = new THREE.Color(COR.fundo);
    this.plano = plano; this.altura = altura; this.proporcao = proporcao;
    this.camera = plano ? new THREE.OrthographicCamera(-1, 1, 1, -1, -100, 200) : new THREE.PerspectiveCamera(38, 1, 0.01, 500);
    this.camera.up.set(0, 0, 1);
    // Cena plana: x para a direita, z para cima, vista de frente (olhando para +y).
    this.camera.position.set(...(plano ? [alvo[0], -50, alvo[2]] : camera));

    this.desenhista = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
    this.desenhista.setPixelRatio(Math.min(devicePixelRatio, 2));
    this.letreiro = new CSS2DRenderer();
    this.letreiro.domElement.className = 'cena-rotulos';
    caixa.append(this.desenhista.domElement, this.letreiro.domElement);

    this.orbita = new OrbitControls(this.camera, this.desenhista.domElement);
    this.orbita.target.set(...alvo);
    Object.assign(this.orbita, { enablePan: false, enableZoom: zoom, enableRotate: girar && !plano, enableDamping: true });
    // No celular, arrastar na vertical continua rolando a página.
    this.desenhista.domElement.style.touchAction = 'pan-y';
    this.orbita.update();

    this.cena.add(new THREE.HemisphereLight(0xdff3f0, 0x1a2429, 1.6));
    this.sol = new THREE.DirectionalLight(0xffffff, 2.2);
    this.sol.position.set(4, -6, 9);
    this.cena.add(this.sol);

    this.medidor = new ResizeObserver(() => this.ajustar());
    this.medidor.observe(caixa);
    this.ajustar();
  }

  ajustar() {
    const { clientWidth: l, clientHeight: a } = this.caixa;
    if (!l || !a) return;
    if (this.plano) {
      const meia = this.altura / 2;
      Object.assign(this.camera, { top: meia, bottom: -meia, left: (-meia * l) / a, right: (meia * l) / a });
    } else this.camera.aspect = l / a;
    // Tela estreita afasta a imagem, para o celular ver a mesma largura que uma tela com esta proporção.
    this.camera.zoom = Math.min(1, l / a / this.proporcao);
    this.camera.updateProjectionMatrix();
    this.desenhista.setSize(l, a);
    this.letreiro.setSize(l, a);
    this.desenhar();
  }

  // ---- tempo ----
  /** fn(t, dt) a cada quadro, com dt em segundos e limitado para a aba que voltou do sono. */
  quadro(fn) { this.aoQuadro.push(fn); }
  /** Integra a física em passos fixos de h segundos: fn(h). Use isto em vez do dt do quadro. */
  fisica(h, fn) {
    let resto = 0;
    this.quadro((_, dt) => { for (resto += dt; resto >= h; resto -= h) fn(h); });
  }
  avancar(dt) {
    this.tempo += dt;
    for (const fn of this.aoQuadro) fn(this.tempo, dt);
  }
  desenhar() {
    this.orbita.update();
    this.desenhista.render(this.cena, this.camera);
    this.letreiro.render(this.cena, this.camera);
  }
  /** fn() roda agora e sempre que o leitor apertar "Recomeçar". */
  inicio(fn) { this.aoReiniciar.push(fn); fn(); }
  recomecar() { this.tempo = 0; for (const fn of this.aoReiniciar) fn(); this.avancar(0); this.desenhar(); }

  // ---- desenho ----
  adicionar(...objetos) { this.cena.add(...objetos); return objetos[0]; }
  material(cor, extra = {}) { return new THREE.MeshStandardMaterial({ color: cor, roughness: 0.55, metalness: 0.1, ...extra }); }
  malha(geometria, cor, extra) { return this.adicionar(new THREE.Mesh(geometria, this.material(cor, extra))); }
  bola(raio, cor) { return this.malha(new THREE.SphereGeometry(raio, 32, 20), cor); }
  caixote(x, y, z, cor) { return this.malha(new THREE.BoxGeometry(x, y, z), cor); }
  /** Cilindro com o eixo em y: é o eixo de uma roda que anda em x. */
  roda(raio, largura, cor) { return this.malha(new THREE.CylinderGeometry(raio, raio, largura, 48), cor); }
  /** Chão quadriculado em z = 0, que some com a distância ao centro. Uma linha a cada tamanho/divisoes metros. */
  piso(tamanho = 10, divisoes = 20) {
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(tamanho, tamanho), new THREE.ShaderMaterial({
      ...PISO, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      uniforms: { raio: { value: tamanho / 2 }, lado: { value: tamanho / divisoes }, fundo: { value: new THREE.Color(COR.chao) }, risco: { value: new THREE.Color(COR.risco) } },
    }));
    piso.renderOrder = -1;
    return this.adicionar(piso);
  }
  /** Linha grossa. Troque os pontos com linha.pontos([[x,y,z], ...]). */
  linha(pontos = [], cor = COR.turquesa, largura = 3, { tracejada = false } = {}) {
    const material = new LineMaterial({ color: cor, linewidth: largura, dashed: tracejada, dashSize: 0.12, gapSize: 0.08 });
    const linha = new Line2(new LineGeometry(), material);
    linha.frustumCulled = false;
    linha.pontos = (ps) => {
      linha.visible = ps.length > 1;
      if (!linha.visible) return;
      linha.geometry.dispose();
      linha.geometry = new LineGeometry();
      linha.geometry.setPositions(ps.flatMap((p) => (p.isVector3 ? p.toArray() : p)));
      if (tracejada) linha.computeLineDistances();
    };
    linha.pontos(pontos);
    return this.adicionar(linha);
  }
  /** Seta de `de` até `ate`. Atualize com seta.mover(de, ate). */
  seta(de, ate, cor = COR.laranja, espessura = 0.03) {
    const grupo = new THREE.Group();
    const haste = new THREE.Mesh(new THREE.CylinderGeometry(espessura, espessura, 1, 12), this.material(cor));
    const ponta = new THREE.Mesh(new THREE.ConeGeometry(espessura * 2.8, espessura * 7, 20), this.material(cor));
    grupo.add(haste, ponta);
    const cima = new THREE.Vector3(0, 1, 0);
    grupo.mover = (a, b) => {
      const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), n = d.length();
      grupo.visible = n > 1e-6;
      if (!grupo.visible) return;
      const bico = Math.min(espessura * 7, n * 0.6);
      grupo.position.copy(A);
      grupo.quaternion.setFromUnitVectors(cima, d.normalize());
      haste.scale.y = Math.max(n - bico, 1e-6); haste.position.y = haste.scale.y / 2;
      ponta.scale.setScalar(bico / (espessura * 7)); ponta.position.y = n - bico / 2;
    };
    grupo.mover(de, ate);
    return this.adicionar(grupo);
  }
  eixos(tamanho = 1, nomes = ['x', 'y', 'z'], espessura = 0.015) {
    [COR.vermelho, COR.turquesa, COR.azul].forEach((cor, i) => {
      if (!nomes[i]) return;
      const fim = [0, 0, 0]; fim[i] = tamanho;
      this.seta([0, 0, 0], fim, cor, espessura);
      fim[i] = tamanho * 1.1; this.rotulo(nomes[i], fim);
    });
  }
  /** Texto preso a um ponto. Mude com r.texto('...') e r.position.set(x, y, z). */
  rotulo(texto, posicao = [0, 0, 0], cor) {
    const el = document.createElement('span');
    el.className = 'cena-rotulo'; el.textContent = texto;
    if (cor !== undefined) el.style.color = `#${new THREE.Color(cor).getHexString()}`;
    const objeto = new CSS2DObject(el);
    objeto.position.set(...posicao);
    objeto.texto = (t) => { el.textContent = t; };
    return this.adicionar(objeto);
  }

  // ---- painel ----
  /** Bloco com título no painel. Os controles criados depois dele entram no bloco. */
  grupo(titulo) {
    this.raiz ??= this.painel;
    this.painel = document.createElement('fieldset');
    this.painel.className = 'cena-grupo';
    this.painel.innerHTML = '<legend></legend>';
    this.painel.firstChild.textContent = titulo;
    this.raiz.append(this.painel);
    return this.painel;
  }
  /** Depois de um controle mudar com a cena pausada, desenha o quadro novo. */
  repintar() { if (!this.tocando) { this.avancar(0); this.desenhar(); } }
  /**
   * Controle deslizante. Devolve um objeto com .valor sempre atual e .definir(v).
   * .ajustar({ rotulo, min, max, passo, valor, unidade }) o reaproveita para outra grandeza; .mostrar(false) o esconde.
   */
  faixa(rotulo, { min, max, passo = (max - min) / 100, valor = min, unidade = '', casas, aoMudar } = {}) {
    const contar = (h) => casas ?? Math.max(0, Math.min(4, -Math.floor(Math.log10(h) + 1e-9)));
    let digitos = contar(passo);
    const el = document.createElement('label');
    el.className = 'cena-faixa';
    el.innerHTML = '<span></span><output></output><input type="range">';
    const [nome, saida, entrada] = el.children;
    nome.textContent = rotulo;
    Object.assign(entrada, { min, max, step: passo, value: valor });
    const controle = {
      valor, definir: (v) => { entrada.value = v; ler(); }, mostrar: (sim) => { el.hidden = !sim; },
      ajustar: (novo) => { nome.textContent = novo.rotulo; unidade = novo.unidade; digitos = contar(novo.passo); Object.assign(entrada, { min: novo.min, max: novo.max, step: novo.passo, value: novo.valor }); ler(); },
    };
    const ler = () => {
      controle.valor = Number(entrada.value);
      saida.textContent = `${br(controle.valor, digitos)}${unidade && !unidade.startsWith('°') ? ' ' : ''}${unidade}`;
      entrada.setAttribute('aria-valuetext', saida.textContent);
    };
    ler();
    entrada.addEventListener('input', () => { ler(); aoMudar?.(controle.valor); this.repintar(); });
    this.painel.append(el);
    return controle;
  }
  /** aperta(botao) roda no clique. Mude o texto com botao.textContent. `em` põe o botão em outra caixa. */
  botao(texto, aperta, { destaque = false, em = this.painel } = {}) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = texto; b.className = destaque ? 'cena-botao destaque' : 'cena-botao';
    b.addEventListener('click', () => { aperta(b); this.repintar(); });
    em.append(b);
    return b;
  }
  /** Lista de opções [[valor, nome], ...]. Devolve { valor, definir(v), trocar(opcoes, v) }. */
  escolha(rotulo, opcoes, { valor = opcoes[0][0], aoMudar } = {}) {
    const el = document.createElement('label');
    el.className = 'cena-escolha';
    el.innerHTML = '<span></span><select></select>';
    const [nome, lista] = el.children;
    nome.textContent = rotulo;
    const controle = {
      valor, definir: (v) => { controle.valor = lista.value = v; },
      trocar: (novas, v) => { lista.replaceChildren(...novas.map(([chave, texto]) => new Option(texto, chave))); controle.definir(v); },
    };
    controle.trocar(opcoes, valor);
    lista.addEventListener('change', () => { controle.valor = lista.value; aoMudar?.(controle.valor); this.repintar(); });
    this.painel.append(el);
    return controle;
  }
  /** Matriz no painel: const mostrar = p.matriz('T'); mostrar([[1, 0], [0, 1]], { titulo, colunas, linhas }). */
  matriz(rotulo, casas = 2) {
    const el = document.createElement('div');
    el.className = 'cena-matriz';
    el.innerHTML = '<span></span><div tabindex="0" role="region"><table></table></div>';
    const [nome, caixa] = el.children, tabela = caixa.firstChild;
    nome.textContent = rotulo; caixa.setAttribute('aria-label', rotulo);
    this.painel.append(el);
    let antes;
    return (valores, { titulo = rotulo, colunas, linhas } = {}) => {
      const cabeca = colunas ? `<tr>${linhas ? '<th></th>' : ''}${colunas.map((c) => `<th>${c}</th>`).join('')}</tr>` : '';
      const html = cabeca + valores.map((l, i) => `<tr>${linhas ? `<th>${linhas[i]}</th>` : ''}${l.map((v) => `<td>${br(v, casas)}</td>`).join('')}</tr>`).join('');
      nome.textContent = titulo;
      if (html !== antes) tabela.innerHTML = antes = html;
    };
  }
  /** Número ao vivo no painel: const mostrar = p.leitura('Erro'); mostrar('3,2 mm'). */
  leitura(rotulo) {
    const el = document.createElement('span');
    el.className = 'cena-leitura';
    el.innerHTML = '<span></span><strong></strong>';
    el.children[0].textContent = rotulo;
    this.painel.append(el);
    let antes;
    return (texto) => { if (texto !== antes) el.children[1].textContent = antes = texto; };
  }

  destruir() {
    this.medidor.disconnect(); this.orbita.dispose();
    this.limpezas.forEach((fn) => fn());
    this.cena.traverse((o) => { o.geometry?.dispose(); [o.material].flat().forEach((m) => m?.dispose?.()); });
    this.desenhista.dispose(); this.desenhista.forceContextLoss();
    this.caixa.replaceChildren(); (this.raiz ?? this.painel).replaceChildren();
  }
}

/** Número no formato brasileiro. */
export const br = (n, casas = 2) => (Object.is(Math.round(n * 10 ** casas), -0) ? 0 : n).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }).replace('-', '−');
export const limitar = (v, a, b) => Math.min(b, Math.max(a, v));
/** Um passo de RK4 para estados em vetor simples: x' = f(x). */
export function rk4(f, x, h) {
  const soma = (a, b, k) => a.map((v, i) => v + k * b[i]);
  const k1 = f(x), k2 = f(soma(x, k1, h / 2)), k3 = f(soma(x, k2, h / 2)), k4 = f(soma(x, k3, h));
  return x.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
}
