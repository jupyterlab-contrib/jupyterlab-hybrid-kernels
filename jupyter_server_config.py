import os
import sys
import types

from tornado.web import StaticFileHandler

c.ServerApp.tornado_settings = {
  "headers": {
    "Cross-Origin-Opener-Policy": "same-origin",
    "Cross-Origin-Embedder-Policy": "require-corp"
  }
}

# Serve dist/extensions/ at <base_url>/extensions/ without overriding
# Jupyter Server's own static_path/static_url_prefix (/static/).
_extensions_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "dist", "extensions")
_extensions_handlers = types.ModuleType("hybrid_kernels_extensions_handlers")
_extensions_handlers.default_handlers = [
    (r"/extensions/(.*)", StaticFileHandler, {"path": _extensions_dir}),
]
sys.modules[_extensions_handlers.__name__] = _extensions_handlers
c.ServerApp.extra_services = [_extensions_handlers.__name__]
