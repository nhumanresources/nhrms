"""Development-only static server with React Router history fallback."""
import http.server
from pathlib import Path
from urllib.parse import urlsplit


class PreviewHandler(http.server.SimpleHTTPRequestHandler):
    def send_head(self):
        path = urlsplit(self.path).path
        local = Path(self.translate_path(path))
        # Keep standalone pages and assets intact. Missing assets stay 404.
        if not local.exists() and not Path(path).suffix:
            self.path = "/index.html"
        return super().send_head()


http.server.ThreadingHTTPServer.allow_reuse_address = True
with http.server.ThreadingHTTPServer(("0.0.0.0", 8080), PreviewHandler) as server:
    server.serve_forever()