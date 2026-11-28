// Small RFC6455 subset: text frames from browsers; server never accepts unmasked frames.
import {createHash} from 'node:crypto';
export function accept(req,socket,head,onMessage,onClose){
  const key=req.headers['sec-websocket-key'];if(req.headers.upgrade?.toLowerCase()!=='websocket'||req.headers['sec-websocket-version']!=='13'||typeof key!=='string'||Buffer.from(key,'base64').length!==16){socket.destroy();return null;}
  const digest=createHash('sha1').update(key+'258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: '+digest+'\r\n\r\n');
  let buf=Buffer.alloc(0),closed=false;socket.setNoDelay(true);socket.setTimeout(0);
  function frame(op,data){if(closed||socket.destroyed)return;if(socket.writableLength>512*1024){socket.destroy();return;}data=Buffer.from(data);let h;if(data.length<126){h=Buffer.from([128|op,data.length]);}else if(data.length<65536){h=Buffer.alloc(4);h[0]=128|op;h[1]=126;h.writeUInt16BE(data.length,2);}else{h=Buffer.alloc(10);h[0]=128|op;h[1]=127;h.writeBigUInt64BE(BigInt(data.length),2);}socket.write(Buffer.concat([h,data]));}
  const ws={send:o=>frame(1,JSON.stringify(o)),close:()=>{if(!closed){frame(8,Buffer.from([3,232]));socket.end();setTimeout(()=>socket.destroy(),500).unref();}},ping:()=>frame(9,Buffer.alloc(0))};
  function finish(){if(closed)return;closed=true;onClose(ws);}
  function consume(data){if(closed)return;buf=Buffer.concat([buf,data]);if(buf.length>128*1024){socket.destroy();return;}while(buf.length>=2){const a=buf[0],b=buf[1],op=a&15;let len=b&127,off=2;if(!(a&128)||(a&112)||!(b&128)||![1,8,9,10].includes(op)){socket.destroy();return;}if(len===126){if(buf.length<4)return;len=buf.readUInt16BE(2);off=4;}else if(len===127){socket.destroy();return;}if(len>8192||(op>=8&&len>125)){socket.destroy();return;}if(buf.length<off+4+len)return;const mask=buf.subarray(off,off+4);const d=Buffer.from(buf.subarray(off+4,off+4+len));buf=buf.subarray(off+4+len);for(let i=0;i<d.length;i++)d[i]^=mask[i%4];if(op===8){ws.close();return;}if(op===9){frame(10,d);continue;}if(op===10)continue;try{onMessage(JSON.parse(d.toString('utf8')),ws);}catch{ws.send({t:'error',message:'잘못된 메시지'});}}}
  socket.on('data',consume);socket.on('error',()=>socket.destroy());socket.on('close',finish);if(head?.length)queueMicrotask(()=>consume(head));return ws;
}
