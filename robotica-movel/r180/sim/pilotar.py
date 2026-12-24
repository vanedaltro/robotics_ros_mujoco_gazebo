"""Pilote o robô simulado com um controle de videogame, com o ESP32 equilibrando.

python -m sim.pilotar --usb                 # placa na USB, no parque de obstáculos
python -m sim.pilotar                       # sem placa: o mesmo controlador em C, no computador
python -m sim.pilotar --usb --defeitos      # motor com atrito seco, bateria, atraso e rodas desiguais
python -m sim.pilotar --usb --cena plano    # ou uma cena das provas: a pista tem 2,8 m por 0,8 m

Direcional esquerdo anda e gira, gatilhos sobem e descem as pernas, direcional direito gira a câmera, Y troca entre
rede, LQR e PID, A recomeça, X empurra por trás e B empurra de lado. No teclado: W S A D, E e Q para as pernas,
1 2 3 escolhem o controlador, R recomeça, espaço empurra, Esc sai.
"""

import argparse
import threading
from collections import deque
from dataclasses import dataclass, replace

import glfw
import mujoco as mj
import numpy as np

from .body_bench import mark
from .body_env import FALL, MAX_SPEED, MAX_TURN, Body
from .body_terrain import HARDEST, surface
from .hil import DECISION, Clock, Commanded, Panel, add_link, connect, who
from .imu_env import StudentEnv, StudentTerrainEnv
from .imu_exam import toughest
from .legs import LONG, SHORT, Legs, leg_xml
from .parque import OBSTACLES, park_model, under
from .placa import CONTROLLERS, HALTS, LOST, NETWORK, silence
from .prioridade import hurry
from .real_env import TYPICAL, Real
from .rl_env import PUSH_TIME, period
from .sensor_bench import radius
from .terrain_env import fill, with_terrain

DEAD = 0.12  # folga no centro dos direcionais
LIFT = 0.010  # m/s, velocidade das pernas, como no treino
PUSH = 2.0  # N, por 0,1 s
PUSHES = {"empurra": (PUSH, 0.0), "lado": (0.0, PUSH)}
LEASH = 0.15  # m; com o robô mais longe que isto, o alvo espera
RETRY = 0.5  # s entre duas buscas pela placa
PAUSE = 1.0  # s caído antes de recomeçar


@dataclass
class Wish:
    """O que a pessoa quer agora. A janela escreve e a simulação lê."""

    speed: float = 0.0  # de -1 a 1
    turn: float = 0.0
    legs: float = 0.0
    push: tuple = (0.0, 0.0)  # N, para a frente e para a esquerda; vale uma vez
    restart: bool = False
    controller: int = NETWORK  # posição em CONTROLLERS
    fault: bool = False  # a IMU trava e repete a última leitura até o fim da tentativa


class Pilot:
    """Transforma o desejo em pedido, com as mesmas rampas do treino.

    A rede espera ver os próximos 120 ms do pedido. Por isso cada desejo entra no fim da fila e só depois
    chega ao robô.
    """

    ROWS = int(max(StudentEnv.AHEAD)) + 1

    def __init__(self, length=(SHORT + LONG) / 2, controller=NETWORK):
        self.wish = Wish(controller=controller)
        self.last = np.array([0, 0, 0, 0, 0, length])  # x, y, rumo, velocidade, giro e perna
        self.rows = deque([self.last] * self.ROWS, maxlen=self.ROWS)

    def advance(self, behind=0.0):
        """behind é quanto falta para o robô chegar ao alvo, em m para a frente."""
        x, y, yaw, speed, rate, length = self.last
        want = 0.0 if abs(behind) > LEASH and behind * self.wish.speed > 0 else self.wish.speed
        speed += np.clip(want * MAX_SPEED - speed, -0.5 * DECISION, 0.5 * DECISION)
        rate += np.clip(self.wish.turn * MAX_TURN - rate, -4 * DECISION, 4 * DECISION)
        length = np.clip(length + self.wish.legs * LIFT * DECISION, SHORT, LONG)
        yaw += rate * DECISION
        x, y = x + speed * np.cos(yaw) * DECISION, y + speed * np.sin(yaw) * DECISION
        self.last = np.array([x, y, yaw, speed, rate, length])
        self.rows.append(self.last)


class Driven(Commanded):
    """O pedido vem do piloto, e não de um plano pronto."""

    def __init__(self, pilot):
        self.pilot, self.push, self.push_until = pilot, (0.0, 0.0), 0
        super().__init__()

    def target(self):
        return self.pilot.rows[0]

    def request(self):
        return np.r_[self.target(), np.array(self.pilot.rows)[self.AHEAD, 3:5].ravel()]

    def _remember(self):
        self.pilot.advance(self.error[0])
        super()._remember()

    def _sense(self):
        super()._sense()
        if self.pilot.wish.fault:
            self.readings[-1][:9] = self.stuck  # as rodas continuam sendo lidas
        else:
            self.stuck = self.readings[-1][:9].copy()

    def fallen(self):
        """Só tombo conta. Nas provas, sair de perto do ponto também encerra, mas aqui a odometria deriva sem fim."""
        return bool(max(abs(self.truth[0]), abs(self.truth[2])) >= FALL)

    def marker(self):
        """O alvo desenhado perto do robô: a distância que ele acredita faltar, a partir de onde está de verdade."""
        x, y, yaw = self.true_pose()
        ahead, left, turn = self.error
        floor = float(np.min(self.data.xpos[self.legs.wheel_body][:, 2])) - radius
        c, s = np.cos(yaw), np.sin(yaw)
        return np.array([x + c * ahead - s * left, y + s * ahead + c * left, yaw + turn, floor])

    def _disturb(self):
        super()._disturb()
        wish = self.pilot.wish
        if any(wish.push):
            self.push, self.push_until, wish.push = wish.push, self.ticks + round(PUSH_TIME / period), (0.0, 0.0)
        if self.ticks < self.push_until:
            (ahead, left), c, s = self.push, np.cos(self.truth[4]), np.sin(self.truth[4])
            self.data.xfrc_applied[self.legs.trunk, :2] += [c * ahead - s * left, s * ahead + c * left]


class DrivenEnv(Driven, StudentEnv):
    pass


class RealDrivenEnv(Real, DrivenEnv):
    pass


class DrivenTerrainEnv(Driven, StudentTerrainEnv):
    def true_pose(self):  # nas provas a distância conta ao longo da rampa; para desenhar, vale a do mapa
        return StudentEnv.true_pose(self)


class DrivenParkEnv(Driven, StudentEnv):
    def _load(self, xml):
        super()._load(xml)
        self.model = park_model()
        self.data = mj.MjData(self.model)
        self.legs = Legs(self.model)
        self.nominal = {name: getattr(self.model, name).copy() for name in self.nominal}


class RealDrivenTerrainEnv(Real, DrivenTerrainEnv):
    pass


class RealDrivenParkEnv(Real, DrivenParkEnv):
    pass


PARK, FLAT = "parque", "plano"
WORLDS = {PARK: DrivenParkEnv, FLAT: DrivenEnv}  # as outras cenas usam o terreno das provas
REAL_WORLDS = {PARK: RealDrivenParkEnv, FLAT: RealDrivenEnv}


def drive_world(name, real):
    """O ambiente de uma cena. real troca o motor perfeito pelo motor com defeitos."""
    worlds, other = (REAL_WORLDS, RealDrivenTerrainEnv) if real else (WORLDS, DrivenTerrainEnv)
    return worlds.get(name, other)


class Drive:
    """A simulação e a conversa com a placa. Roda em uma tarefa própria."""

    def __init__(self, board, scene=PARK, fast=False, real=False):
        self.board, self.name, self.fast, self.world = board, scene, fast, drive_world(scene, real)
        robot = Body(noise=1.0)  # o robô do projeto, com ruído nos sensores
        self.scene = None if scene in WORLDS else replace(toughest(3, 1.0, scene)["scene"], robot=robot)
        self.options = dict(robot=robot) if self.scene is None else dict(scene=self.scene)
        self.options["defects"] = TYPICAL
        self.panel, self.attempt, self.error = Panel(board, scene, 0, OBSTACLES if scene == PARK else ()), 0, None
        self.wish, self.stop, self.lock = Wish(controller=board.choice), threading.Event(), threading.Lock()
        self.now = None

    def run(self):
        """A tarefa. A falta da placa não a encerra. Outro erro fica guardado para a janela mostrar."""
        if not self.fast:
            hurry(1000 * DECISION)
        try:
            self.board.alive()  # abre a ligação. Sem placa, a primeira tentativa já começa à deriva
            while not self.stop.is_set():
                self.attempt += 1
                self.trial()
        except Exception as error:  # noqa: BLE001 — quem abriu a tarefa levanta de novo
            self.error = error
            self.stop.set()

    def trial(self):
        pilot = Pilot(controller=self.wish.controller)  # quem controla continua o mesmo depois da queda
        self.wish = pilot.wish
        env, clock, fell = self.world(pilot), Clock(self.fast), False
        env.reset(seed=self.attempt, options=dict(self.options, plan=np.array(pilot.rows)))
        self.board.choice = self.wish.controller
        try:
            reply = self.board.start(env.readings[-1], env.request(), env.command[0])
            while not (fell or self.stop.is_set() or self.wish.restart):
                self.board.choice, self.board.waited = self.wish.controller, 0.0
                reply = env.obey(self.board, reply)
                fell = env.fallen()
                # Sensor travado ou atraso não é culpa do controlador
                self.panel.falls[reply.controller] += fell and HALTS[reply.halt] in ("", "tombou")
                self.show(env, reply, fell)
                clock()
        except LOST:
            return self.drift(env)
        if fell and not self.fast:
            self.stop.wait(PAUSE)

    def drift(self, env):
        """Sem placa, a simulação segue com as rodas sem força. Acaba quando a placa volta, e vem outra tentativa."""
        search, clock = threading.Thread(target=self.search, daemon=True), Clock(self.fast)
        search.start()
        while search.is_alive() and not self.stop.is_set():
            env.orders, env.readings, self.board.waited = silence(env.command), [], 0.0
            env.step(env.orders.action)
            self.show(env, env.orders, env.fallen())
            clock()
        search.join()

    def search(self):
        while not (self.stop.is_set() or self.board.alive()):
            self.stop.wait(RETRY)

    def show(self, env, reply, fell):
        self.panel(env, reply, 1000 * self.board.waited, self.attempt, self.attempt)
        self.share(env, reply, fell)
        for word in self.panel.commands():
            self.heed(word)

    def heed(self, word):
        """Um comando do painel. Palavra desconhecida não faz nada."""
        if word in CONTROLLERS:
            self.wish.controller = CONTROLLERS.index(word)
        elif word in PUSHES:
            self.wish.push = PUSHES[word]
        elif word == "recomeça":
            self.wish.restart = True
        elif word == "falha":
            self.wish.fault = True

    def share(self, env, reply, fell):
        x, y = env.true_pose()[:2]
        now = Now(env.data.qpos.copy(), env.target().copy(), env.marker(), fell, self.place(x, y),
                  who(reply), reply.controller is not None, HALTS[reply.halt])
        with self.lock:
            self.now = now

    def place(self, x, y):
        return under(x, y) if self.name == PARK else self.name

    def look(self):
        with self.lock:
            return self.now


@dataclass(frozen=True)
class Now:
    """O que a janela desenha."""

    pose: np.ndarray
    target: np.ndarray
    marker: np.ndarray
    fell: bool
    place: str
    controller: str  # o que a placa disse que usou
    connected: bool
    halt: str  # por que a placa desligou os motores, ou vazio


class Hands:
    """Lê o controle e o teclado."""

    KEYS = {"speed": (glfw.KEY_W, glfw.KEY_S), "turn": (glfw.KEY_A, glfw.KEY_D), "legs": (glfw.KEY_E, glfw.KEY_Q)}
    BUTTONS = {"restart": glfw.GAMEPAD_BUTTON_A, "ahead": glfw.GAMEPAD_BUTTON_X, "side": glfw.GAMEPAD_BUTTON_B,
               "next": glfw.GAMEPAD_BUTTON_Y}
    NUMBERS = glfw.KEY_1, glfw.KEY_2, glfw.KEY_3  # na ordem de CONTROLLERS

    def __init__(self, window):
        self.window, self.ready, self.before = window, False, set()

    def gamepad(self):
        """Eixos e botões, ou None. Antes do primeiro toque alguns controles informam todos os eixos em -1:
        só vale depois de ver os direcionais no centro."""
        for joystick in range(glfw.JOYSTICK_LAST + 1):
            if glfw.joystick_present(joystick) and glfw.joystick_is_gamepad(joystick):
                state = glfw.get_gamepad_state(joystick)
                axes, buttons = np.array(list(state.axes)), list(state.buttons)
                self.ready = self.ready or bool(np.all(np.abs(axes[:4]) < DEAD))
                return (axes, buttons) if self.ready else None
        self.ready = False
        return None

    def pressed(self, now):
        """Só o que acabou de ser apertado."""
        new, self.before = now - self.before, now
        return new

    def read(self, wish):
        """Escreve o desejo e devolve quanto girar a câmera, de -1 a 1."""
        down = lambda key: glfw.get_key(self.window, key) == glfw.PRESS
        moves = {name: down(more) - down(less) for name, (more, less) in self.KEYS.items()}
        now = {name for name, key in (("restart", glfw.KEY_R), ("ahead", glfw.KEY_SPACE)) if down(key)}
        camera = 0.0
        if pad := self.gamepad():
            axes, buttons = pad
            left_x, left_y, camera = (soften(axes[i]) for i in (0, 1, 2))
            moves["speed"] += -left_y
            moves["turn"] += -left_x
            moves["legs"] += (axes[5] - axes[4]) / 2
            now |= {name for name, button in self.BUTTONS.items() if buttons[button]}
        for name, value in moves.items():
            setattr(wish, name, float(np.clip(value, -1, 1)))
        new = self.pressed(now)
        if "ahead" in new or "side" in new:
            wish.push = (PUSH * ("ahead" in new), PUSH * ("side" in new))
        wish.restart = wish.restart or "restart" in new
        if "next" in new:  # só escreve quando muda: o painel também escolhe
            wish.controller = (wish.controller + 1) % len(CONTROLLERS)
        for number, key in enumerate(self.NUMBERS):
            if down(key):
                wish.controller = number
        return camera


def soften(value):
    """Tira a folga do centro sem dar um salto na borda dela."""
    return float(np.sign(value) * max(0.0, abs(value) - DEAD) / (1 - DEAD))


def scenery(name, scene):
    """O modelo que aparece na tela, com as peças do CAD. O da simulação é outro, mais leve."""
    if name == PARK:
        return park_model(cad=True)
    xml = leg_xml(cad=True)
    if scene is None:
        return mj.MjModel.from_xml_string(xml)
    model = mj.MjModel.from_xml_string(with_terrain(xml))
    fill(model, surface(scene))
    return model


class Window:
    """A janela do MuJoCo, com a câmera atrás do robô."""

    def __init__(self, name=PARK, scene=None, visible=True):
        if not glfw.init():
            raise SystemExit("Não consegui abrir a tela.")
        glfw.window_hint(glfw.VISIBLE, visible)
        self.window = glfw.create_window(1100, 720, "R180", None, None)
        glfw.make_context_current(self.window)
        glfw.swap_interval(1)
        self.model = scenery(name, scene)
        self.data, self.camera, self.orbit = mj.MjData(self.model), mj.MjvCamera(), 0.0
        self.camera.distance, self.camera.elevation, self.camera.azimuth = 0.75, -18, 0
        self.view = mj.MjvScene(self.model, maxgeom=2000)
        # As peças do CAD têm um milhão de triângulos, e cada um destes efeitos desenha tudo de novo
        self.view.flags[mj.mjtRndFlag.mjRND_REFLECTION] = self.view.flags[mj.mjtRndFlag.mjRND_SHADOW] = False
        self.context = mj.MjrContext(self.model, mj.mjtFontScale.mjFONTSCALE_150)

    def draw(self, now, turn, texts):
        pose = now.pose
        self.orbit += 2.5 * turn
        self.data.qpos[:] = pose
        mj.mj_kinematics(self.model, self.data)
        mj.mj_camlight(self.model, self.data)
        ahead_x, _, _, ahead_y = self.data.body("trunk").xmat[:4]
        yaw = float(np.degrees(np.arctan2(ahead_y, ahead_x)))
        behind = (yaw + self.orbit - self.camera.azimuth + 180) % 360 - 180
        self.camera.azimuth += 0.06 * behind  # acompanha devagar, para não enjoar
        self.camera.lookat[:] = 0.8 * self.camera.lookat + 0.2 * (pose[:3] - [0, 0, 0.03])
        mj.mjv_updateScene(self.model, self.data, mj.MjvOption(), None, self.camera, mj.mjtCatBit.mjCAT_ALL, self.view)
        first = self.view.ngeom
        mark(self.view, now.marker)
        for geom in self.view.geoms[first:self.view.ngeom]:
            geom.pos[2] += now.marker[3]
        area = mj.MjrRect(0, 0, *glfw.get_framebuffer_size(self.window))
        mj.mjr_render(area, self.view, self.context)
        fonts = {mj.mjtGridPos.mjGRID_TOP: mj.mjtFont.mjFONT_BIG}  # o aviso
        for place, (left, right) in texts.items():
            mj.mjr_overlay(fonts.get(place, mj.mjtFont.mjFONT_NORMAL), place, area, left, right, self.context)

    def show(self):
        glfw.swap_buffers(self.window)
        glfw.poll_events()

    def open(self):
        return not glfw.window_should_close(self.window) and glfw.get_key(self.window, glfw.KEY_ESCAPE) != glfw.PRESS

    def close(self):
        self.context.free()
        glfw.terminate()


HELP = tuple("\n".join(column) for column in zip(
    ("anda e gira", "direcional esquerdo ou W S A D"), ("pernas", "gatilhos ou E Q"),
    ("camera", "direcional direito"), ("controlador", "Y, ou 1 rede, 2 LQR, 3 PID"),
    ("recomeca", "A ou R"), ("empurra", "X, B ou espaco"), ("sai", "Esc")))


HALTED = "MOTORES DESLIGADOS: {}\nRecomeca sozinho depois da queda."
MISSING = "PLACA NAO ENCONTRADA\nSimulando sem controlador. Volta sozinho quando a placa ligar.", ""


def falls(panel):
    return ", ".join(f"{name} {count}" for name, count in zip(CONTROLLERS, panel.falls))


def warning(now):
    if not now.connected:
        return MISSING
    return (HALTED.format(now.halt), "") if now.halt else ("", "")


def texts(drive, hands, now):
    """A letra do MuJoCo não tem acentos."""
    state = "CAIU" if now.fell else "controle pronto" if hands.ready else "centre os direcionais, ou use o teclado"
    status = (("controlador", now.controller), ("placa", drive.board.name if now.connected else "nao encontrada"),
              ("estado", state), ("piso", now.place),
              ("velocidade pedida", f"{now.target[3]:+.2f} m/s"), ("perna", f"{1000 * now.target[5]:.0f} mm"),
              ("quedas", falls(drive.panel)))
    return {mj.mjtGridPos.mjGRID_TOPLEFT: tuple("\n".join(column) for column in zip(*status)),
            mj.mjtGridPos.mjGRID_BOTTOMLEFT: HELP,
            mj.mjtGridPos.mjGRID_TOP: warning(now)}


def arguments():
    parser = argparse.ArgumentParser(description="Pilote o robô simulado com o controlador em C equilibrando.")
    add_link(parser)
    parser.add_argument("--cena", default=PARK, choices=[*WORLDS, *(kind for kind in HARDEST if kind != FLAT)])
    parser.add_argument("--defeitos", action="store_true",
                        help="motor real: atrito seco, bateria, atraso e rodas desiguais")
    return parser.parse_args()


def main():
    options = arguments()
    drive = Drive(connect(options), options.cena, real=options.defeitos)
    window = Window(options.cena, drive.scene)
    hands, task = Hands(window.window), threading.Thread(target=drive.run, daemon=True)
    task.start()
    try:
        while window.open() and not drive.stop.is_set():
            turn = hands.read(drive.wish)
            if now := drive.look():
                window.draw(now, turn, texts(drive, hands, now))
            window.show()
    finally:
        drive.stop.set()
        task.join(timeout=2)
        window.close()
        drive.board.close()
    if drive.error:
        raise SystemExit(f"Parou: {drive.error}")
    print(f"Quedas: {falls(drive.panel)}. "
          f"{drive.panel.late} decisões acima de 8 ms, {drive.board.retries} repetidas.")


if __name__ == "__main__":
    main()
