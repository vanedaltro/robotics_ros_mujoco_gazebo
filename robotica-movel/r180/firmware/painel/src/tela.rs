//! A tela: rótulos que mudam a cada mensagem e dois gráficos que rolam.

use crate::estado::Estado;
use termite::{
    ChartAlignment, ChartAxis, ChartDataset, ChartDatasetKind, ChartLegend, ChartLegendLimit,
    ChartLegendPosition, ChartLive, ChartPresentation, ChartTimeLabels, Color, Error, MarkerMode,
    Node, Property, RichText, Session, TextStyle, Update,
};

pub const CSS: &str = "
    #tela { background: #0a1020; padding: 0 1; }
    #titulo { height: 1; color: #67e8c0; bold: true; }
    #estado { height: 1; color: #e6eefb; }
    #quadros { height: 13; margin-top: 1; }
    .quadro {
        width: 1fr; height: 13; padding: 0 1; margin-right: 1;
        border: round #32476b; border-title-color: #e6eefb;
    }
    .linha { height: 1; color: #c5d3ea; }
    .saida { color: #ffc978; }
    #controlador { color: #67e8c0; bold: true; }
    #graficos { height: 1fr; margin-top: 1; }
    .grafico {
        width: 1fr; height: 1fr; margin-right: 1; padding: 0 1;
        border: round #32476b; border-title-color: #e6eefb; color: #8298b8;
    }
    #ajuda { height: 1; color: #8298b8; }
";

const TITULO: &str = "R180 · o ESP32 no controle do robô simulado";
pub const ESPERANDO: &str = "Esperando a simulação. Em outro terminal: python -m sim.hil --usb";

const ESTADO: u64 = 10;
const ENTRADAS: u64 = 100;
const SAIDAS: u64 = 200;
const LIGACAO: u64 = 300;
/// A primeira linha do quadro da placa, em destaque.
const CONTROLADOR: u64 = LIGACAO + 1;
const CORPO: u64 = 400;
const TORQUES: u64 = 401;

/// Segundos que os gráficos mostram.
const JANELA: f64 = 10.0;
/// Metade da largura das barras, em caracteres.
const MEIA_BARRA: usize = 8;

/// Uma barra que sai do meio: para a esquerda se negativo, para a direita se positivo.
pub fn barra(fracao: f64) -> String {
    let cheios = (fracao.clamp(-1.0, 1.0).abs() * MEIA_BARRA as f64).round() as usize;
    let (cheio, vazio) = ("█".repeat(cheios), "·".repeat(MEIA_BARRA - cheios));
    let nada = "·".repeat(MEIA_BARRA);
    if fracao < 0.0 {
        format!("{vazio}{cheio}│{nada}")
    } else {
        format!("{nada}│{cheio}{vazio}")
    }
}

fn medida(nome: &str, valor: f64, unidade: &str, maximo: f64) -> String {
    format!("{nome:<15}{valor:>8.2} {unidade:<4} {}", barra(valor / maximo))
}

fn entradas(e: &Estado) -> Vec<String> {
    let s = &e.entradas;
    vec![
        medida("inclinação", s.inclinacao, "°", 10.0),
        medida("giro", s.giro, "°/s", 120.0),
        medida("rolagem", s.rolagem, "°", 10.0),
        medida("giro de lado", s.giro_rolagem, "°/s", 120.0),
        medida("rumo", s.rumo, "°", 180.0),
        medida("giro do rumo", s.giro_rumo, "°/s", 120.0),
        medida("velocidade", s.velocidade, "m/s", 0.5),
        medida("falta à frente", s.frente, "mm", 100.0),
        medida("falta ao lado", s.lado, "mm", 100.0),
        medida("falta de rumo", s.erro_rumo, "°", 30.0),
    ]
}

fn saidas(e: &Estado) -> Vec<String> {
    let acao = |nome: &str, valor: f64| medida(nome, valor, "", 1.0);
    vec![
        acao("torque comum", e.acao[0]),
        acao("giro", e.acao[1]),
        acao("pernas juntas", e.acao[2]),
        acao("pernas opostas", e.acao[3]),
        String::new(),
        medida("roda esquerda", e.torque[0], "mN·m", 25.0),
        medida("roda direita", e.torque[1], "mN·m", 25.0),
        medida("servo esquerdo", e.servo[0], "°", 15.0),
        medida("servo direito", e.servo[1], "°", 15.0),
    ]
}

fn ligacao(e: &Estado) -> Vec<String> {
    vec![
        format!("CONTROLADOR    {:>6}", e.controlador),
        e.placa.clone(),
        format!("ciclo medido   {:>6.2} ms", e.ciclo_ms),
        format!("ciclo previsto {:>6.2} ms, {:.0} Hz", e.periodo_ms, 1000.0 / e.periodo_ms),
        format!("conta na placa {:>6.2} ms", e.rede_ms),
        format!("espera, em 8 ms{:>6.2} ms", e.espera_ms),
        format!("pior espera    {:>6.2} ms", e.pior_ms),
        format!("acima de 8 ms  {:>6}", e.atrasadas),
        format!("repetidas      {:>6}", e.repetidas),
        format!("pedido: {:+.0}% anda, {:+.0}% gira", 100.0 * e.pedido.velocidade, 100.0 * e.pedido.giro),
        format!("perna: {:.1} de {:.1} mm", e.perna, e.pedido.perna),
    ]
}

fn resumo(e: &Estado) -> String {
    // Pilotando não há número certo de ensaios nem hora de acabar
    let andamento = if e.ensaios == 0 {
        format!("tentativa {}  ·  {:.1} s", e.ensaio, e.tempo)
    } else {
        format!("semente {}  ·  ensaio {} de {}  ·  {:.1} de {:.1} s", e.semente, e.ensaio, e.ensaios, e.tempo, e.duracao)
    };
    let [rede, lqr, pid] = e.quedas;
    format!("{}  ·  {}  ·  {andamento}  ·  quedas: rede {rede}, LQR {lqr}, PID {pid}", e.controlador, e.cena)
}

fn quadro(chave: u64, titulo: &str, linhas: usize, classe: &str) -> Node {
    let linhas = (1..=linhas as u64)
        .map(|i| {
            let linha = Node::label(chave + i, "").with_class("linha").with_class(classe);
            if chave + i == CONTROLADOR { linha.with_id("controlador") } else { linha }
        })
        .collect();
    Node::column(chave, linhas)
        .with_class("quadro")
        .with_border_title(RichText::plain(titulo))
}

fn cor(r: u8, g: u8, b: u8) -> TextStyle {
    TextStyle::new().with_foreground(Color::Rgb(r, g, b))
}

fn grafico(chave: u64, titulo: &str, limite: f64, unidade: &str, series: [(&str, TextStyle); 2]) -> Node {
    let fraco = cor(130, 152, 184);
    let marcas = [format!("-{limite}"), "0".into(), format!("{limite} {unidade}")];
    let y = ChartAxis::new(-limite, limite)
        .with_ticks(marcas.map(RichText::plain))
        .with_alignment(ChartAlignment::End)
        .with_style(fraco);
    let x = ChartAxis::new(0.0, JANELA).with_alignment(ChartAlignment::Center).with_style(fraco);
    let vivo = ChartLive::default()
        .with_capacity(400)
        .following()
        .with_time_labels(ChartTimeLabels::Elapsed, 4);
    let legenda = ChartLegend::new(ChartLegendPosition::TopLeft)
        .with_width(ChartLegendLimit::Uncapped)
        .with_height(ChartLegendLimit::Uncapped);
    let base = ChartPresentation::new(12, x, y).with_live(vivo).with_legend(legenda);
    let completo = series.into_iter().fold(base, |grafico, (nome, estilo)| {
        grafico.with_dataset(
            ChartDataset::new(ChartDatasetKind::Line, [])
                .with_name(RichText::plain(nome))
                .with_marker(MarkerMode::Braille)
                .with_style(estilo),
        )
    });
    Node::chart_presentation(chave, completo)
        .with_class("grafico")
        .with_border_title(RichText::plain(titulo))
}

pub fn monta() -> Node {
    let quadros = vec![
        quadro(ENTRADAS, " Entradas: o que o robô sente ", 10, "entrada"),
        quadro(SAIDAS, " Saídas: o que o controlador decide ", 9, "saida"),
        quadro(LIGACAO, " Placa ", 11, "ligacao"),
    ];
    let (verde, laranja) = (cor(103, 232, 192), cor(255, 201, 120));
    let graficos = vec![
        grafico(CORPO, " Corpo ", 10.0, "°", [("inclinação", verde), ("rolagem", laranja)]),
        grafico(TORQUES, " Torque das rodas ", 25.0, "mN·m", [("esquerda", verde), ("direita", laranja)]),
    ];
    Node::column(
        1,
        vec![
            Node::label(2, TITULO).with_id("titulo"),
            Node::label(ESTADO, ESPERANDO).with_id("estado"),
            Node::row(3, quadros).with_id("quadros"),
            Node::row(4, graficos).with_id("graficos"),
            Node::label(5, "q ou Esc fecha o painel. A simulação continua.").with_id("ajuda"),
        ],
    )
    .with_id("tela")
}

pub fn avisa(session: &mut Session, texto: &str) -> Result<(), Error> {
    session.update(&[Update { key: ESTADO, property: Property::Text(texto.into()) }])?;
    Ok(())
}

/// Mostra uma mensagem. `instante` é o tempo dos gráficos, que nunca volta entre um ensaio e outro.
pub fn mostra(session: &mut Session, e: &Estado, instante: f64) -> Result<(), Error> {
    let blocos = [(ENTRADAS, entradas(e)), (SAIDAS, saidas(e)), (LIGACAO, ligacao(e))];
    let linhas = blocos.into_iter().flat_map(|(chave, linhas)| {
        linhas.into_iter().zip(chave + 1..).map(|(texto, key)| Update { key, property: Property::Text(texto) })
    });
    session.update(&linhas.collect::<Vec<_>>())?;
    avisa(session, &resumo(e))?;
    session.append_chart_points(CORPO, "inclinação", &[(instante, e.entradas.inclinacao)])?;
    session.append_chart_points(CORPO, "rolagem", &[(instante, e.entradas.rolagem)])?;
    session.append_chart_points(TORQUES, "esquerda", &[(instante, e.torque[0])])?;
    session.append_chart_points(TORQUES, "direita", &[(instante, e.torque[1])])?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::estado::EXEMPLO;
    use termite::{Size, Theme};

    #[test]
    fn a_barra_sai_do_meio_e_nao_passa_da_ponta() {
        assert_eq!(barra(0.0), "········│········");
        assert_eq!(barra(0.5), "········│████····");
        assert_eq!(barra(-0.25), "······██│········");
        assert_eq!(barra(-7.0), "████████│········");
    }

    #[test]
    fn a_tela_mostra_entradas_saidas_e_tempos() -> Result<(), Error> {
        let mut session = Session::headless(Size::new(150, 40), Theme::default())?;
        session.set_stylesheet(CSS)?;
        session.submit(monta())?;
        assert!(session.draw()?.snapshot_text().contains("Esperando a simulação"));
        let estado: Estado = serde_json::from_str(EXEMPLO).expect("o exemplo é um JSON válido");
        for i in 0..20 {
            mostra(&mut session, &estado, 0.03 * f64::from(i))?;
        }
        let texto = session.draw()?.snapshot_text();
        for esperado in ["rampa", "ensaio 2 de 5", "inclinação", "2.50 °", "torque comum", "0.50", "2.49 ms", "15.00 mN·m", "LQR", "4.01 ms", "250 Hz", "81.0 mm"] {
            assert!(texto.contains(esperado), "faltou {esperado:?} em:\n{texto}");
        }
        session.close()
    }

    #[test]
    fn pilotando_o_resumo_nao_fala_em_total() {
        let mut estado: Estado = serde_json::from_str(EXEMPLO).expect("o exemplo é um JSON válido");
        estado.ensaios = 0;
        assert_eq!(resumo(&estado), "LQR  ·  rampa  ·  tentativa 2  ·  3.2 s  ·  quedas: rede 1, LQR 0, PID 2");
    }
}
