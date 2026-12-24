"""Demo: a câmera do Mac manda fotos para o ESP32 e mostra as caixas que ele devolve.

    python demo.py [porta]    depois abra http://localhost:8032 e clique em "Ligar a câmera"

As fotos vão do navegador para a placa pela USB. Nada é gravado nem sai do computador.
"""
import json, re, sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from esp import FOTO, Placa

AQUI = Path(__file__).parent
PORTA = 8032


class Pedido(BaseHTTPRequestHandler):
    def responder(self, tipo, corpo):
        self.send_response(200); self.send_header("Content-Type", tipo); self.send_header("Content-Length", str(len(corpo))); self.end_headers()
        self.wfile.write(corpo)

    def do_GET(self):
        if self.path != "/":
            return self.send_error(404)
        limiar = re.search(r"LIMIAR = ([\d.]+)f", (AQUI / "placa/src/pesos.h").read_text())[1]
        self.responder("text/html; charset=utf-8", (AQUI / "pagina.html").read_text().replace("= LIMIAR;", f"= {limiar};").encode())

    def do_POST(self):
        if self.path != "/foto" or self.headers.get("Content-Length") != str(FOTO):
            return self.send_error(400)
        foto = self.rfile.read(FOTO)
        try:
            caixas, us = placa.caixas(foto)
            r = {"caixas": caixas, "us": us}
        except (OSError, ValueError) as e:                # TimeoutError e SerialException são OSError
            r = {"erro": str(e)}
        self.responder("application/json", json.dumps(r).encode())

    def log_message(self, *_):
        pass


if __name__ == "__main__":
    placa = Placa(*sys.argv[1:2])
    print(placa.aviso, f"\nabra http://localhost:{PORTA} e clique em \"Ligar a câmera\"", flush=True)
    try:
        ThreadingHTTPServer(("127.0.0.1", PORTA), Pedido).serve_forever()
    except KeyboardInterrupt:
        pass
