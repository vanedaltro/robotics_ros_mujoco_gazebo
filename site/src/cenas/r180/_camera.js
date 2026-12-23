/** Piso sem fim e câmera que acompanha o robô sem pressa. Devolve seguir(x, dt) e seguir.voltar(). */
export function acompanhar(p, { tamanho = 3, divisoes = 60, rapidez = 5 } = {}) {
  const piso = p.piso(tamanho, divisoes), lado = tamanho / divisoes;
  let camera = 0;
  const andar = (passo) => {
    camera += passo; p.camera.position.x += passo; p.orbita.target.x += passo;
    piso.position.x = Math.round(camera / lado) * lado;
  };
  const seguir = (x, dt) => andar((x - camera) * Math.min(1, rapidez * dt));
  seguir.voltar = () => andar(-camera);
  return seguir;
}
/** Põe o CAD na posição do modelo planar. */
export function posar({ robo, corpo, rodas }, modelo) {
  robo.position.x = modelo.x;
  corpo.rotation.y = modelo.pitch;
  rodas.forEach((roda) => { roda.rotation.y = modelo.giro; });
}
