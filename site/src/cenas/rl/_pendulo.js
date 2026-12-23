// O pendulo.py do capítulo 8.1: φ em rad, taxa em rad/s, uma decisão a cada 20 ms.
export const DT = 0.02, PASSOS = 200, QUEDA = 0.5, ESCALA = [0.2, 1], LQR = [2.85, 1.38];
const cortar = (a) => Math.min(1, Math.max(-1, a));

export const comando = (g, [phi, w]) => (g[0] * phi) / ESCALA[0] + (g[1] * w) / ESCALA[1];
export function avancar([phi, w], acao) {
  const taxa = w + DT * (30 * Math.sin(phi) - 12 * cortar(acao));
  return [phi + DT * taxa, taxa];
}
export function recompensa([phi], acao) { return 1 - 0.8 * Math.min((phi / 0.2) ** 2, 1) - 0.1 * cortar(acao) ** 2; }
export const partida = (s) => [s.uniforme(-0.15, 0.15), s.uniforme(-0.3, 0.3)];
export const caiu = ([phi]) => Math.abs(phi) > QUEDA;

/** Nota média de um par de ganhos, com o comando chegando `atraso` decisões depois. */
export function testar(ganhos, s, quantos, atraso = 0) {
  let total = 0, emPe = 0;
  for (let n = 0; n < quantos; n++) {
    let x = partida(s), k = 0; const fila = new Array(atraso).fill(0);
    for (; k < PASSOS; k++) {
      fila.push(comando(ganhos, x));
      const a = fila.shift();
      total += recompensa(x, a); x = avancar(x, a);
      if (caiu(x)) { total -= 10; break; }
    }
    emPe += k === PASSOS;
  }
  return { nota: total / quantos, emPe: emPe / quantos };
}

/** Pêndulo desenhado: base, haste e massa. grupo.inclinar(phi) gira em torno do pé. */
export function desenharPendulo(p, cor, escala = 1) {
  const { THREE, COR } = p, grupo = p.adicionar(new THREE.Group()), braco = new THREE.Group();
  const base = p.caixote(0.34 * escala, 0.24 * escala, 0.12 * escala, 0x39464d); base.position.z = 0.06 * escala;
  const haste = p.caixote(0.045 * escala, 0.045 * escala, 0.9 * escala, COR.claro); haste.position.z = 0.45 * escala;
  const massa = p.bola(0.12 * escala, cor); massa.position.z = 0.95 * escala;
  braco.position.z = 0.12 * escala; braco.add(haste, massa); grupo.add(base, braco);
  grupo.inclinar = (phi) => { braco.rotation.y = phi; };
  grupo.pintar = (c) => massa.material.color.setHex(c);
  return grupo;
}
