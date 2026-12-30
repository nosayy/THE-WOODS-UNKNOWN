"""Local test-only WebSocket relay for check-coop-browser.py --relay."""
from pathlib import Path
import sys
import json
from aiohttp import web

root=Path(sys.argv[1]).resolve()
port=int(sys.argv[2])
peers={}
async def relay(request):
    ws=web.WebSocketResponse()
    await ws.prepare(request)
    peer_id=None
    try:
        async for message in ws:
            if message.type!=web.WSMsgType.TEXT:
                continue
            data=json.loads(message.data)
            if data.get("kind")=="register":
                peer_id=data.get("id")
                peers[peer_id]=ws
            elif peer_id and data.get("from")==peer_id:
                target=peers.get(data.get("to"))
                if target and not target.closed:
                    await target.send_str(message.data)
    finally:
        if peers.get(peer_id) is ws:
            peers.pop(peer_id,None)
    return ws

async def index(_request):
    return web.FileResponse(root/"index.html")

app=web.Application()
app.router.add_get("/relay",relay)
app.router.add_get("/",index)
app.router.add_static("/",root)
web.run_app(app,host="127.0.0.1",port=port,print=None)
