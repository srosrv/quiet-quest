#!/usr/bin/env python3
"""Dev-only static server with caching turned off (the app itself needs no server)."""
import http.server
import sys


class NoCache(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


class Server(http.server.ThreadingHTTPServer):
    request_queue_size = 128   # the page asks for ~50 scripts at once; the default backlog of 5 drops some
    daemon_threads = True


port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
Server(("127.0.0.1", port), NoCache).serve_forever()
