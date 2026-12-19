import {config} from './config.js';
import {openStore} from './store.js';
import bcrypt from 'bcryptjs';
const {ADMIN_EMAIL,ADMIN_PASSWORD,ADMIN_NAME='SoloMate Admin'}=process.env;
if(!ADMIN_EMAIL||!ADMIN_PASSWORD||ADMIN_PASSWORD.length<14||Buffer.byteLength(ADMIN_PASSWORD)>72)throw Error('Set ADMIN_EMAIL and ADMIN_PASSWORD (14–72 bytes).');
const db=await openStore(config);
try{await db.tx(async s=>{if(await s.one('users',{email:ADMIN_EMAIL.trim().toLowerCase()}))throw Error('Email already exists');await s.insert('users',{name:ADMIN_NAME,email:ADMIN_EMAIL.trim().toLowerCase(),passwordHash:await bcrypt.hash(ADMIN_PASSWORD,12),city:'Kerala',bio:'',interests:[],languages:[],travelStyle:'backpacking',role:'admin',active:true,discoverable:false,adult:true});});console.log('Admin created.');}finally{await db.close();}
