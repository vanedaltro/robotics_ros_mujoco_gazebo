"""Conversa com o controlador do ESP32: pela USB, pelo Wi-Fi ou com o mesmo código em C compilado no computador.

As mensagens estão descritas em firmware/controlador/src/protocolo.h.
"""

import ctypes
import shutil
import socket
import struct
import subprocess
import tempfile
import time
from binascii import crc_hqx
from collections import namedtuple
from pathlib import Path

import numpy as np

from .export_c import FOLDER

START, STEP, OUTPUT, ERROR, HALF = 1, 2, 3, 4, 5
NETWORK, CONTROLLERS = 0, ("rede", "LQR", "PID")  # na ordem de protocolo.h
MARK = b"\xa5\x5a"
BAUD, PORT = 921_600, 5179
BOOT = 0.8  # segundos até o controlador responder depois de ligar
DATA = "rede_dados.h", "controle_dados.h", "classicos_dados.h"  # gerados por sim.export_c
PORTABLE = "classicos.c", "controle.c", "rede.c", "protocolo.c", "sessao.c"  # o que também roda no computador
TRIES, WAIT = 5, 0.05  # tentativas por passo e segundos de espera em cada uma

Reply = namedtuple("Reply", "step controller action torque servo micros")


def frame(kind, content):
    body = bytes([kind, len(content)]) + content
    return MARK + body + struct.pack(">H", crc_hqx(body, 0xFFFF))


def parse(data):
    """O primeiro quadro correto em data e o que sobra depois dele. Sem quadro completo, devolve None e o resto."""
    while (at := data.find(MARK)) >= 0:
        data = data[at:]
        if len(data) < 4 or len(data) < (size := data[3] + 6):
            return None, data
        if crc_hqx(data[2:size], 0xFFFF) == 0:
            return (data[2], data[4:size - 2]), data[size:]
        data = data[2:]
    return None, data[-1:]


def floats(*values):
    return np.concatenate([np.ravel(v) for v in values]).astype("<f4").tobytes()


class Board:
    """Um ensaio com a placa. Quem herda define _send, _receive e o nome."""

    def __init__(self):
        self.step, self.retries, self.pending = 0, 0, b""
        self.choice = NETWORK  # quem deve decidir. Pode mudar no meio do ensaio
        self.waited = 0.0  # segundos esperando a placa. Quem mede zera

    def start(self, reading, request, servo):
        self.step = 0
        return self._ask(frame(START, struct.pack("<I", self.choice) + floats(reading, request, servo)))

    def advance(self, readings, request):
        self.step += 1
        return self._ask(frame(STEP, struct.pack("<2I", self.step, self.choice) + floats(readings, request)))

    def half(self, reading):
        """A leitura do meio do passo. Só os clássicos usam: eles decidem a cada 4 ms."""
        self.step += 1
        return self._ask(frame(HALF, struct.pack("<I", self.step) + floats(reading)))

    def _ask(self, message):
        """Repetir é seguro: a placa reconhece o número do passo e manda a mesma resposta."""
        before = time.perf_counter()
        for attempt in range(TRIES):
            self.retries += attempt > 0
            self._send(message)
            if reply := self._listen(time.perf_counter() + WAIT):
                self.waited += time.perf_counter() - before
                return reply
        raise TimeoutError(f"{self.name} não respondeu ao passo {self.step}. O controlador está gravado nela?")

    def _listen(self, until):
        while time.perf_counter() < until:
            self.pending += self._receive()
            while True:
                message, self.pending = parse(self.pending)
                if message is None:
                    break
                kind, content = message
                if kind == ERROR:
                    raise RuntimeError(f"{self.name} perdeu o ensaio: parou no passo {struct.unpack('<I', content)[0]}")
                if kind == OUTPUT and (reply := decode(content)).step == self.step:
                    return reply
        return None

    def close(self):
        pass


def decode(content):
    step, controller, *values, micros = struct.unpack("<2I12fI", content)
    commands = np.reshape(values[4:], (2, 4))  # uma linha por período de 4 ms
    return Reply(step, controller, np.array(values[:4]), commands[:, :2], commands[:, 2:], micros)


class Usb(Board):
    def __init__(self, port):
        import serial  # só quem usa a placa precisa do pyserial

        super().__init__()
        self.name, self.line = f"USB {port}", serial.Serial()
        self.line.port, self.line.baudrate, self.line.timeout = port, BAUD, 0.002
        self.line.dtr = self.line.rts = False
        self.line.open()
        time.sleep(BOOT)  # abrir a porta pode reiniciar a placa
        self.line.reset_input_buffer()

    def _send(self, message):
        self.line.write(message)

    def _receive(self):
        return self.line.read(max(1, self.line.in_waiting))

    def close(self):
        self.line.close()


class Wifi(Board):
    def __init__(self, address, port=PORT):
        super().__init__()
        self.name = f"Wi-Fi {address}"
        self.line = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        self.line.connect((address, port))
        self.line.settimeout(0.002)

    def _send(self, message):
        self.line.send(message)

    def _receive(self):
        try:
            return self.line.recv(512)
        except (TimeoutError, ConnectionRefusedError):
            return b""

    def close(self):
        self.line.close()


def build(folder, data):
    """Compila o controlador em folder e devolve a biblioteca. data troca os arquivos gerados: {nome: texto}."""
    here = Path(folder)
    (here / "src").mkdir()
    shutil.copy(FOLDER.parent / "computador.c", here)
    for name in (*PORTABLE, *(n.replace(".c", ".h") for n in PORTABLE), "conta.h"):
        shutil.copy(FOLDER / name, here / "src")
    for name in DATA:
        if name not in data and not (FOLDER / name).exists():
            raise SystemExit(f"Falta {name}. Rode antes: python -m sim.export_c")
        (here / "src" / name).write_text(data.get(name) or (FOLDER / name).read_text())
    library = here / "controlador.so"
    sources = [here / "computador.c", *(here / "src" / name for name in PORTABLE)]
    subprocess.run(["cc", "-std=gnu11", "-O2", "-Wall", "-Wextra", "-Werror", "-shared", "-fPIC", *map(str, sources),
                    "-o", str(library), "-lm"], check=True)
    code = ctypes.CDLL(str(library))
    code.computador_atende.restype = ctypes.c_size_t
    code.computador_atende.argtypes = ctypes.c_char_p, ctypes.c_size_t, ctypes.c_char_p
    return code


class Local(Board):
    """Sem placa: o mesmo C, no computador. Cada objeto carrega a sua cópia."""

    name = "computador"

    def __init__(self, data=None):
        super().__init__()
        self.folder = tempfile.TemporaryDirectory()
        self.code, self.answer = build(self.folder.name, data or {}), ctypes.create_string_buffer(261)

    def _send(self, message):
        size = self.code.computador_atende(message, len(message), self.answer)
        self.reply = self.answer.raw[:size]

    def _receive(self):
        reply, self.reply = self.reply, b""
        return reply

    def inputs(self):
        """As 296 entradas que o C montou na última decisão."""
        values = (ctypes.c_float * 296)()
        self.code.computador_entrada(values)
        return np.array(values)

    def close(self):
        self.folder.cleanup()
