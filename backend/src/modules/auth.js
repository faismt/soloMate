import {Router} from 'express';
import {z} from 'zod';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import {ApiError,check,ownUser,reply,str,parse} from '../core.js';
const hash=s=>crypto.createHash('sha256').update(s).digest('hex');
const email=z.string().trim().email().max(180).transform(v=>v.toLowerCase());
const password=z.string().min(10).max(72).refine(v=>Buffer.byteLength(v)<=72,'Password must be at most 72 bytes');
export function authModule(db,cfg){
 const router=Router();
 const access=u=>jwt.sign({sub:u._id},cfg.secret,{expiresIn:'15m',issuer:'solomate',audience:'solomate-web'});
 const cookie=(res,value,maxAge)=>res.cookie('sm_refresh',value,{httpOnly:true,sameSite:'strict',secure:cfg.production,path:'/api/v1/auth',maxAge});
 const getCookie=req=>req.headers.cookie?.split(';').map(x=>x.trim()).find(x=>x.startsWith('sm_refresh='))?.slice(11);
 const session=async(store,u)=>{const token=crypto.randomBytes(48).toString('base64url');await store.insert('sessions',{userId:u._id,tokenHash:hash(token),expiresAt:new Date(Date.now()+7*864e5).toISOString()});return token;};
 const userFromToken=async token=>{try{const c=jwt.verify(token,cfg.secret,{issuer:'solomate',audience:'solomate-web',algorithms:['HS256']});return check(await db.one('users',{_id:c.sub,active:true}),401,'Session invalid');}catch{throw new ApiError(401,'Session invalid or expired');}};
 const auth=async(req,res,next)=>{const header=req.headers.authorization||'';check(header.startsWith('Bearer '),401,'Sign in required');req.user=await userFromToken(header.slice(7));next();};
 const staff=(req,res,next)=>{check(['admin','tour_manager'].includes(req.user.role),403,'Staff access required');next();};
 const admin=(req,res,next)=>{check(req.user.role==='admin',403,'Admin access required');next();};
 router.post('/register',async(req,res)=>{const x=parse(z.object({name:str(80),email,password,city:str(80),adult:z.literal(true)}),req.body);const result=await db.tx(async s=>{check(!await s.one('users',{email:x.email}),409,'Email already registered');const u=await s.insert('users',{name:x.name,email:x.email,passwordHash:await bcrypt.hash(x.password,12),city:x.city,bio:'',interests:[],languages:[],travelStyle:'backpacking',role:'traveler',active:true,discoverable:true,adult:true});return {u,token:await session(s,u)};});cookie(res,result.token,7*864e5);reply(res,{accessToken:access(result.u),user:ownUser(result.u)},201);});
 router.post('/login',async(req,res)=>{const x=parse(z.object({email,password:z.string().min(1).max(72)}),req.body);const u=await db.one('users',{email:x.email,active:true});check(u&&await bcrypt.compare(x.password,u.passwordHash),401,'Invalid email or password');const token=await db.tx(s=>session(s,u));cookie(res,token,7*864e5);reply(res,{accessToken:access(u),user:ownUser(u)});});
 router.post('/refresh',async(req,res)=>{const token=getCookie(req);check(token,401,'No refresh session');const result=await db.tx(async s=>{const old=await s.one('sessions',{tokenHash:hash(token)});check(old&&new Date(old.expiresAt)>new Date(),401,'Session expired');const u=check(await s.one('users',{_id:old.userId,active:true}),401,'Session invalid');await s.remove('sessions',old._id);return {u,token:await session(s,u)};});cookie(res,result.token,7*864e5);reply(res,{accessToken:access(result.u),user:ownUser(result.u)});});
 router.post('/logout',async(req,res)=>{const token=getCookie(req);if(token)await db.tx(async s=>{const old=await s.one('sessions',{tokenHash:hash(token)});if(old)await s.remove('sessions',old._id);});cookie(res,'',0);reply(res,{});});
 router.get('/me',auth,(req,res)=>reply(res,ownUser(req.user)));
 return {router,auth,staff,admin,userFromToken};
}
