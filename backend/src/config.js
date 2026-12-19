import dotenv from 'dotenv';
import crypto from 'node:crypto';
dotenv.config();
const production=process.env.NODE_ENV==='production';
const mongo=process.env.MONGODB_URI||'';
const secret=process.env.JWT_SECRET||crypto.randomBytes(48).toString('hex');
if(production&&(!mongo||!process.env.JWT_SECRET||secret.length<32||secret.startsWith('replace-'))) throw Error('Production requires MONGODB_URI and a strong JWT_SECRET.');
export const config={production,mongo,secret,port:Number(process.env.PORT||4000),origin:process.env.FRONTEND_ORIGIN||'http://localhost:4200',dataFile:process.env.DATA_FILE||'./data/solomate.json',demo:!production&&(process.env.DEMO_SEED==='true'||(!mongo&&process.env.DEMO_SEED!=='false'))};
