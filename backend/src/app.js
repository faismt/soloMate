import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'node:path';
import fs from 'node:fs';
import {ZodError} from 'zod';
import {authModule} from './modules/auth.js';
import {travelModule} from './modules/travel.js';
import {socialModule} from './modules/social.js';
import {businessModule} from './modules/business.js';
import {check,reply} from './core.js';
export function createApp(db,cfg,emit=()=>{}){
 const app=express();app.disable('x-powered-by');
 app.use(helmet({contentSecurityPolicy:{directives:{'img-src':["'self'",'data:'],'style-src':["'self'","'unsafe-inline'",'https://fonts.googleapis.com'],'font-src':["'self'",'https://fonts.gstatic.com','data:'],'connect-src':["'self'",cfg.origin]}}}));
 app.use(cors({origin:cfg.origin,credentials:true}));
 app.use(express.json({limit:'128kb'}));
 app.use('/api',rateLimit({windowMs:60000,limit:240,standardHeaders:'draft-7',legacyHeaders:false}));
 app.use('/api/v1/auth',rateLimit({windowMs:60000,limit:35,standardHeaders:'draft-7',legacyHeaders:false}));
 app.use('/api',(req,res,next)=>{if(!['GET','HEAD','OPTIONS'].includes(req.method)&&req.headers.origin)check(req.headers.origin===cfg.origin||req.headers.origin===`${req.protocol}://${req.get('host')}`,403,'Origin not allowed');next();});
 const {router,auth,staff,admin,userFromToken}=authModule(db,cfg);
 app.get('/api/v1/openapi.json',(req,res)=>res.sendFile(path.join(import.meta.dirname,'openapi.json')));
 app.get('/api/v1/health',(req,res)=>reply(res,{status:'ok',storage:cfg.mongo?'mongodb':'local-demo',demo:cfg.demo}));
 app.use('/api/v1/auth',router);
 app.use('/api/v1',businessModule(db,auth,staff,admin));
 app.use('/api/v1',socialModule(db,auth,emit));
 app.use('/api/v1',travelModule(db,auth));
 app.use('/api',(req,res)=>res.status(404).json({success:false,message:'API route not found'}));
 const dist=path.resolve(import.meta.dirname,'../../frontend/dist/solomate/browser');
 if(fs.existsSync(dist)){app.use(express.static(dist));app.get(/.*/,(req,res)=>res.sendFile(path.join(dist,'index.html')));}
 app.use((err,req,res,next)=>{if(res.headersSent)return next(err);if(err instanceof ZodError)return res.status(400).json({success:false,message:err.issues.map(i=>i.path.join('.')+': '+i.message).join('; ')});const status=err.code===11000?409:err.status||500;if(status>=500)console.error('API request failed:',err.name);res.status(status).json({success:false,message:status>=500?'Internal server error':err.code===11000?'Record already exists':err.message});});
 return {app,userFromToken};
}
