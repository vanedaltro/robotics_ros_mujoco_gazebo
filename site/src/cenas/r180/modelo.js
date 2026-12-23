import { limitar } from '../palco.js';

// Modelo plano e ganhos dos capítulos 7.2 a 7.4.
const m = 0.29332, M = 0.02268, r = 0.03, l = 0.081759, I = 4.70073e-4, b = 1e-5, g = 9.81;
export const FISICA = { m, M, r, l, I, b, g };
export const EQUILIBRIO = (1.376 * Math.PI) / 180;
export const GANHOS = { Kp: 0.161032, Kd: 0.0059905, Kv: 0.2037, Ki: 0.1132 };
const TOMBO = (75 * Math.PI) / 180, TETO = (3 * Math.PI) / 180;

/** Resolve o sistema 2x2 do corpo e da base para as forças generalizadas [fx, fphi]. */
export function resolver(phi, fx, fphi, rampa = 0) {
  const A = m + 1.5 * M, B = m * l * Math.cos(phi + rampa), D = I + m * l * l, det = A * D - B * B;
  return [(D * fx - B * fphi) / det, (A * fphi - B * fx) / det];
}

export class R180 {
  /**
   * Extras, todos desligados por padrão: `atraso` em ms entre decidir e agir, `filtro` de 10 ms no giroscópio,
   * `rampa` em rad (x passa a correr ao longo do piso) e `lei(modelo)`, que troca a cascata por outro controle a 250 Hz.
   */
  constructor(extras = {}) {
    this.controle = { ...GANHOS }; this.ligado = true;
    Object.assign(this, { atraso: 0, filtro: false, rampa: 0, lei: null }, extras);
    this.zerar();
  }
  zerar(pitch = 0) {
    Object.assign(this, { x: 0, v: 0, w: 0, phi: (pitch * Math.PI) / 180 - EQUILIBRIO, giro: 0, soma: 0, referencia: 0, torque: 0, pedido: 0, fila: [], taxa: 0, alvo: 0, k: 0, caido: false });
  }
  get pitch() { return this.phi + EQUILIBRIO; }
  /** Empurrão horizontal rápido: impulso em N·s, aplicado `altura` metros acima do eixo. */
  empurrar(impulso, altura = 0.09) {
    const [dv, dw] = resolver(this.phi, impulso, impulso * altura * Math.cos(this.phi));
    this.v += dv; this.w += dw;
  }
  /** Um passo de 1 ms. A velocidade é controlada a 50 Hz e o pitch, a 250 Hz. */
  passo() {
    const h = 0.001;
    if (this.caido) { this.v *= 0.99; this.x += this.v * h; return; }
    if (!this.ligado) { this.torque = this.pedido = 0; this.fila.length = 0; }
    else {
      const { Kp, Kd, Kv, Ki } = this.controle;
      if (this.k % 20 === 0) {
        const erro = this.alvo - this.v, nova = this.soma + Ki * erro * 0.02, pedido = Kv * erro + nova;
        if (Math.abs(pedido) < TETO || pedido * erro < 0) this.soma = nova;
        this.referencia = limitar(Kv * erro + this.soma, -TETO, TETO);
      }
      if (this.k % 4 === 0) {
        this.taxa = this.filtro ? this.taxa + (1 - Math.exp(-0.4)) * (this.w - this.taxa) : this.w;
        this.pedido = limitar(this.lei ? this.lei(this) : Kp * (this.phi - this.referencia) + Kd * this.taxa, -0.025, 0.025);
      }
      this.fila.push(this.pedido);
      while (this.fila.length > this.atraso + 1) this.fila.shift();
      this.torque = this.fila.length > this.atraso ? this.fila[0] : 0;
    }
    this.k++;
    const T = 2 * (this.torque - b * (this.v / r - this.w));
    const [a, alfa] = resolver(this.phi, T / r + m * l * Math.sin(this.phi + this.rampa) * this.w ** 2 - (m + M) * g * Math.sin(this.rampa), m * g * l * Math.sin(this.phi) - T, this.rampa);
    this.v += a * h; this.w += alfa * h; this.x += this.v * h; this.phi += this.w * h; this.giro += (this.v / r) * h;
    if (Math.abs(this.phi) > TOMBO) { this.caido = true; this.phi = Math.sign(this.phi) * TOMBO; this.w = 0; }
  }
}
