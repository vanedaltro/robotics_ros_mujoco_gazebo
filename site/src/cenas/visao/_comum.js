// Contas da câmera, com os números do capítulo 11.1. Referencial da câmera: X para a direita, Y para baixo, Z para a frente.

export const F = 600, CX = 320, CY = 240, LARGURA = 640, ALTURA = 480;

/** Ponto no referencial da câmera, em metros → pixel. */
export const projetar = ([X, Y, Z], f = F) => [(f * X) / Z + CX, (f * Y) / Z + CY];
/** Pixel → direção do raio, com Z = 1. */
export const raio = (u, v, f = F) => [(u - CX) / f, (v - CY) / f, 1];
/** Os quatro cantos da imagem, fechando a volta. */
export const CANTOS = [[0, 0], [LARGURA, 0], [LARGURA, ALTURA], [0, ALTURA], [0, 0]];
