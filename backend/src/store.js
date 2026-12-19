import mongoose from 'mongoose';
import {randomUUID} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
const S=String,N=Number,B=Boolean,M=mongoose.Schema.Types.Mixed;
const shapes={
 users:{name:S,email:S,passwordHash:S,city:S,bio:S,interests:[S],languages:[S],travelStyle:S,role:S,active:B,discoverable:B,adult:B},
 sessions:{userId:S,tokenHash:S,expiresAt:Date},
 plans:{userId:S,title:S,destination:S,startDate:S,endDate:S,budgetMin:N,budgetMax:N,interests:[S],style:S,languages:[S],description:S,capacity:N,status:S,revision:N},
 planMembers:{planId:S,userId:S,status:S},
 connections:{from:S,to:S,pair:S,status:S},
 communities:{name:S,description:S,category:S,ownerId:S,active:B},
 memberships:{communityId:S,userId:S,role:S},
 posts:{communityId:S,userId:S,body:S,hidden:B},
 conversations:{members:[S],pair:S,kind:S,title:S},
 messages:{conversationId:S,senderId:S,text:S},
 tours:{title:S,destination:S,description:S,duration:S,image:S,itinerary:[S],included:[S],excluded:[S],active:B},
 departures:{tourId:S,startDate:S,endDate:S,price:N,capacity:N,confirmedSeats:N,status:S,revision:N},
 bookings:{userId:S,departureId:S,seats:N,total:N,contactName:S,contactPhone:S,note:S,status:S},
 notifications:{userId:S,text:S,kind:S,read:B},
 blocks:{from:S,to:S},
 reports:{reporterId:S,targetType:S,targetId:S,reason:S,status:S},
 audit:{actorId:S,action:S,targetId:S,details:M},
 leads:{name:S,email:S,message:S,status:S}
};
const unique={users:[['email']],sessions:[['tokenHash']],connections:[['pair']],memberships:[['communityId','userId']],planMembers:[['planId','userId']],conversations:[['pair']],blocks:[['from','to']]};
const models={};
for(const [name,shape] of Object.entries(shapes)){
 const schema=new mongoose.Schema({_id:{type:S,default:randomUUID},...shape,createdAt:S,updatedAt:S},{versionKey:false,strict:'throw'});
 for(const fields of unique[name]||[]) schema.index(Object.fromEntries(fields.map(f=>[f,1])),{unique:true});
 for(const f of ['userId','communityId','conversationId','tourId','departureId','destination','status']) if(f in shape) schema.index({[f]:1});
 if(name==='sessions') schema.index({expiresAt:1},{expireAfterSeconds:0});
 models[name]=mongoose.model('SM_'+name,schema,name);
}
const copy=v=>structuredClone(v);
const stamp=(data)=>({...data,_id:data._id||randomUUID(),createdAt:new Date().toISOString(),updatedAt:new Date().toISOString()});
function matches(row,filter){return Object.entries(filter||{}).every(([k,v])=>row[k]===v);}
function checkUnique(state,name,row,except){for(const fields of unique[name]||[]) if(state[name].some(x=>x._id!==except&&fields.every(k=>x[k]===row[k]))) {const e=Error('Duplicate record');e.code=11000;throw e;}}
class FileView{
 constructor(state){this.state=state;}
 async find(name,filter={}){return copy(this.state[name].filter(r=>matches(r,filter)));}
 async one(name,filter={}){return copy(this.state[name].find(r=>matches(r,filter))||null);}
 async insert(name,data){let row=stamp(data);checkUnique(this.state,name,row);this.state[name].push(row);return copy(row);}
 async update(name,id,patch){const rows=this.state[name],i=rows.findIndex(x=>x._id===id);if(i<0)return null;let row={...rows[i],...patch,updatedAt:new Date().toISOString()};checkUnique(this.state,name,row,id);rows[i]=row;return copy(row);}
 async remove(name,id){const rows=this.state[name],i=rows.findIndex(x=>x._id===id);if(i<0)return false;rows.splice(i,1);return true;}
}
class FileStore extends FileView{
 constructor(state,file){super(state);this.file=file;this.queue=Promise.resolve();}
 async tx(fn){const op=this.queue.then(async()=>{const draft=copy(this.state),result=await fn(new FileView(draft));if(this.file){await fs.mkdir(path.dirname(this.file),{recursive:true});const temp=this.file+'.tmp';await fs.writeFile(temp,JSON.stringify(draft,null,2),{mode:0o600});await fs.rename(temp,this.file);}this.state=draft;return result;});this.queue=op.catch(()=>{});return op;}
 async close(){}
}
class MongoView{
 constructor(session=null){this.session=session;}
 async find(name,filter={}){return models[name].find(filter).session(this.session).lean();}
 async one(name,filter={}){return models[name].findOne(filter).session(this.session).lean();}
 async insert(name,data){const [doc]=await models[name].create([stamp(data)],{session:this.session});return doc.toObject();}
 async update(name,id,patch){return models[name].findByIdAndUpdate(id,{$set:{...patch,updatedAt:new Date().toISOString()}},{new:true,runValidators:true,session:this.session}).lean();}
 async remove(name,id){return !!(await models[name].deleteOne({_id:id},{session:this.session})).deletedCount;}
}
class MongoStore extends MongoView{
 async tx(fn){const session=await mongoose.startSession();try{return await session.withTransaction(()=>fn(new MongoView(session)));} finally{await session.endSession();}}
 async close(){await mongoose.disconnect();}
}
export async function openStore({mongo='',dataFile=''}={}){
 if(mongo){await mongoose.connect(mongo);await Promise.all(Object.values(models).map(m=>m.init()));return new MongoStore();}
 let state=Object.fromEntries(Object.keys(shapes).map(k=>[k,[]]));
 if(dataFile){try{state={...state,...JSON.parse(await fs.readFile(dataFile,'utf8'))};}catch(e){if(e.code!=='ENOENT')throw e;}}
 return new FileStore(state,dataFile);
}
