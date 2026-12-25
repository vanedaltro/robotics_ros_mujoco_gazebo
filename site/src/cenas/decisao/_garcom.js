// O mundo do robô garçom, usado pelos capítulos 9.5 e 9.6. A decisão fica nas cenas; aqui, só o que acontece.

/** Largura da cena: o mapa e o quadro esticam juntos na horizontal. */
export const E = 1.27;
const BASE = [-1.95 * E, 0.75], SALA = [-0.75 * E, 1.95], COZINHA = [1.75 * E, 1.3], PORTA = [0.75 * E, 1.3];
export const LUGARES = { base: BASE, sala: SALA, cozinha: COZINHA };
const VEL = 1.2, GASTO = 2.2, CARGA = 28, BAIXA = 25, CHEIA = 90; // unidades/s, % por s, limites em %

export class Mundo {
  constructor() { this.zerar(); }
  zerar() { Object.assign(this, { x: BASE[0], y: BASE[1], rumo: 0, bateria: 80, copo: false, caido: null, porta: true, entregas: 0, vento: 0, relogio: 0, precisa: false, freio: true }); }
  /** Chamar uma vez por passo, antes da decisão. Bateria com histerese: baixa em 25%, liberada em 90%. */
  sentir(h) { this.h = h; this.freio = true; if (this.bateria < BAIXA) this.precisa = true; if (this.bateria > CHEIA) this.precisa = false; }
  perto(l) { return Math.hypot(this.x - LUGARES[l][0], this.y - LUGARES[l][1]) < 0.02; }
  /** Cada ação responde 'sim', 'nao' ou 'fazendo'. */
  ir(l) {
    if (this.perto(l)) return 'sim';
    const dentro = this.x > PORTA[0], atravessa = dentro !== LUGARES[l][0] > PORTA[0], alvo = atravessa ? [PORTA[0] + (dentro ? -0.02 : 0.02), PORTA[1]] : LUGARES[l];
    const dx = alvo[0] - this.x, dy = alvo[1] - this.y, d = Math.hypot(dx, dy); this.rumo = Math.atan2(dy, dx);
    if (atravessa && !this.porta && d < 0.36) return 'nao';
    const passo = Math.min(d, VEL * this.h); this.x += (dx / d) * passo; this.y += (dy / d) * passo; this.bateria = Math.max(3, this.bateria - GASTO * this.h); this.freio = false; return 'fazendo';
  }
  demora(s) { this.relogio += this.h; if (this.relogio < s) return 'fazendo'; this.relogio = 0; return 'sim'; }
  pegar() { const r = this.demora(1); if (r === 'sim') { this.copo = true; this.caido = null; } return r; }
  entregar() { const r = this.demora(1); if (r === 'sim') { this[this.copo ? 'entregas' : 'vento']++; this.copo = false; } return r; }
  carregar() { this.bateria = Math.min(100, this.bateria + CARGA * this.h); return this.bateria > CHEIA ? 'sim' : 'fazendo'; }
  derrubar() { if (this.copo) { this.copo = false; this.caido = [this.x, this.y]; } }
}

/** Desenha o mundo na metade de cima da cena e devolve desenhar(). */
export function montar(p, m) {
  const { COR, THREE } = p, lugar = (x, y, cor) => { const c = p.caixote(0.5, 0.34, 0.16, cor); c.position.set(x, y, 0.08); return c; };
  const chao = p.caixote(4.7 * E, 2.0, 0.03, COR.chao); chao.position.set(0, 1.35, -0.02);
  lugar(BASE[0] - 0.02, BASE[1] - 0.24, COR.risco).scale.set(0.9, 0.3, 1); lugar(SALA[0], SALA[1] + 0.27, COR.azul).scale.set(1.5, 0.7, 1); lugar(COZINHA[0] + 0.38, COZINHA[1], COR.amarelo).scale.set(0.6, 2.2, 1);
  [[1.62, 2.35], [0.35, 0.98]].forEach(([a, b]) => { const w = p.caixote(0.07, b - a, 0.4, COR.risco); w.position.set(PORTA[0], (a + b) / 2, 0.2); });
  const porta = p.caixote(0.06, 0.62, 0.36, COR.vermelho); porta.position.set(PORTA[0], PORTA[1], 0.18);
  p.rotulo('base', [BASE[0], BASE[1] - 0.24, 0.35]); p.rotulo('sala', [SALA[0], SALA[1] + 0.27, 0.25]); p.rotulo('cozinha', [COZINHA[0] + 0.1, COZINHA[1] + 0.62, 0.2]);
  const copo = () => { const c = p.roda(0.055, 0.14, COR.claro); c.rotation.x = Math.PI / 2; return c; }, naMesa = copo(), naMao = copo(), noChao = copo(); naMesa.position.set(COZINHA[0] + 0.36, COZINHA[1], 0.24); noChao.rotation.set(0, 0, 0.7);
  const robo = p.adicionar(new THREE.Group()), corpo = p.roda(0.17, 0.2, COR.turquesa), cabeca = p.roda(0.1, 0.08, COR.claro), garra = p.caixote(0.16, 0.06, 0.04, COR.claro), luz = p.bola(0.05, COR.risco);
  corpo.rotation.x = cabeca.rotation.x = Math.PI / 2; corpo.position.z = 0.13; cabeca.position.z = 0.27; garra.position.set(0.22, 0, 0.2); luz.position.z = 0.35; naMao.position.set(0.3, 0, 0.29); robo.add(corpo, cabeca, garra, luz, naMao);
  const X = -2.3 * E, carga = p.linha([], COR.turquesa, 6); p.linha([[X, 0.42, 0.02], [X + 1, 0.42, 0.02]], COR.risco, 6);
  return (ajuda) => {
    robo.position.set(m.x, m.y, 0); robo.rotation.z = m.rumo; naMao.visible = m.copo; noChao.visible = !!m.caido; if (m.caido) noChao.position.set(m.caido[0], m.caido[1] - 0.05, 0.06); porta.visible = !m.porta;
    luz.material.color.set(ajuda ? COR.vermelho : COR.risco); carga.material.color.set(m.precisa ? COR.vermelho : COR.turquesa); carga.pontos([[X, 0.42, 0.03], [X + 0.01 * m.bateria, 0.42, 0.03]]);
  };
}

/** Placas e fios do quadro de baixo. placa(texto, x, y, largura) → pintar(cor ou null). */
export function quadro(p) {
  const { COR, THREE } = p;
  return {
    fio: (a, b) => p.linha([[a[0] * E, a[1], 0], [b[0] * E, b[1], 0]], COR.risco, 1.5),
    placa: (texto, x, y, l = 0.95, a = 0.3) => { const c = p.caixote(l * E, a, 0.07, COR.risco); c.position.set(x * E, y, 0.03); const r = p.rotulo(texto, [x * E, y, 0.08]); Object.assign(r.element.style, { background: 'none', fontSize: 'clamp(10.5px, 2.75vw, 13px)' }); const apagada = new THREE.Color(COR.risco).multiplyScalar(0.55); return (cor) => { c.material.color.set(cor ?? apagada); r.element.style.color = cor ? '#10181d' : ''; }; },
  };
}
