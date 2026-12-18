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

# Serve dist/xeus/ at <base_url>/xeus/, which is where @jupyterlite/xeus-extension
# fetches kernels.json, kernel.json and the kernel resources from. This avoids
# overriding Jupyter Server's own static_path/static_url_prefix (/static/).
_xeus_dir = os.path.join(os.path.dirname(os.path.realpath(__file__)), "dist", "xeus")
_xeus_handlers = types.ModuleType("hybrid_kernels_xeus_handlers")
_xeus_handlers.default_handlers = [
    (r"/xeus/(.*)", StaticFileHandler, {"path": _xeus_dir}),
]
sys.modules[_xeus_handlers.__name__] = _xeus_handlers
c.ServerApp.extra_services = [_xeus_handlers.__name__]
