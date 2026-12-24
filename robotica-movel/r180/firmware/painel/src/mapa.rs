//! O parque visto de cima. Para cima no mapa é para onde o robô começa olhando.
//!
//! Cada letra vira dois pontos coloridos, um em cima do outro, com o bloco `▀`: a cor da letra e a do fundo.

use std::collections::VecDeque;

use crate::estado::{Estado, Obstaculo};
use termite::{Color, DrawText, Style};

pub const LINHAS: usize = 20;
pub const COLUNAS: usize = 37;
/// Os limites do parque em m, de sim/parque.py.
const X: [f64; 2] = [-2.5, 3.0];
const Y: [f64; 2] = [-2.5, 2.5];
/// Pontos guardados no rastro.
const RASTRO: usize = 400;
/// Só guarda um ponto novo depois de andar isto, em m.
const PASSO: f64 = 0.05;

const PISO: [u8; 3] = [24, 34, 54];
const TRACO: Color = Color::Rgb(230, 238, 251);
const ROBO: Color = Color::Rgb(255, 255, 255);
const CAIDO: Color = Color::Rgb(255, 96, 96);

#[derive(Default)]
pub struct Rastro {
    pontos: VecDeque<[f64; 2]>,
    ensaio: u32,
}

impl Rastro {
    /// Guarda onde o robô passou. Uma tentativa nova começa um rastro novo.
    pub fn anda(&mut self, e: &Estado) {
        if e.ensaio != self.ensaio {
            self.pontos.clear();
            self.ensaio = e.ensaio;
        }
        let aqui = [e.pose[0], e.pose[1]];
        let longe = |p: &[f64; 2]| (p[0] - aqui[0]).hypot(p[1] - aqui[1]) > PASSO;
        if self.pontos.back().is_none_or(longe) {
            self.pontos.push_back(aqui);
        }
        if self.pontos.len() > RASTRO {
            self.pontos.pop_front();
        }
    }
}

/// Coluna e linha de um ponto do chão. Fora do parque, fica na borda.
fn lugar(x: f64, y: f64) -> (usize, usize) {
    let fracao = |valor: f64, de: f64, ate: f64| ((valor - de) / (ate - de)).clamp(0.0, 0.999_999);
    let coluna = fracao(y, Y[1], Y[0]) * COLUNAS as f64;
    let linha = fracao(x, X[1], X[0]) * LINHAS as f64;
    (coluna as usize, linha as usize)
}

/// A cor do chão em um dos pontos do mapa, que tem duas linhas de pontos por letra.
fn chao(mapa: &[Obstaculo], coluna: usize, ponto: usize) -> Color {
    let x = X[1] - (ponto as f64 + 0.5) * (X[1] - X[0]) / (2 * LINHAS) as f64;
    let y = Y[1] - (coluna as f64 + 0.5) * (Y[1] - Y[0]) / COLUNAS as f64;
    // Meia altura de ponto a mais, para as lombadas de 8 cm não sumirem
    let folga = (X[1] - X[0]) / (4 * LINHAS) as f64;
    let dentro = |o: &&Obstaculo| (o.x[0] - folga..o.x[1] + folga).contains(&x) && (o.y[0]..o.y[1]).contains(&y);
    let [r, g, b] = mapa.iter().find(dentro).map_or(PISO, |o| o.cor);
    Color::Rgb(r, g, b)
}

/// A seta que aponta para onde o robô olha. Rumo zero é para cima e cresce para a esquerda.
pub fn seta(rumo: f64) -> &'static str {
    const SETAS: [&str; 8] = ["↑", "↖", "←", "↙", "↓", "↘", "→", "↗"];
    let oitavos = (rumo / std::f64::consts::FRAC_PI_4).round() as i64;
    SETAS[oitavos.rem_euclid(8) as usize]
}

pub fn desenha(e: &Estado, rastro: &Rastro) -> Vec<DrawText> {
    let letra = |(coluna, linha): (usize, usize), texto: &str, frente: Color, fundo: Color| DrawText {
        x: coluna as i16,
        y: linha as i16,
        text: texto.into(),
        style: Style::new().with_foreground(frente).with_background(fundo),
    };
    let mut tudo = Vec::with_capacity(LINHAS * COLUNAS + rastro.pontos.len() + 1);
    for linha in 0..LINHAS {
        for coluna in 0..COLUNAS {
            let (cima, baixo) = (chao(&e.mapa, coluna, 2 * linha), chao(&e.mapa, coluna, 2 * linha + 1));
            tudo.push(letra((coluna, linha), "▀", cima, baixo));
        }
    }
    let sobre = |x: f64, y: f64, texto: &str, cor: Color| {
        let (coluna, linha) = lugar(x, y);
        letra((coluna, linha), texto, cor, chao(&e.mapa, coluna, 2 * linha))
    };
    tudo.extend(rastro.pontos.iter().map(|p| sobre(p[0], p[1], "·", TRACO)));
    let (texto, cor) = if e.caiu { ("✖", CAIDO) } else { (seta(e.pose[2]), ROBO) };
    tudo.push(sobre(e.pose[0], e.pose[1], texto, cor));
    tudo
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::estado::EXEMPLO;
    use std::f64::consts::PI;

    fn exemplo() -> Estado {
        serde_json::from_str(EXEMPLO).expect("o exemplo é um JSON válido")
    }

    #[test]
    fn a_frente_do_robo_fica_para_cima_e_a_esquerda_para_a_esquerda() {
        let (coluna, linha) = lugar(0.0, 0.0);
        assert!(lugar(1.0, 0.0).1 < linha);
        assert!(lugar(0.0, 1.0).0 < coluna);
        assert_eq!(lugar(99.0, 99.0), (0, 0));
    }

    #[test]
    fn a_seta_acompanha_o_rumo() {
        assert_eq!([seta(0.0), seta(PI / 2.0), seta(-PI), seta(PI), seta(-PI / 2.0)], ["↑", "←", "↓", "↓", "→"]);
    }

    #[test]
    fn a_rampa_fica_na_frente_da_partida_com_a_cor_dela() {
        let e = exemplo();
        let (coluna, linha) = lugar(1.5, 0.0);
        assert_eq!(chao(&e.mapa, coluna, 2 * linha), Color::Rgb(72, 187, 120));
        let (coluna, linha) = lugar(-1.5, 0.0);
        assert_eq!(chao(&e.mapa, coluna, 2 * linha), Color::Rgb(PISO[0], PISO[1], PISO[2]));
    }

    #[test]
    fn o_rastro_cresce_andando_e_recomeca_a_cada_tentativa() {
        let (mut e, mut rastro) = (exemplo(), Rastro::default());
        for i in 0..10 {
            e.pose[0] = 0.1 * f64::from(i);
            rastro.anda(&e);
            rastro.anda(&e);
        }
        assert_eq!(rastro.pontos.len(), 10);
        e.ensaio += 1;
        rastro.anda(&e);
        assert_eq!(rastro.pontos.len(), 1);
    }
}
