//! A tela inteira é montada de novo a cada mensagem. Só os gráficos passam de uma montagem para a outra.

use crate::dentro;
use crate::estado::{Estado, Pontos};
use crate::mapa::{self, Rastro};
use termite::{
    BindingScope, ChartAlignment, ChartAxis, ChartDataset, ChartDatasetKind, ChartLegend, ChartLegendLimit,
    ChartLegendPosition, ChartLive, ChartPresentation, ChartTimeLabels, Color, Error, KeyBinding, KeySymbol,
    MarkerMode, Modifiers, Node, RichText, Session, Shortcut, TextStyle,
};

pub const CSS: &str = "
    #tela { background: #0a1020; padding: 0 1; }
    #titulo { height: 1; color: #67e8c0; bold: true; }
    #estado { height: 1; color: #e6eefb; }
    #estado.ruim { color: #ff6060; }
    #quadros { height: 15; margin-top: 1; }
    #embaixo { height: 1fr; }
    #direita { width: 1fr; height: 1fr; }
    #graficos { height: 1fr; }
    #graficos.fora { display: none; }
    #dentro { width: 1fr; height: 1fr; }
    #dentro.fora { display: none; }
    #conta { width: 1fr; height: 1fr; }
    #mapa { width: 41; height: 22; }
    #desenho { height: 20; width: 37; }
    #placar { width: 1fr; height: 8; }
    #comandos { height: 1; margin-top: 1; }
    .quadro {
        width: 1fr; height: 15; padding: 0 1; margin-right: 1;
        border: round #32476b; border-title-color: #e6eefb;
    }
    .linha { height: 1; color: #c5d3ea; }
    .saida { color: #ffc978; }
    .fraca { color: #8298b8; }
    .boa { color: #67e8c0; bold: true; }
    .ruim { color: #ff6060; bold: true; }
    .grafico {
        width: 1fr; height: 1fr; margin-right: 1; padding: 0 1;
        border: round #32476b; border-title-color: #e6eefb; color: #8298b8;
    }
    Button { height: 1; min-width: 6; border: none; padding: 0 1; margin-right: 1; background: #1d2c4a; color: #e6eefb; }
    Button:hover { background: #32476b; }
    Button.ativo { background: #67e8c0; color: #0a1020; bold: true; }
";

const TITULO: &str = "R180 · o ESP32 no controle do robô simulado";
const ESPERANDO: &str = "Esperando a simulação. Em outro terminal: python -m sim.pilotar --usb";
const CONTROLADORES: [&str; 3] = ["rede", "LQR", "PID"];

const ENTRADAS: u64 = 100;
const SAIDAS: u64 = 200;
const LIGACAO: u64 = 300;
const CORPO: u64 = 400;
const TORQUES: u64 = 401;
const PLACAR: u64 = 500;
const BOTOES: u64 = 600;

/// Segundos que os gráficos mostram.
const JANELA: f64 = 10.0;
/// Metade da largura das barras, em caracteres.
const MEIA_BARRA: usize = 8;
/// O tempo de uma decisão da rede, em ms.
const LIMITE: f64 = 8.0;

/// Ação que fecha o painel. As outras são posições de COMANDOS.
pub const SAIR: u64 = 99;
/// Ação que troca a conta por dentro pelos gráficos, e de volta.
pub const TROCA: u64 = 98;
const TROCA_ROTULO: &str = "G gráficos";

/// Um botão, a tecla dele e a palavra que `sim/pilotar.py` entende.
pub struct Comando {
    rotulo: &'static str,
    tecla: char,
    pub palavra: &'static str,
}

const fn comando(rotulo: &'static str, tecla: char, palavra: &'static str) -> Comando {
    Comando { rotulo, tecla, palavra }
}

/// Os três primeiros seguem a ordem de CONTROLADORES.
pub const COMANDOS: [Comando; 7] = [
    comando("1 rede", '1', "rede"),
    comando("2 LQR", '2', "LQR"),
    comando("3 PID", '3', "PID"),
    comando("R recomeça", 'r', "recomeça"),
    comando("E empurra", 'e', "empurra"),
    comando("L de lado", 'l', "lado"),
    comando("F falha", 'f', "falha"),
];

type Linha = (String, &'static str);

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

fn motores(e: &Estado) -> Linha {
    match e.parada.as_str() {
        _ if !e.conectada => ("motores       sem placa".into(), "ruim"),
        "" => ("motores       ligados".into(), ""),
        motivo => (format!("MOTORES DESLIGADOS: {motivo}"), "ruim"),
    }
}

fn ligacao(e: &Estado) -> Vec<Linha> {
    let farol = |ruim: bool| if ruim { "ruim" } else { "" };
    let (placa, saude) = if e.conectada { (e.placa.clone(), "boa") } else { ("PLACA NÃO ENCONTRADA".into(), "ruim") };
    vec![
        (format!("CONTROLADOR    {:>6}", e.controlador), saude),
        motores(e),
        (placa, saude),
        (format!("ciclo medido   {:>6.2} ms", e.ciclo_ms), ""),
        (format!("ciclo previsto {:>6.2} ms, {:.0} Hz", e.periodo_ms, 1000.0 / e.periodo_ms), ""),
        (format!("tempo real     {:>6.0} %", 100.0 * e.periodo_ms / e.ciclo_ms.max(0.01)), farol(e.ciclo_ms > 1.1 * e.periodo_ms)),
        (format!("conta na placa {:>6.2} ms", e.rede_ms), ""),
        (format!("espera, em 8 ms{:>6.2} ms", e.espera_ms), farol(e.espera_ms > LIMITE)),
        (format!("pior espera    {:>6.2} ms", e.pior_ms), farol(e.pior_ms > LIMITE)),
        (format!("acima de 8 ms  {:>6}", e.atrasadas), ""),
        (format!("repetidas      {:>6}", e.repetidas), ""),
        (format!("pedido: {:+.0}% anda, {:+.0}% gira", 100.0 * e.pedido.velocidade, 100.0 * e.pedido.giro), ""),
        (format!("perna: {:.1} de {:.1} mm", e.perna, e.pedido.perna), ""),
    ]
}

fn resumo(e: &Estado) -> String {
    // Pilotando não há número certo de ensaios nem hora de acabar
    let andamento = if e.ensaios == 0 {
        format!("tentativa {}  ·  {:.1} s", e.ensaio, e.tempo)
    } else {
        format!("semente {}  ·  ensaio {} de {}  ·  {:.1} de {:.1} s", e.semente, e.ensaio, e.ensaios, e.tempo, e.duracao)
    };
    let aviso = if !e.conectada {
        "PLACA NÃO ENCONTRADA, simulando sem controlador  ·  ".into()
    } else if !e.parada.is_empty() {
        format!("MOTORES DESLIGADOS: {}  ·  ", e.parada)
    } else {
        String::new()
    };
    format!("{aviso}{}  ·  {}  ·  {andamento}", e.controlador, e.cena)
}

fn placar(e: &Estado) -> Vec<Linha> {
    let cabeca = (format!("{:<8}{:>10}{:>9}{:>13}{:>15}", "", "no comando", "quedas", "erro médio", "esforço"), "fraca");
    let uma = |(nome, p): (&&str, &Pontos)| {
        let atual = if e.controlador == **nome { "boa" } else { "" };
        if p.tempo == 0.0 {
            return (format!("{nome:<8}{:>10}{:>9}{:>13}{:>15}", "-", p.quedas, "-", "-"), atual);
        }
        (format!("{nome:<8}{:>8.0} s{:>9}{:>10.1} mm{:>10.2} mN·m", p.tempo, p.quedas, p.erro, p.esforco), atual)
    };
    std::iter::once(cabeca).chain(CONTROLADORES.iter().zip(&e.placar).map(uma)).collect()
}

fn botoes(e: &Estado, graficos: bool) -> Node {
    let botao = |(i, c): (usize, &Comando)| {
        let botao = Node::button(BOTOES + 1 + i as u64, c.rotulo, i as u64);
        if c.palavra == e.controlador { botao.with_class("ativo") } else { botao }
    };
    // Nas provas ninguém dirige, então não há o que mandar
    let mut botoes: Vec<Node> = if e.ensaios == 0 { COMANDOS.iter().enumerate().map(botao).collect() } else { vec![] };
    let troca = Node::button(BOTOES + 50, TROCA_ROTULO, TROCA);
    botoes.push(if graficos { troca.with_class("ativo") } else { troca });
    Node::row(BOTOES, botoes).with_id("comandos")
}

fn quadro(chave: u64, titulo: &str, linhas: Vec<Linha>, classe: &str) -> Node {
    let linhas = linhas.into_iter().zip(chave + 1..).map(|((texto, extra), chave)| {
        let linha = Node::label(chave, texto).with_class("linha").with_class(classe);
        if extra.is_empty() { linha } else { linha.with_class(extra) }
    });
    Node::column(chave, linhas.collect())
        .with_class("quadro")
        .with_border_title(RichText::plain(titulo))
}

fn simples(linhas: Vec<String>) -> Vec<Linha> {
    linhas.into_iter().map(|texto| (texto, "")).collect()
}

fn cor(r: u8, g: u8, b: u8) -> TextStyle {
    TextStyle::new().with_foreground(Color::Rgb(r, g, b))
}

/// Um gráfico vazio. Depois de montado, a Termite guarda os pontos.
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

/// O gráfico que já está na tela, com os pontos dele, ou um vazio.
fn continua(session: &Session, chave: u64, vazio: Node) -> Node {
    match session.chart_presentation(chave) {
        Some(atual) => Node::chart_presentation(chave, atual.clone())
            .with_class("grafico")
            .with_border_title(RichText::plain(if chave == CORPO { CORPO_TITULO } else { TORQUES_TITULO })),
        None => vazio,
    }
}

const CORPO_TITULO: &str = " Corpo ";
const TORQUES_TITULO: &str = " Torque das rodas ";

fn graficos(session: &Session) -> Node {
    let (verde, laranja) = (cor(103, 232, 192), cor(255, 201, 120));
    let corpo = grafico(CORPO, CORPO_TITULO, 10.0, "°", [("inclinação", verde), ("rolagem", laranja)]);
    let torques = grafico(TORQUES, TORQUES_TITULO, 25.0, "mN·m", [("esquerda", verde), ("direita", laranja)]);
    let nos = vec![continua(session, CORPO, corpo), continua(session, TORQUES, torques)];
    Node::row(4, nos).with_id("graficos")
}

/// A tela de uma mensagem.
fn monta(session: &Session, e: &Estado, rastro: &Rastro, com_graficos: bool) -> Node {
    let quadros = vec![
        quadro(ENTRADAS, " Entradas: o que o robô sente ", simples(entradas(e)), "entrada"),
        quadro(SAIDAS, " Saídas: o que o controlador decide ", simples(saidas(e)), "saida"),
        quadro(LIGACAO, " Placa ", ligacao(e), "ligacao"),
    ];
    let mapa = Node::column(6, vec![Node::canvas(7, mapa::desenha(e, rastro)).with_id("desenho")])
        .with_class("quadro")
        .with_id("mapa")
        .with_border_title(RichText::plain(" Mapa "));
    let mut linhas = placar(e).into_iter().zip(PLACAR + 1..).map(|((texto, classe), chave)| {
        let linha = Node::label(chave, texto).with_class("linha");
        if classe.is_empty() { linha } else { linha.with_class(classe) }
    }).collect::<Vec<_>>();
    linhas.push(botoes(e, com_graficos));
    let placar = Node::column(PLACAR, linhas)
        .with_class("quadro")
        .with_id("placar")
        .with_border_title(RichText::plain(" Placar e comandos · q sai "));
    // Os dois ficam na tela, um deles escondido, para os gráficos não perderem os pontos
    let conta = Node::column(9, vec![Node::canvas(11, dentro::desenha(e)).with_id("conta")])
        .with_class("quadro")
        .with_id("dentro")
        .with_border_title(RichText::plain(dentro::titulo(e)));
    let (conta, graficos) = if com_graficos {
        (conta.with_class("fora"), graficos(session))
    } else {
        (conta, graficos(session).with_class("fora"))
    };
    let direita = Node::column(8, vec![conta, graficos, placar]).with_id("direita");
    let estado = Node::label(10, resumo(e)).with_id("estado");
    Node::column(
        1,
        vec![
            Node::label(2, TITULO).with_id("titulo"),
            if e.conectada && e.parada.is_empty() { estado } else { estado.with_class("ruim") },
            Node::row(3, quadros).with_id("quadros"),
            Node::row(5, vec![mapa, direita]).with_id("embaixo"),
        ],
    )
    .with_id("tela")
}

fn espera() -> Node {
    let linhas = vec![Node::label(2, TITULO).with_id("titulo"), Node::label(10, ESPERANDO).with_id("estado")];
    Node::column(1, linhas).with_id("tela")
}

/// Sem mensagens: só o título e o comando que abre a simulação.
pub fn descansa(session: &mut Session) -> Result<(), Error> {
    session.submit(espera())
}

pub fn prepara(session: &mut Session) -> Result<(), Error> {
    session.set_stylesheet(CSS)?;
    descansa(session)?;
    let teclas = COMANDOS.iter().zip(0..).map(|(c, acao)| (c.tecla, acao, c.rotulo));
    for (tecla, action, label) in teclas.chain([('g', TROCA, TROCA_ROTULO), ('q', SAIR, "sair")]) {
        session.bind_key(
            BindingScope::Global,
            KeyBinding {
                shortcut: Shortcut { key: KeySymbol::Character(tecla), modifiers: Modifiers::default() },
                action,
                label: label.into(),
                priority: 0,
                repeat: false,
                id: None,
            },
        )?;
    }
    Ok(())
}

/// Mostra uma mensagem. `instante` é o tempo dos gráficos, que nunca volta entre um ensaio e outro.
pub fn mostra(
    session: &mut Session, e: &Estado, rastro: &Rastro, instante: f64, com_graficos: bool,
) -> Result<(), Error> {
    session.submit(monta(session, e, rastro, com_graficos))?;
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

    fn exemplo() -> Estado {
        serde_json::from_str(EXEMPLO).expect("o exemplo é um JSON válido")
    }

    fn retrato(estado: &Estado, com_graficos: bool) -> Result<String, Error> {
        let mut session = Session::headless(Size::new(150, 40), Theme::default())?;
        prepara(&mut session)?;
        assert!(session.draw()?.snapshot_text().contains("Esperando a simulação"));
        for i in 0..20 {
            mostra(&mut session, estado, &Rastro::default(), 0.03 * f64::from(i), com_graficos)?;
        }
        let pontos = &session.chart_presentation(CORPO).expect("o gráfico está na tela").datasets[0].points;
        assert_eq!(pontos.len(), 20, "o gráfico perdeu pontos entre uma mensagem e outra");
        let texto = session.draw()?.snapshot_text();
        session.close()?;
        Ok(texto)
    }

    #[test]
    fn a_barra_sai_do_meio_e_nao_passa_da_ponta() {
        assert_eq!(barra(0.0), "········│········");
        assert_eq!(barra(0.5), "········│████····");
        assert_eq!(barra(-0.25), "······██│········");
        assert_eq!(barra(-7.0), "████████│········");
    }

    #[test]
    fn a_tela_mostra_entradas_saidas_tempos_mapa_e_placar() -> Result<(), Error> {
        let mut estado = exemplo();
        let texto = retrato(&estado, true)?;
        assert!(!texto.contains("soma do erro"));
        for esperado in [
            "rampa", "ensaio 2 de 5", "inclinação", "2.50 °", "torque comum", "0.50", "2.49 ms", "15.00 mN·m", "LQR",
            "4.01 ms", "250 Hz", "81.0 mm", "↑", "12.5 mm", "4.00 mN·m",
        ] {
            assert!(texto.contains(esperado), "faltou {esperado:?} em:\n{texto}");
        }
        assert!(!texto.contains("R recomeça"));
        estado.ensaios = 0;
        let texto = retrato(&estado, false)?;
        assert!(texto.contains("soma do erro") && !texto.contains("Corpo"));
        for comando in &COMANDOS {
            assert!(texto.contains(comando.rotulo), "faltou {:?} em:\n{texto}", comando.rotulo);
        }
        Ok(())
    }

    #[test]
    fn os_primeiros_comandos_escolhem_os_controladores() {
        assert!(CONTROLADORES.iter().zip(&COMANDOS).all(|(nome, comando)| *nome == comando.palavra));
    }

    #[test]
    fn sem_a_placa_aparece_o_aviso() {
        let mut estado = exemplo();
        assert!(!resumo(&estado).contains("NÃO ENCONTRADA"));
        estado.conectada = false;
        assert!(resumo(&estado).starts_with("PLACA NÃO ENCONTRADA"));
        assert_eq!(ligacao(&estado)[2], ("PLACA NÃO ENCONTRADA".to_string(), "ruim"));
    }

    #[test]
    fn o_desligamento_aparece_com_o_motivo() {
        let mut estado = exemplo();
        assert_eq!(motores(&estado).0, "motores       ligados");
        estado.parada = "sensor".into();
        assert!(resumo(&estado).starts_with("MOTORES DESLIGADOS: sensor"));
        assert_eq!(motores(&estado).1, "ruim");
    }

    #[test]
    fn pilotando_o_resumo_nao_fala_em_total() {
        let mut estado = exemplo();
        estado.ensaios = 0;
        assert_eq!(resumo(&estado), "LQR  ·  rampa  ·  tentativa 2  ·  3.2 s");
    }
}
