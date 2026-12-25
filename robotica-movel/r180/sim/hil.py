"""O ESP32 no comando do robô simulado (hardware-in-the-loop).

python -m sim.hil --usb                 # placa na USB, em tempo real
python -m sim.hil --wifi 192.168.0.50   # placa no Wi-Fi
python -m sim.hil                       # sem placa: o mesmo controlador em C, no computador
python -m sim.hil --usb --cena rampa --ensaios 5 --rapido --controlador LQR

O MuJoCo manda as leituras dos sensores e só anda depois da resposta. Quem estima a velocidade, monta a entrada da rede
e decide é o controlador em C. O painel de firmware/painel mostra tudo ao vivo. Para pilotar: python -m sim.pilotar.
"""

import argparse
import json
import socket
import time

import numpy as np

from .body_env import FALL, MAX_SPEED, MAX_TURN, draw_body, draw_plan
from .body_terrain import HARDEST
from .imu_env import StudentEnv, StudentTerrainEnv
from .imu_exam import toughest
from .placa import CONTROLLERS, HALTS, NETWORK, Local, Usb, Wifi
from .prioridade import hurry
from .rl_env import TICKS, period

PANEL = "127.0.0.1", 5180
DECISION = TICKS * period
REPORT = 4  # decisões por mensagem ao painel: 31 por segundo


class Commanded:
    """Vai na frente de um ambiente. Guarda o que os sensores leram e aplica os comandos que a placa mandou."""

    def _start(self):
        self.felt_now, self.readings = np.zeros(3), []
        super()._start()

    def accelerometer(self):
        self.felt_now = super().accelerometer()
        return self.felt_now

    def _sense(self):
        super()._sense()
        self.readings.append(np.r_[self.read, self.felt_now, self.data.qpos[self.legs.wheel]])

    def request(self):
        """O pedido de agora e as velocidades pedidas nos próximos 120 ms."""
        rows = np.minimum(self.count + self.AHEAD, len(self.plan) - 1)
        return np.r_[self.target(), self.plan[rows][:, 3:5].ravel()]

    def obey(self, board, reply):
        """Anda 8 ms com a resposta da placa e devolve a próxima. Os clássicos respondem de novo no meio."""
        self.orders, self.readings = reply, []

        def decide(_):
            if self.ticks % TICKS and self.orders.controller != NETWORK:
                self.orders = board.half(self.readings[-1])
            return self.orders.action

        self.outcome = self.step(decide)
        return board.advance(self.readings, self.request())

    def _actuate(self, action):
        """No lugar da conta do treino. O atraso e a força do motor continuam sendo do robô sorteado."""
        tick = self.ticks % TICKS
        self.queue.append(self.orders.torque[tick])
        self.applied = self.queue.popleft()
        self.command = self.orders.servo[tick]
        self.data.ctrl[:2] = self.robot.motor * self.applied
        self.data.ctrl[2:] = self.command + self.robot.trim


class BoardEnv(Commanded, StudentEnv):
    pass


class BoardTerrainEnv(Commanded, StudentTerrainEnv):
    pass


def scenario(scene, seed):
    """O ambiente e o sorteio de um ensaio. No terreno, o obstáculo tem sempre o tamanho máximo."""
    if scene != "plano":
        return BoardTerrainEnv(), toughest(seed, 1.0, scene)
    env, rng = BoardEnv(), np.random.default_rng(seed)
    return env, dict(robot=draw_body(rng), plan=draw_plan(rng, env.duration))


def trial(board, scene, seed, watch=lambda *_: None):
    """Um ensaio inteiro. watch recebe o ambiente, a resposta e o tempo de ida e volta em ms."""
    env, options = scenario(scene, seed)
    env.reset(seed=seed, options=options)
    reply, far, done = board.start(env.readings[-1], env.request(), env.command[0]), [], False
    while not done:
        board.waited = 0.0
        reply = env.obey(board, reply)
        _, _, fell, late, _ = env.outcome
        far.append(np.hypot(*env._gap(env.true_pose())[:2]))
        done = fell or late
        watch(env, reply, 1000 * board.waited)
    return bool(fell), 1000 * float(np.mean(far))


def shade(values):
    """De −9 a 9, para virar cor no painel. Achata os valores grandes sem mudar o sinal nem a ordem."""
    return np.round(9 * values / (1 + np.abs(values))).astype(int).tolist()


def inside(board, reply):
    """A conta do controlador por dentro, ou None. A placa só manda a resposta: quem mostra é o espelho, que recebe as
    mesmas mensagens. confere diz se os dois chegaram à mesma ação."""
    copy = board if isinstance(board, Local) else board.mirror
    if copy is None or reply.controller is None or reply.halt:
        return None
    same = copy is board or (copy.last is not None and np.allclose(copy.last.action, reply.action, atol=0.01))
    if reply.controller == NETWORK:
        return dict(confere=bool(same), entrada=shade(copy.inputs()), camadas=[shade(row) for row in copy.neurons()])
    return dict(confere=bool(same), conta=copy.classic().tolist())


def who(reply):
    return "nenhum" if reply.controller is None else CONTROLLERS[reply.controller]


class Panel:
    """Manda o estado ao painel por UDP. Sem painel aberto, as mensagens se perdem e nada para.

    ground são os obstáculos do mapa: nome, cor e onde começam e acabam em x e y.
    """

    def __init__(self, board, scene, trials, ground=()):
        self.board, self.scene, self.trials = board, scene, trials
        self.ground = [dict(cor=item.color, x=item.x, y=item.y) for item in ground]
        self.line = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        self.line.bind(("127.0.0.1", 0))  # os comandos só podem vir deste computador
        self.line.setblocking(False)
        self.scores = np.zeros((len(CONTROLLERS), 3))  # decisões, soma do erro em mm e do torque ao quadrado
        self.falls, self.late, self.trip = [0] * len(CONTROLLERS), 0, []  # quedas de cada controlador
        self.cycles, self.last = [], 0.0

    def __call__(self, env, reply, trip, seed, number):
        # O ciclo é o tempo de relógio entre duas decisões do controlador
        rhythm = TICKS if reply.controller else 1  # só os clássicos decidem duas vezes
        before, self.last = self.last, time.perf_counter()
        if env.count > 1:
            self.cycles.append(1000 * (self.last - before) / rhythm)
        self.trip.append(trip)
        self.late += trip > 1000 * DECISION
        if reply.controller is not None:
            far, torque = 1000 * np.hypot(*env.error[:2]), 1000 * reply.torque[0]
            self.scores[reply.controller] += 1, far, np.mean(torque**2)
        if env.count % REPORT:
            return
        pitch, pitch_rate, roll, roll_rate, yaw, yaw_rate = env.read
        target, length = env.target(), float(np.mean(env.legs.length(env.data)))
        state = dict(
            placa=self.board.name, conectada=reply.controller is not None, controlador=who(reply),
            ciclo_ms=float(np.mean(self.cycles or [0])), periodo_ms=1000 * DECISION / rhythm,
            parada=HALTS[reply.halt], cena=self.scene, semente=seed, ensaio=number, ensaios=self.trials,
            placar=self.scoreboard(), mapa=self.ground, pose=env.true_pose().tolist(),
            caiu=bool(max(abs(env.truth[0]), abs(env.truth[2])) >= FALL),
            tempo=env.count * DECISION, duracao=max(env.count, len(env.plan)) * DECISION,
            entradas=dict(inclinacao=np.degrees(pitch), giro=np.degrees(pitch_rate), rolagem=np.degrees(roll),
                          giro_rolagem=np.degrees(roll_rate), rumo=np.degrees(yaw), giro_rumo=np.degrees(yaw_rate),
                          velocidade=env.speed, frente=1000 * env.error[0], lado=1000 * env.error[1],
                          erro_rumo=np.degrees(env.error[2])),
            pedido=dict(velocidade=target[3] / MAX_SPEED, giro=target[4] / MAX_TURN, perna=1000 * target[5]),
            acao=reply.action.tolist(), torque=(1000 * reply.torque[-1]).tolist(),
            servo=np.degrees(reply.servo[-1]).tolist(), perna=1000 * length,
            rede_ms=reply.micros / 1000, espera_ms=float(np.mean(self.trip)), pior_ms=float(max(self.trip)),
            atrasadas=self.late, repetidas=self.board.retries, dentro=inside(self.board, reply))
        self.trip, self.cycles = [], []
        self.line.sendto(json.dumps(state, default=float).encode(), PANEL)

    def scoreboard(self):
        """De cada controlador: segundos no comando, quedas, erro médio em mm e esforço (torque eficaz) em mN·m."""
        return [dict(tempo=count * DECISION, quedas=falls, erro=far / max(count, 1),
                     esforco=float(np.sqrt(square / max(count, 1))))
                for (count, far, square), falls in zip(self.scores, self.falls)]

    def commands(self):
        """As palavras que o painel mandou desde a última vez."""
        words = []
        while True:
            try:
                words.append(self.line.recv(64).decode(errors="replace"))
            except OSError:  # nada na fila, ou o painel fechou
                return words


class Clock:
    """Segura a simulação para ela andar na velocidade do relógio."""

    def __init__(self, fast):
        self.fast, self.next = fast, time.perf_counter()

    def __call__(self):
        self.next = max(self.next + DECISION, time.perf_counter() - DECISION)
        if not self.fast:
            time.sleep(max(0, self.next - time.perf_counter()))


def add_link(parser):
    """As opções de quem controla. Sem nenhuma, o C roda no computador."""
    link = parser.add_mutually_exclusive_group()
    link.add_argument("--usb", nargs="?", const="auto", metavar="PORTA", help="placa na USB; sem porta, procura")
    link.add_argument("--wifi", metavar="IP", help="placa no Wi-Fi")
    parser.add_argument("--controlador", default=CONTROLLERS[NETWORK], choices=CONTROLLERS)


def arguments():
    parser = argparse.ArgumentParser(description="O controlador em C no comando do robô simulado.")
    add_link(parser)
    parser.add_argument("--cena", default="plano", choices=["plano", *(k for k in HARDEST if k != "plano")])
    parser.add_argument("--semente", type=int, default=3)
    parser.add_argument("--ensaios", type=int, default=1)
    parser.add_argument("--rapido", action="store_true", help="sem esperar o relógio")
    return parser.parse_args()


def connect(options):
    if options.wifi:
        board = Wifi(options.wifi)
    elif options.usb:
        board = Usb(None if options.usb == "auto" else options.usb)
    else:
        board = Local()
    if not isinstance(board, Local):
        board.mirror = Local()
    board.choice = CONTROLLERS.index(options.controlador)
    return board


def main():
    options = arguments()
    board = connect(options)
    try:
        board.open()
    except OSError as error:
        raise SystemExit(error)
    panel = Panel(board, options.cena, options.ensaios)
    if not options.rapido:
        hurry(1000 * DECISION)
    print(f"{options.controlador} em: {board.name}")
    trips, thinking = [], []
    try:
        for number in range(1, options.ensaios + 1):
            seed, clock = options.semente + number - 1, Clock(options.rapido)

            def watch(env, reply, trip):
                trips.append(trip)
                thinking.append(reply.micros / 1000)
                panel(env, reply, trip, seed, number)
                clock()

            fell, far = trial(board, options.cena, seed, watch)
            panel.falls[board.choice] += fell
            print(f"semente {seed}: {'caiu' if fell else 'de pé'}, {far:.1f} mm do ponto em média", flush=True)
    finally:
        board.close()
    print(f"{sum(panel.falls)} quedas em {options.ensaios}. Ida e volta: {np.mean(trips):.2f} ms em média, "
          f"{np.quantile(trips, 0.99):.2f} em 99%, {max(trips):.2f} no pior caso. "
          f"Controlador: {np.mean(thinking):.2f} ms. {panel.late} acima de 8 ms, {board.retries} repetidas.")


if __name__ == "__main__":
    main()
