// Rede neural pequena com retropropagação e Adam escritos à mão, para treinar ao vivo nas cenas de DQN, PPO e SAC.

export class Adam {
  constructor(n, passo) { Object.assign(this, { passo, m: new Float64Array(n), v: new Float64Array(n), t: 0 }); }
  aplicar(pesos, g) {
    const { m, v } = this, k = ++this.t, ajuste = (this.passo * Math.sqrt(1 - 0.999 ** k)) / (1 - 0.9 ** k);
    for (let i = 0; i < pesos.length; i++) {
      m[i] += 0.1 * (g[i] - m[i]); v[i] += 0.001 * (g[i] * g[i] - v[i]);
      pesos[i] -= (ajuste * m[i]) / (Math.sqrt(v[i]) + 1e-8);
      g[i] = 0;
    }
  }
}

const ATIVACAO = {
  relu: { f: (x) => (x > 0 ? x : 0), d: (y) => (y > 0 ? 1 : 0) },
  tanh: { f: Math.tanh, d: (y) => 1 - y * y }, // derivada escrita com a própria saída
};

export class Rede {
  /** camadas = [2, 64, 64, 5]. Sorteio inicial igual ao do PyTorch: uniforme em ±1/√entradas. */
  constructor(camadas, s, { passo = 1e-3, ativacao = 'relu', ultima = 1 } = {}) {
    this.camadas = camadas; this.ativacao = ATIVACAO[ativacao];
    this.saidas = camadas.map((n) => new Float64Array(n));
    this.inicio = []; let total = 0;
    for (let c = 1; c < camadas.length; c++) { this.inicio.push(total); total += (camadas[c - 1] + 1) * camadas[c]; }
    const escala = (i) => (i >= this.inicio.at(-1) ? ultima : 1);
    const largura = (i) => camadas[this.inicio.findLastIndex((k) => k <= i)];
    this.pesos = Float64Array.from({ length: total }, (_, i) => (escala(i) * s.uniforme(-1, 1)) / Math.sqrt(largura(i)));
    this.g = new Float64Array(total); this.adam = new Adam(total, passo);
  }
  /** Devolve o vetor de saída, que é reaproveitado na próxima chamada. */
  frente(x) {
    const { camadas, saidas, pesos } = this, fim = camadas.length - 1;
    saidas[0].set(x);
    for (let c = 1; c <= fim; c++) {
      const e = saidas[c - 1], y = saidas[c], n = e.length; let k = this.inicio[c - 1];
      for (let j = 0; j < y.length; j++) {
        let soma = pesos[k + n];
        for (let i = 0; i < n; i++) soma += pesos[k + i] * e[i];
        y[j] = c < fim ? this.ativacao.f(soma) : soma; k += n + 1;
      }
    }
    return saidas[fim];
  }
  /** Derivada da perda na saída → soma nos pesos (se `guardar`) e devolve a derivada na entrada. */
  tras(d, guardar = true) {
    const { camadas, saidas, pesos, g } = this;
    for (let c = camadas.length - 1; c > 0; c--) {
      const e = saidas[c - 1], n = e.length, volta = new Float64Array(n); let k = this.inicio[c - 1];
      for (let j = 0; j < d.length; j++, k += n + 1) {
        if (!d[j]) continue;
        for (let i = 0; i < n; i++) { volta[i] += d[j] * pesos[k + i]; if (guardar) g[k + i] += d[j] * e[i]; }
        if (guardar) g[k + n] += d[j];
      }
      if (c > 1) for (let i = 0; i < n; i++) volta[i] *= this.ativacao.d(e[i]);
      d = volta;
    }
    return d;
  }
  aprender() { this.adam.aplicar(this.pesos, this.g); }
  /** Anda uma fração do caminho até a outra rede; com 1, copia. */
  aproximar(outra, fracao = 1) { for (let i = 0; i < this.pesos.length; i++) this.pesos[i] += fracao * (outra.pesos[i] - this.pesos[i]); }
}

/** Repete fn por no máximo `ms` neste quadro, enquanto ela devolver true. Aparelho lento treina devagar, mas não trava. */
export function trabalhar(ms, fn) { const t0 = performance.now(); while (fn() && performance.now() - t0 < ms); }

/** Bolinhas que mudam de lugar todas juntas: .mostrar([[x, y, z], ...]). */
export function nuvem(p, maximo, cor, raio = 0.035) {
  const { THREE } = p, M = new THREE.Matrix4();
  const malha = p.adicionar(new THREE.InstancedMesh(new THREE.SphereGeometry(raio, 10, 8), new THREE.MeshBasicMaterial({ color: cor }), maximo));
  malha.frustumCulled = false; malha.count = 0;
  malha.mostrar = (pontos) => { malha.count = Math.min(maximo, pontos.length); for (let i = 0; i < malha.count; i++) malha.setMatrixAt(i, M.makeTranslation(...pontos[i])); malha.instanceMatrix.needsUpdate = true; };
  return malha;
}
