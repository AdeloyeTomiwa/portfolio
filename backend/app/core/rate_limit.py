from slowapi import Limiter
from slowapi.util import get_remote_address

# Keyed by client IP. In production behind a proxy (Render/Railway), run uvicorn with
# --proxy-headers so request.client.host is the visitor's IP, not the proxy's.
# In-memory storage: fine for a single API instance.
limiter = Limiter(key_func=get_remote_address)
