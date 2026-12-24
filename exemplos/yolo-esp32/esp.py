"""Conversa com a placa: manda uma foto de 128 x 96, recebe as caixas."""
import struct, threading, time, zlib

import numpy as np
import serial
from serial.tools import list_ports

FOTO = 128 * 96



def achar_porta():
    """A única porta USB com cara de ESP32. Com mais de uma, você escolhe."""
    portas = [p.device for p in list_ports.comports() if p.vid is not None]
    if len(portas) != 1:
        raise RuntimeError(f"achei {len(portas)} portas USB {portas}: passe a sua como argumento")
    return portas[0]


class Placa:
    def __init__(self, porta=None):
        porta = porta or achar_porta()
        self.s = serial.Serial(); s = self.s
        self.manda, self.recebe = threading.Lock(), threading.Lock()
        s.port, s.baudrate, s.timeout, s.dtr, s.rts = porta, 921600, 2, False, False      # dtr e rts soltos: abrir não segura a placa em reset
        s.exclusive = True; s.open()
        s.rts = True; time.sleep(0.1); s.rts = False
        fim, recebido = time.time() + 4, b""
        while b"PRONTO" not in recebido and time.time() < fim:
            recebido += s.read(s.in_waiting or 1)
        if b"PRONTO" not in recebido:
            raise RuntimeError("a placa não respondeu: o programa do YOLO está gravado nela?")
        self.aviso = (b"PRONTO" + recebido.split(b"PRONTO")[1] + s.readline()).decode(errors="replace").strip()

    def _ler(self, n):
        d = self.s.read(n)
        if len(d) != n:
            self.s.reset_input_buffer()
            raise TimeoutError("a placa demorou demais")
        return d

    def _pedir(self, nome, foto):
        assert len(foto) == FOTO
        self.s.write(nome + foto + struct.pack("<I", zlib.crc32(foto)))

    def _tempo(self):
        r = self._ler(4)
        if r not in (b"CAIX", b"NUMS"):
            time.sleep(0.5); self.s.reset_input_buffer()
            raise ValueError("a conversa com a placa se perdeu; recomecei")
        return struct.unpack("<I", self._ler(4))[0]

    def caixas(self, foto):
        """[(nota, x0, y0, x1, y1)] em fração da foto, e o tempo da rede em µs.

        Pode ser chamada por duas threads: a segunda foto viaja enquanto a placa calcula a primeira.
        """
        self.manda.acquire()
        try:
            self._pedir(b"FOTO", foto)
            self.recebe.acquire()             # pega a vez de ouvir antes de deixar outro falar: as respostas saem na ordem
        finally:
            self.manda.release()
        try:
            us = self._tempo()
            n = struct.unpack("<I", self._ler(4))[0]
            return [struct.unpack("<5f", self._ler(20)) for _ in range(min(n, 10))], us
        finally:
            self.recebe.release()

    def numeros(self, foto):
        self._pedir(b"CRUS", foto); us = self._tempo()
        return np.frombuffer(self._ler(960), np.float32), us
