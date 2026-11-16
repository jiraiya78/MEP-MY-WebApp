#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Win7 / Python 3.8+ launcher for WebApp Utility (no timeout.exe needed)."""
from __future__ import print_function

import os
import sys
import threading
import time
import webbrowser

try:
    from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
except ImportError:
    from http.server import HTTPServer, SimpleHTTPRequestHandler
    from socketserver import ThreadingMixIn

    class ThreadingHTTPServer(ThreadingMixIn, HTTPServer):
        daemon_threads = True


HOST = "127.0.0.1"
PORT = 8080


def main():
    root = os.path.dirname(os.path.abspath(__file__))
    os.chdir(root)

    index_path = os.path.join(root, "index.html")
    if not os.path.isfile(index_path):
        print("  ERROR: index.html not found next to start.py")
        print("  Make sure you copied the full WebApp Utility folder.")
        return 1

    url = "http://%s:%d/" % (HOST, PORT)

    try:
        httpd = ThreadingHTTPServer((HOST, PORT), SimpleHTTPRequestHandler)
    except OSError as exc:
        print("  ERROR: could not bind %s:%d (%s)" % (HOST, PORT, exc))
        print("  Is another server already using port %d?" % PORT)
        return 1

    def open_browser():
        time.sleep(0.8)
        try:
            webbrowser.open(url)
        except Exception:
            pass

    opener = threading.Thread(target=open_browser)
    opener.daemon = True
    opener.start()

    print("")
    print("  WebApp Utility — serving from:")
    print("    %s" % root)
    print("  Open: %s" % url)
    print("  Press Ctrl+C to stop.")
    print("")

    try:
        httpd.serve_forever()
    except KeyboardInterrupt:
        print("\n  Stopped.")
    finally:
        try:
            httpd.server_close()
        except Exception:
            pass
    return 0


if __name__ == "__main__":
    sys.exit(main() or 0)
