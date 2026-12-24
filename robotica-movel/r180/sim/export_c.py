"""Escreve a rede quantizada em C, só com inteiros, para rodar no ESP32.

python -m sim.export_c     # menos de 1 minuto

Grava em firmware/controlador/src os pesos (rede_dados.h) as medidas do robô (controle_dados.h) e
os ganhos do LQR e do PID (classicos_dados.h).
Em firmware/rede_esp32/src vai a rede original em 32 bits, com entradas e respostas certas, para o teste de tempo.
"""

from concurrent.futures import ProcessPoolExecutor

import numpy as np

from . import imu_env, legs
from .body_bench import controller
from .body_env import HALF, MAX_SPEED, MAX_TURN, MIDDLE, SAFE, SLEW, SMOOTH, TURN
from .imu_exam import LQR
from .memory_env import SPAN
from .model import ROOT
from .quantize import CASES, FINALIST, Quantized, exponents, layers, recordings, signals
from .rl_env import LIMIT, TICKS
from .sensor_bench import kd, kp, period, radius, theta_eq, track
from .single_env import NEAR
from .terrain_env import SLIP

FOLDER = ROOT / "firmware" / "controlador" / "src"
TIMING = ROOT / "firmware" / "rede_esp32" / "src"
PID = "imu pid 24 2 3 8"  # o melhor de politicas/arena.json
SAMPLES = 8
OFFSET = 128  # somado aos pesos de 8 bits. rede.c desconta


def whole(x, exponent):
    return np.round(np.asarray(x) / 2.0**exponent).astype(int)


def array(kind, name, values):
    values = np.ravel(values)
    text = [f"{v:.9e}f" for v in values] if kind == "float" else [str(v) for v in values]
    lines = [", ".join(text[i:i + 16]) for i in range(0, len(text), 16)]
    return f"static const {kind} {name}[{len(text)}] = {{\n" + ",\n".join(lines) + "};\n"


TOP = "// Gerado por python -m sim.export_c. Não edite.\n#pragma once\n#include <stdint.h>\n"


def defines(pairs):
    return "".join(f"#define {name} {f'{value:.9e}f' if isinstance(value, float) else value}\n"
                   for name, value in pairs.items())


def robot_header():
    """As constantes de body_env, imu_env e single_env que o controlador repete em C."""
    speed = imu_env.SpeedFilter()
    numbers = dict(
        PERIODO=period, DECISAO=TICKS * period, RAIO=radius, BITOLA=track, DESACORDO=SLIP, EQUILIBRIO=theta_eq,
        TORQUE_MAX=LIMIT, TORQUE_GIRO=TURN, VELOCIDADE_MAX=MAX_SPEED, GIRO_MAX=MAX_TURN,
        SERVO_MIN=legs.LOW, SERVO_MAX=legs.HIGH, SERVO_SEGURO=SAFE, SERVO_MEIO=MIDDLE, SERVO_METADE=HALF,
        SERVO_PASSO=SLEW, SERVO_SUAVE=SMOOTH, PERNA_CURTA=legs.SHORT, PERNA_LONGA=legs.LONG,
        IMU_ALTURA=imu_env.BOARD[2], GRAUS_6=np.radians(6), GRAUS_20=np.radians(20),
        FILTRO_GANHO=speed.gain, FILTRO_APRENDE=speed.learn, FILTRO_LIMITE=speed.gate)
    counts = dict(FILTRO_PACIENCIA=speed.patience, TABELA=len(legs.TABLE_Q))
    return (TOP + defines({name: float(value) for name, value in numbers.items()}) + defines(counts)
            + array("float", "SOMA_MAX", SPAN) + array("float", "PERTO", NEAR)
            + array("float", "TABELA_CANELA", legs.TABLE_SHIN) + array("float", "TABELA_PERNA", legs.TABLE_LENGTH))


def classic_header():
    """Os ganhos do LQR e do PID das provas, tirados dos próprios controladores em Python."""
    env = imu_env.ImuEnv()
    lqr, pid = controller(LQR)(env), controller(PID)(env)
    schedule, loop = lqr.base.schedule, pid.loop.cfg
    numbers = dict(
        PERIODO=period, TORQUE_MAX=LIMIT, TORQUE_GIRO=TURN, SERVO_MEIO=MIDDLE, SERVO_METADE=HALF,
        PERNA_CURTA=legs.SHORT, PERNA_LONGA=legs.LONG, RUMO_KP=kp, RUMO_KD=kd,
        LQR_ALAVANCA=lqr.base.lever, LQR_KI=lqr.gain, LQR_SOMA_MAX=SPAN[0],
        PID_POSICAO=pid.position, PID_VELOCIDADE_MAX=0.35, PID_VELOCIDADE_KP=loop["speed_kp_rad_s_m"],
        PID_VELOCIDADE_KI=loop["speed_ki_rad_m"], PID_INCLINA_MAX=np.radians(loop["pitch_offset_limit_deg"]),
        PID_KP=loop["pitch_kp_Nm_rad"], PID_KD=loop["pitch_kd_Nm_s_rad"],
        PID_FILTRO=-np.expm1(-loop["pitch_period_s"] / loop["gyro_filter_s"]))
    return (TOP + defines({name: float(value) for name, value in numbers.items()})
            + defines(dict(PERNAS=len(schedule.lengths), PID_CADA=pid.every))
            + array("float", "EQUILIBRIOS", schedule.equilibria) + array("float", "LQR_GANHOS", schedule.gains))


def real_header(net, inputs):
    out = [TOP, defines(dict(EXEMPLOS=len(inputs)))]
    for i, (weight, bias) in enumerate(layers()):
        out += [array("float", f"REAIS{i + 1}", weight), array("float", f"DESVIOS_REAIS{i + 1}", bias)]
    out += [array("float", "EXEMPLO_ENTRADA", inputs), array("float", "EXEMPLO_ACAO", net.predict(inputs)[0])]
    return "".join(out)


def header(net):
    """Constantes e pesos. `*_PASSO` é o expoente do passo: valor = inteiro · 2^passo."""
    signal = net.exponents
    entering = signal["entrada"], signal["elu 1"], signal["elu 2"]
    totals = [weight + entry for weight, entry in zip(net.steps, entering)]
    out = [TOP, defines(dict(
        ENTRADAS=296, OCULTA=256, ACOES=4, SOMA1_PASSO=signal["soma 1"], ELU1_PASSO=signal["elu 1"],
        SOMA2_PASSO=signal["soma 2"], ELU2_PASSO=signal["elu 2"],
        CONTA1_PASSO=totals[0], CONTA2_PASSO=totals[1], CONTA3_PASSO=totals[2]))]
    out.append(array("float", "ESCALA", np.broadcast_to(net.scale, 296) / 2.0 ** signal["entrada"]))
    for i, (weight, bias) in enumerate(net.weights):
        kind, extra = ("int16_t", 0) if i == 2 else ("uint8_t", OFFSET)
        out.append(array(kind, f"PESOS{i + 1}", whole(weight, net.steps[i]) + extra))
        out.append(array("int32_t", f"DESVIOS{i + 1}", whole(bias, totals[i])))
    # ELU dos negativos: de -16 a 0 em passos de 1/32, valores em 2^-15
    out.append(array("int16_t", "ELU", whole(np.expm1(np.arange(-512, 1) / 32), -15)))
    return "".join(out)


def finalist(tuning):
    bits = CASES[FINALIST]
    return Quantized(bits, exponents(bits, signals(tuning)))


def main():
    with ProcessPoolExecutor(5) as pool:
        tuning, check = recordings(pool)
    inputs = check[np.linspace(0, len(check) - 1, SAMPLES).astype(int)]
    net = finalist(tuning)
    (FOLDER / "rede_dados.h").write_text(header(net))
    (FOLDER / "controle_dados.h").write_text(robot_header())
    (FOLDER / "classicos_dados.h").write_text(classic_header())
    (TIMING / "rede_real_dados.h").write_text(real_header(net, inputs))


if __name__ == "__main__":
    main()
