//! A conta de cada controlador por dentro: os neurônios da rede, as parcelas do LQR e os dois laços do PID.

use crate::estado::{Dentro, Estado};
use crate::tela::barra;
use termite::{Color, DrawText, Style};

const TEXTO: Color = Color::Rgb(197, 211, 234);
const FRACO: Color = Color::Rgb(130, 152, 184);
const FORTE: Color = Color::Rgb(103, 232, 192);
const LARANJA: Color = Color::Rgb(255, 201, 120);
const RUIM: Color = Color::Rgb(255, 96, 96);
const FUNDO: [f64; 3] = [16.0, 25.0, 45.0];
const POSITIVO: [f64; 3] = [103.0, 232.0, 192.0];
const NEGATIVO: [f64; 3] = [255.0, 130.0, 70.0];

/// N·m do torque máximo das rodas, para o tamanho das barras.
const TORQUE_MAX: f64 = 0.025;
/// Colunas de pontos de cada desenho. Todos têm 16 linhas de pontos, duas por letra.
const ENTRADA_COLUNAS: usize = 19;
const CAMADA_COLUNAS: usize = 16;
const PONTOS: usize = 16;
const ACOES: [&str; 4] = ["torque comum", "giro", "pernas juntas", "pernas opostas"];

pub fn titulo(e: &Estado) -> String {
    match e.controlador.as_str() {
        "rede" => " Por dentro da rede ".into(),
        "nenhum" => " Por dentro ".into(),
        outro => format!(" Por dentro do {outro} "),
    }
}

fn texto(x: usize, y: usize, texto: impl Into<String>, cor: Color) -> DrawText {
    DrawText { x: x as i16, y: y as i16, text: texto.into(), style: Style::new().with_foreground(cor) }
}

/// Apagado em zero, verde nos positivos e laranja nos negativos.
fn brilho(valor: i8) -> Color {
    let ponta = if valor < 0 { NEGATIVO } else { POSITIVO };
    let quanto = f64::from(valor.unsigned_abs().min(9)) / 9.0;
    let mistura = |i: usize| (FUNDO[i] + quanto * (ponta[i] - FUNDO[i])) as u8;
    Color::Rgb(mistura(0), mistura(1), mistura(2))
}

/// Um ponto por número, linha por linha. O que falta para fechar a última linha fica apagado.
fn pontos(x: usize, y: usize, valores: &[i8], colunas: usize) -> Vec<DrawText> {
    let cor = |linha: usize, coluna: usize| brilho(valores.get(linha * colunas + coluna).copied().unwrap_or(0));
    let letra = |linha: usize, coluna: usize| DrawText {
        x: (x + coluna) as i16,
        y: (y + linha) as i16,
        text: "▀".into(),
        style: Style::new().with_foreground(cor(2 * linha, coluna)).with_background(cor(2 * linha + 1, coluna)),
    };
    (0..PONTOS / 2).flat_map(|linha| (0..colunas).map(move |coluna| (linha, coluna))).map(|(l, c)| letra(l, c)).collect()
}

fn rede(e: &Estado, d: &Dentro) -> Vec<DrawText> {
    let mut tudo = Vec::new();
    let mut x = 0;
    let camadas = d.camadas.iter().map(|camada| ("256 neurônios", camada, CAMADA_COLUNAS));
    for (nome, valores, colunas) in std::iter::once(("296 entradas", &d.entrada, ENTRADA_COLUNAS)).chain(camadas) {
        tudo.push(texto(x, 0, nome, FRACO));
        tudo.extend(pontos(x, 1, valores, colunas));
        tudo.push(texto(x + colunas + 1, 4, "━▶", FRACO));
        x += colunas + 4;
    }
    tudo.push(texto(x, 0, "4 ações", FRACO));
    for (i, (nome, valor)) in ACOES.iter().zip(e.acao).enumerate() {
        tudo.push(texto(x, 1 + 2 * i, format!("{nome:<15}{valor:>+5.2} {}", barra(valor)), LARANJA));
    }
    tudo.push(texto(0, 9, "entradas, de cima para baixo: agora, o último 1 s e o pedido à frente", FRACO));
    tudo.push(texto(0, 10, "verde: positivo  ·  laranja: negativo  ·  apagado: perto de zero", FRACO));
    tudo
}

/// Uma parcela do torque: o que foi medido e quanto torque ele pede.
fn parcela(y: usize, nome: &str, medida: String, torque: f64) -> DrawText {
    texto(0, y, format!("{nome:<22}{medida:>13}  →{:>+7.2} mN·m  {}", 1000.0 * torque, barra(torque / TORQUE_MAX)), TEXTO)
}

fn resultado(y: usize, comum: f64) -> DrawText {
    let torque = comum * TORQUE_MAX;
    texto(0, y, format!("{:<35}  ={:>+7.2} mN·m  {}", "torque comum das rodas", 1000.0 * torque, barra(comum)), FORTE)
}

fn lqr(e: &Estado, c: &[f64; 10]) -> Vec<DrawText> {
    vec![
        texto(0, 0, "cada medida × o seu ganho; o torque é a soma", FRACO),
        parcela(2, "posição", format!("{:+.1} mm", 1000.0 * c[0]), c[5]),
        parcela(3, "velocidade", format!("{:+.3} m/s", c[1]), c[6]),
        parcela(4, "inclinação", format!("{:+.2} °", c[2].to_degrees()), c[7]),
        parcela(5, "giro", format!("{:+.1} °/s", c[3].to_degrees()), c[8]),
        parcela(6, "soma do erro", format!("{:+.1} mm·s", 1000.0 * c[4]), c[9]),
        resultado(8, e.acao[0]),
    ]
}

fn pid(e: &Estado, c: &[f64; 10]) -> Vec<DrawText> {
    let graus = |radianos: f64| format!("{:+.2} °", radianos.to_degrees());
    vec![
        texto(0, 0, "laço de fora, 50 Hz: a posição pede velocidade, e a velocidade pede inclinação", FRACO),
        texto(0, 1, format!("posição {:+.1} mm  →  quer {:+.3} m/s, anda {:+.3} m/s", 1000.0 * c[4], c[0], e.entradas.velocidade), TEXTO),
        texto(0, 2, format!("P {}  +  I {}  →  inclinação pedida {}", graus(c[1]), graus(c[2]), graus(c[3])), LARANJA),
        texto(0, 4, "laço de dentro, 250 Hz: a inclinação pede torque", FRACO),
        parcela(5, "P: falta de inclinação", graus(c[6] - c[3]), c[8]),
        parcela(6, "D: giro", format!("{:+.1} °/s", c[7].to_degrees()), c[9]),
        resultado(8, e.acao[0]),
    ]
}

/// O desenho do controlador no comando, em 102 colunas por 12 linhas.
pub fn desenha(e: &Estado) -> Vec<DrawText> {
    let Some(d) = &e.dentro else {
        return vec![texto(0, 0, "Nenhum controlador decidindo agora.", FRACO)];
    };
    let conta = d.conta.as_slice().try_into();
    let mut tudo = match (e.controlador.as_str(), conta) {
        ("LQR", Ok(conta)) => lqr(e, conta),
        ("PID", Ok(conta)) => pid(e, conta),
        _ => rede(e, d),
    };
    tudo.push(if e.placa == "computador" {
        texto(0, 11, "sem placa: o controlador está rodando no computador", FRACO)
    } else if d.confere {
        texto(0, 11, "✔ calculado por uma cópia no computador, que chegou à mesma ação da placa", FORTE)
    } else {
        texto(0, 11, "✖ a cópia no computador chegou a outra ação: a placa tem outra versão do controlador?", RUIM)
    });
    tudo
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::estado::EXEMPLO;

    fn linhas(e: &Estado) -> String {
        desenha(e).iter().map(|t| t.text.as_str()).collect::<Vec<_>>().join("\n")
    }

    fn exemplo(controlador: &str) -> Estado {
        let mut e: Estado = serde_json::from_str(EXEMPLO).expect("o exemplo é um JSON válido");
        e.controlador = controlador.into();
        e
    }

    #[test]
    fn as_parcelas_do_lqr_aparecem_em_unidades_de_gente() {
        let texto = linhas(&exemplo("LQR"));
        for esperado in ["-14.0 mm", "+3.00 mN·m", "+1.15 °", "+12.00 mN·m", "+12.50 mN·m", "✔"] {
            assert!(texto.contains(esperado), "faltou {esperado:?} em:\n{texto}");
        }
    }

    #[test]
    fn o_pid_mostra_os_dois_lacos() {
        let texto = linhas(&exemplo("PID"));
        assert!(texto.contains("laço de fora") && texto.contains("laço de dentro"));
    }

    #[test]
    fn cada_neuronio_tem_o_seu_ponto() {
        let mut e = exemplo("rede");
        e.dentro = Some(Dentro { confere: false, entrada: vec![0; 296], camadas: vec![vec![0; 256]; 2], conta: vec![] });
        let antes = desenha(&e);
        assert!(antes.last().expect("há desenho").text.starts_with('✖'));
        e.dentro.as_mut().expect("acabou de entrar").camadas[1][255] = 9;
        let mudou = desenha(&e).iter().zip(&antes).filter(|(a, b)| a.style != b.style).count();
        assert_eq!(mudou, 1);
    }

    #[test]
    fn o_brilho_separa_os_sinais() {
        assert_eq!(brilho(9), Color::Rgb(103, 232, 192));
        assert_eq!(brilho(-9), Color::Rgb(255, 130, 70));
        assert_eq!(brilho(0), Color::Rgb(16, 25, 45));
    }

    #[test]
    fn sem_controlador_o_quadro_avisa() {
        let mut e = exemplo("nenhum");
        e.dentro = None;
        assert!(linhas(&e).contains("Nenhum controlador"));
    }
}
