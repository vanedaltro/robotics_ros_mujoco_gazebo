//! Painel do R180: ouve a simulação por UDP e desenha no terminal.
//!
//! `cargo run --release` abre o painel. `cargo run --release -- --retrato 5` ouve por 5 segundos e imprime uma tela em
//! texto, sem precisar de terminal.

mod dentro;
mod estado;
mod mapa;
mod tela;

use std::error::Error;
use std::net::{SocketAddr, UdpSocket};
use std::time::{Duration, Instant};

use estado::Estado;
use mapa::Rastro;
use termite::{Event, Session, Size, Theme};

const ENDERECO: &str = "127.0.0.1:5180";
const QUADRO: Duration = Duration::from_millis(33);
/// Sem mensagens por este tempo, a simulação parou.
const SILENCIO: Duration = Duration::from_secs(2);

/// Recebe as mensagens, manda os comandos e cuida do que passa de uma mensagem para outra.
struct Ouvinte {
    tomada: UdpSocket,
    /// De onde veio a última mensagem, e para onde vão os comandos.
    simulador: Option<SocketAddr>,
    rastro: Rastro,
    ultima: Option<Instant>,
    instante: f64,
    anterior: f64,
    /// Mostra os gráficos no lugar da conta por dentro.
    graficos: bool,
}

impl Ouvinte {
    fn new() -> std::io::Result<Self> {
        let tomada = UdpSocket::bind(ENDERECO)?;
        tomada.set_nonblocking(true)?;
        Ok(Self {
            tomada,
            simulador: None,
            rastro: Rastro::default(),
            ultima: None,
            instante: 0.0,
            anterior: 0.0,
            graficos: false,
        })
    }

    /// Mostra tudo o que chegou desde a última vez. Pacotes que não são nossos são ignorados.
    fn atualiza(&mut self, session: &mut Session) -> Result<(), Box<dyn Error>> {
        let mut bytes = [0; 9216];
        while let Ok((tamanho, origem)) = self.tomada.recv_from(&mut bytes) {
            let Ok(estado) = serde_json::from_slice::<Estado>(&bytes[..tamanho]) else { continue };
            // Ensaio novo: o tempo volta a zero, mas o gráfico segue em frente
            self.instante += if estado.tempo > self.anterior { estado.tempo - self.anterior } else { estado.tempo };
            self.anterior = estado.tempo;
            self.ultima = Some(Instant::now());
            self.simulador = Some(origem);
            self.rastro.anda(&estado);
            tela::mostra(session, &estado, &self.rastro, self.instante, self.graficos)?;
        }
        if self.ultima.is_some_and(|quando| quando.elapsed() > SILENCIO) {
            self.ultima = None;
            self.simulador = None;
            tela::descansa(session)?;
        }
        Ok(())
    }

    /// Sem simulação, o comando não vai a lugar nenhum.
    fn manda(&self, comando: &tela::Comando) {
        if let Some(simulador) = self.simulador {
            // Se a simulação fechou agora, o aviso de silêncio aparece em seguida
            let _ = self.tomada.send_to(comando.palavra.as_bytes(), simulador);
        }
    }
}

fn retrato(ouvinte: &mut Ouvinte, segundos: u64) -> Result<(), Box<dyn Error>> {
    let mut session = Session::headless(Size::new(150, 40), Theme::default())?;
    tela::prepara(&mut session)?;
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
    tela::prepara(&mut session)?;
    loop {
        ouvinte.atualiza(&mut session)?;
        session.draw()?;
        match session.poll_interaction(QUADRO)?.map(|e| e.outcome) {
            Some(Event::Quit | Event::Action(tela::SAIR)) => return Ok(session.close()?),
            Some(Event::Action(tela::TROCA)) => ouvinte.graficos = !ouvinte.graficos,
            Some(Event::Action(acao)) => {
                if let Some(comando) = tela::COMANDOS.get(acao as usize) {
                    ouvinte.manda(comando);
                }
            }
            _ => {}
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
