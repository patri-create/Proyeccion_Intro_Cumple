#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Servidor local para ver el briefing mientras se trabaja en él.

Igual que `python3 -m http.server`, pero pidiendo al navegador que no
guarde nada en caché. Así cualquier cambio en el HTML, el CSS, el JS o
los sonidos se ve recargando sin más, sin Cmd+Shift+R y sin tener que
tocar números de versión.

    python3 tools/servidor.py

y abre http://localhost:8001

Usa el 8001 (y no el 8000, como Cumple) para poder tener los dos
abiertos a la vez. Para parar, Ctrl+C.
"""

import http.server
import os
import socketserver

PUERTO = 8001
RAIZ = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')


class SinCache(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=os.path.abspath(RAIZ), **kwargs)

    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
        self.send_header('Pragma', 'no-cache')
        self.send_header('Expires', '0')
        super().end_headers()

    def log_message(self, formato, *args):
        # Solo los errores: el registro de cada archivo no aporta nada
        if args and str(args[1]).startswith(('4', '5')):
            super().log_message(formato, *args)


class Reutilizable(socketserver.TCPServer):
    allow_reuse_address = True


if __name__ == '__main__':
    with Reutilizable(('', PUERTO), SinCache) as servidor:
        print(f'Briefing en http://localhost:{PUERTO}')
        print('Sin caché: recarga normal y verás los cambios. Ctrl+C para parar.')
        try:
            servidor.serve_forever()
        except KeyboardInterrupt:
            print('\nServidor parado.')
