//! Painel do R180: ouve a simulação por UDP e desenha no terminal.
//!
//! `cargo run --release` abre o painel. `cargo run --release -- --retrato 5` ouve por 5 segundos e imprime uma tela em
//! texto, sem precisar de terminal.

mod estado;
mod tela;

use std::error::Error;
use std::net::UdpSocket;
use std::time::{Duration, Instant};

use estado::Estado;
use termite::{
    BindingScope, Event, KeyBinding, KeySymbol, Modifiers, Session, Shortcut, Size, Theme,
};

const ENDERECO: &str = "127.0.0.1:5180";
const SAIR: u64 = 1;
const QUADRO: Duration = Duration::from_millis(33);
/// Sem mensagens por este tempo, a simulação parou.
const SILENCIO: Duration = Duration::from_secs(2);

/// Recebe as mensagens e cuida do tempo dos gráficos.
struct Ouvinte {
    tomada: UdpSocket,
    ultima: Option<Instant>,
    instante: f64,
    anterior: f64,
}

impl Ouvinte {
    fn new() -> std::io::Result<Self> {
        let tomada = UdpSocket::bind(ENDERECO)?;
        tomada.set_nonblocking(true)?;
        Ok(Self { tomada, ultima: None, instante: 0.0, anterior: 0.0 })
    }

    /// Mostra tudo o que chegou desde a última vez. Pacotes que não são nossos são ignorados.
    fn atualiza(&mut self, session: &mut Session) -> Result<(), Box<dyn Error>> {
        let mut bytes = [0; 4096];
        while let Ok(tamanho) = self.tomada.recv(&mut bytes) {
            let Ok(estado) = serde_json::from_slice::<Estado>(&bytes[..tamanho]) else { continue };
            // Ensaio novo: o tempo volta a zero, mas o gráfico segue em frente
            self.instante += if estado.tempo > self.anterior { estado.tempo - self.anterior } else { estado.tempo };
            self.anterior = estado.tempo;
            self.ultima = Some(Instant::now());
            tela::mostra(session, &estado, self.instante)?;
        }
        if self.ultima.is_some_and(|quando| quando.elapsed() > SILENCIO) {
            self.ultima = None;
            tela::avisa(session, tela::ESPERANDO)?;
        }
        Ok(())
    }
}

fn prepara(session: &mut Session) -> Result<(), termite::Error> {
    session.set_stylesheet(tela::CSS)?;
    session.submit(tela::monta())?;
    session.bind_key(
        BindingScope::Global,
        KeyBinding {
            shortcut: Shortcut { key: KeySymbol::Character('q'), modifiers: Modifiers::default() },
            action: SAIR,
            label: "Sair".into(),
            priority: 0,
            repeat: false,
            id: None,
        },
    )?;
    Ok(())
}

fn retrato(ouvinte: &mut Ouvinte, segundos: u64) -> Result<(), Box<dyn Error>> {
    let mut session = Session::headless(Size::new(150, 40), Theme::default())?;
    prepara(&mut session)?;
    let fim = Instant::now() + Duration::from_secs(segundos);
    while Instant::now() < fim {
        ouvinte.atualiza(&mut session)?;
        std::thread::sleep(QUADRO);
    }
    let tela = session.draw()?.snapshot_text();
    // Depois do texto vêm as cores, que aqui não interessam
    println!("{}", tela.split("-- styles").next().unwrap_or_default());
    Ok(session.close()?)
}

fn ao_vivo(ouvinte: &mut Ouvinte) -> Result<(), Box<dyn Error>> {
    let mut session = Session::live(Theme::default())?;
    prepara(&mut session)?;
    loop {
        ouvinte.atualiza(&mut session)?;
        session.draw()?;
        let evento = session.poll_interaction(QUADRO)?.map(|e| e.outcome);
        if matches!(evento, Some(Event::Quit | Event::Action(SAIR))) {
            return Ok(session.close()?);
        }
    }
}

fn main() -> Result<(), Box<dyn Error>> {
    let mut ouvinte = Ouvinte::new().map_err(|erro| format!("{ENDERECO} está ocupado ({erro}). Há outro painel aberto?"))?;
    let argumentos: Vec<String> = std::env::args().skip(1).collect();
    match argumentos.as_slice() {
        [] => ao_vivo(&mut ouvinte),
        [opcao, segundos] if opcao == "--retrato" => retrato(&mut ouvinte, segundos.parse()?),
        _ => Err("uso: painel-r180 [--retrato SEGUNDOS]".into()),
    }
}
