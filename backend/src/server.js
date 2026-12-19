import http from 'node:http';
import {Server} from 'socket.io';
import {config} from './config.js';
import {openStore} from './store.js';
import {createApp} from './app.js';
import {seedDemo} from './seed-data.js';
const db=await openStore(config);
if(config.demo)await seedDemo(db);
let io;
const {app,userFromToken}=createApp(db,config,(id,event,data)=>io?.to('user:'+id).emit(event,data));
const server=http.createServer(app);
io=new Server(server,{cors:{origin:config.origin,credentials:true},maxHttpBufferSize:1e5});
io.use(async(socket,next)=>{try{const user=await userFromToken(socket.handshake.auth.token);socket.data.userId=user._id;next();}catch{next(Error('Unauthorized'));}});
io.on('connection',socket=>socket.join('user:'+socket.data.userId));
server.listen(config.port,()=>console.log('SoloMate API listening at http://localhost:'+config.port+' | '+(config.mongo?'MongoDB':'Local demo storage')));
async function stop(){io.close();server.close();await db.close();process.exit(0);}
process.on('SIGINT',stop);process.on('SIGTERM',stop);
