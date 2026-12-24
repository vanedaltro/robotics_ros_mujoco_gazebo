// Peças das placas: tudo em milímetros divididos por 10, com a placa deitada em z = 0.

/** Placa com o módulo, a antena, o conector USB e as duas fileiras de pinos. Devolve o grupo. */
export function montarPlaca(p, { c, l, modulo = [18, 25.5], usb = true, camera = false, fileira = 0, cor = 0x1c5a55 }) {
  const { COR, THREE } = p, g = p.adicionar(new THREE.Group()), u = (v) => v / 10;
  const peca = (x, y, z, w, d, h, tinta) => { const m = p.caixote(u(w), u(d), u(h), tinta); m.position.set(u(x), u(y), u(z + h / 2)); g.add(m); return m; };
  const base = peca(0, 0, 0, c, l, 1.6, cor), [ml, mc] = modulo, xm = -c / 2 + mc / 2;
  peca(xm + 2.6, 0, 1.6, mc - 6.5, ml - 1.5, 2.6, 0xb9c4c6); peca(-c / 2 + 2.2, 0, 1.6, 4, ml - 2, 0.5, COR.amarelo);
  if (usb) peca(c / 2 - 3, 0, 1.6, 7.5, 8.5, 3, 0x8d999d);
  if (camera) { peca(c / 2 - 11, 0, 1.6, 9, 9, 4.5, 0x20292e); const o = p.bola(u(3), COR.azul); o.position.set(u(c / 2 - 11), 0, u(6)); g.add(o); }
  const x0 = -((fileira - 1) * 2.54) / 2, pinos = [];
  for (const lado of [1, -1]) for (let i = 0; i < fileira; i++) pinos.push(peca(x0 + i * 2.54, lado * (l / 2 - 1.4), 1.6, 1.5, 1.5, 1.4, COR.apagado));
  return { grupo: g, base, pinos, x0 };
}
