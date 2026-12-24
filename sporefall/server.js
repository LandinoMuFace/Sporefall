const http = require('http');
const fs = require('fs');
const path = require('path');
const WebSocket = require('ws');
const root = path.join(__dirname, 'public');
const mime = {'.html':'text/html','.css':'text/css','.js':'text/javascript'};
const server = http.createServer((req,res)=>{
  let file = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (req.url === '/') file = path.join(root,'index.html');
  if (!file.startsWith(root)) { res.writeHead(403); return res.end(); }
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404);return res.end('Not found');}
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(data);});
});
const wss = new WebSocket.Server({server});
const rooms = new Map();
const code = () => Math.random().toString(36).slice(2,7).toUpperCase();
function send(ws,obj){if(ws.readyState===WebSocket.OPEN)ws.send(JSON.stringify(obj))}
function broadcast(room,obj){for(const c of room.clients)send(c,obj)}
wss.on('connection',ws=>{
  ws.on('message',raw=>{
    let m;try{m=JSON.parse(raw)}catch{return}
    if(m.t==='host'||m.t==='join'){
      let id=code(),key=m.t==='host'?code():(m.code||'').toUpperCase();
      if(m.t==='host')rooms.set(key,{clients:new Set(),players:{}});
      const room=rooms.get(key);if(!room){send(ws,{t:'error',message:'Room not found. Check the code and try again.'});return}
      if(room.clients.size>=4){send(ws,{t:'error',message:'That room is full (4 players maximum).'});return}
      ws.room=key;ws.id=id;ws.name=(m.name||'WANDERER').slice(0,14);room.clients.add(ws);
      room.players[id]={id,name:ws.name,x:480,y:300,hp:100,depth:1};send(ws,{t:'joined',code:key,id});
      broadcast(room,{t:'players',players:Object.values(room.players)});return;
    }
    if(m.t==='state'&&ws.room){let room=rooms.get(ws.room);if(!room)return;room.players[ws.id]={id:ws.id,name:ws.name,x:m.x,y:m.y,hp:m.hp,depth:m.depth};broadcast(room,{t:'players',players:Object.values(room.players)})}
  });
  ws.on('close',()=>{if(!ws.room)return;let r=rooms.get(ws.room);if(!r)return;r.clients.delete(ws);delete r.players[ws.id];if(!r.clients.size)rooms.delete(ws.room);else broadcast(r,{t:'players',players:Object.values(r.players)})});
});
const PORT=process.env.PORT||3000;
server.listen(PORT,()=>console.log(`Sporefall running at http://localhost:${PORT}`));
