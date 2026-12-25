//! O que chega da simulação: um JSON por pacote UDP, uns 31 por segundo. Quem manda é `sim/hil.py`.

use serde::Deserialize;

#[derive(Clone, Debug, Deserialize)]
pub struct Estado {
    pub placa: String,
    /// Falso enquanto a simulação anda sem a placa.
    pub conectada: bool,
    /// Quem a placa disse que decidiu: rede, LQR ou PID. Sem placa, nenhum.
    pub controlador: String,
    /// Por que a placa desligou os motores: tombou, sensor ou atraso. Vazio se estão ligados.
    pub parada: String,
    /// Tempo medido entre duas decisões, e o previsto.
    pub ciclo_ms: f64,
    pub periodo_ms: f64,
    pub cena: String,
    pub semente: u64,
    pub ensaio: u32,
    pub ensaios: u32,
    /// Rede, LQR e PID, nesta ordem.
    pub placar: [Pontos; 3],
    /// Vazio nas cenas sem mapa.
    pub mapa: Vec<Obstaculo>,
    /// Onde o robô está de verdade: x e y em m e rumo em rad.
    pub pose: [f64; 3],
    pub caiu: bool,
    /// Segundos desde o começo do ensaio.
    pub tempo: f64,
    pub duracao: f64,
    pub entradas: Entradas,
    pub pedido: Pedido,
    /// Torque comum, giro, servos juntos e servos opostos, de -1 a 1.
    pub acao: [f64; 4],
    /// mN·m, esquerda e direita.
    pub torque: [f64; 2],
    /// Graus, esquerda e direita.
    pub servo: [f64; 2],
    /// Comprimento médio das pernas em mm.
    pub perna: f64,
    pub rede_ms: f64,
    /// Espera pela placa em 8 ms de simulação. Os clássicos conversam duas vezes nesse tempo.
    pub espera_ms: f64,
    pub pior_ms: f64,
    pub atrasadas: u64,
    pub repetidas: u64,
    /// Nada se ninguém está decidindo.
    pub dentro: Option<Dentro>,
}

/// A conta do controlador por dentro, feita por uma cópia dele no computador que recebe as mesmas mensagens.
#[derive(Clone, Debug, Default, Deserialize)]
#[serde(default)]
pub struct Dentro {
    /// Se a cópia chegou à mesma ação que a placa.
    pub confere: bool,
    /// Rede: as 296 entradas e o que saiu dos 256 neurônios de cada camada, de -9 a 9.
    pub entrada: Vec<i8>,
    pub camadas: Vec<Vec<i8>>,
    /// LQR ou PID: dez números em m, rad, s e N·m, na ordem de `computador_classico`, em `controlador/computador.c`.
    pub conta: Vec<f64>,
}

/// O desempenho de um controlador desde que a simulação abriu.
#[derive(Clone, Debug, Deserialize)]
pub struct Pontos {
    /// Segundos no comando.
    pub tempo: f64,
    pub quedas: u32,
    /// Distância média até o alvo em mm, como o robô a estima.
    pub erro: f64,
    /// Torque eficaz em mN·m. Menor gasta menos bateria.
    pub esforco: f64,
}

/// Um retângulo do parque, em m.
#[derive(Clone, Debug, Deserialize)]
pub struct Obstaculo {
    pub cor: [u8; 3],
    pub x: [f64; 2],
    pub y: [f64; 2],
}

/// Ângulos em graus, giros em graus/s, velocidade em m/s e distâncias em mm.
#[derive(Clone, Debug, Deserialize)]
pub struct Entradas {
    pub inclinacao: f64,
    pub giro: f64,
    pub rolagem: f64,
    pub giro_rolagem: f64,
    pub rumo: f64,
    pub giro_rumo: f64,
    pub velocidade: f64,
    pub frente: f64,
    pub lado: f64,
    pub erro_rumo: f64,
}

/// Velocidade e giro como fração do máximo; perna em mm.
#[derive(Clone, Debug, Deserialize)]
pub struct Pedido {
    pub velocidade: f64,
    pub giro: f64,
    pub perna: f64,
}

#[cfg(test)]
pub const EXEMPLO: &str = r#"{
    "placa": "USB /dev/cu.usbserial-0001", "conectada": true, "controlador": "LQR", "ciclo_ms": 4.01, "periodo_ms": 4.0,
    "cena": "rampa", "semente": 7, "ensaio": 2, "ensaios": 5, "caiu": false, "parada": "",
    "placar": [{"tempo": 60.0, "quedas": 1, "erro": 12.5, "esforco": 2.5}, {"tempo": 30.0, "quedas": 0, "erro": 20.0,
               "esforco": 4.0}, {"tempo": 0.0, "quedas": 2, "erro": 0.0, "esforco": 0.0}],
    "mapa": [{"cor": [72, 187, 120], "x": [0.8, 2.3], "y": [-0.4, 0.4]}], "pose": [0.0, 0.0, 0.0],
    "tempo": 3.2, "duracao": 8.0,
    "entradas": {"inclinacao": 2.5, "giro": -11.0, "rolagem": 0.4, "giro_rolagem": 1.0, "rumo": -3.0,
                 "giro_rumo": 5.0, "velocidade": 0.21, "frente": 14.0, "lado": -6.0, "erro_rumo": 1.5},
    "pedido": {"velocidade": 0.8, "giro": 0.0, "perna": 81.0},
    "acao": [0.5, -0.25, 0.1, -1.0], "torque": [15.0, 10.0], "servo": [1.6, 27.4], "perna": 80.2,
    "rede_ms": 2.49, "espera_ms": 5.8, "pior_ms": 7.1, "atrasadas": 0, "repetidas": 0,
    "dentro": {"confere": true, "conta": [-0.014, 0.05, 0.02, -0.19, 0.01, 0.003, -0.002, 0.012, -0.004, -0.0005]}
}"#;
