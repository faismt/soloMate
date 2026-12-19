import {z} from 'zod';
export class ApiError extends Error{constructor(status,message){super(message);this.status=status;}}
export const check=(value,status,message)=>{if(!value)throw new ApiError(status,message);return value;};
export const findOrFail=async(db,table,id)=>check(await db.one(table,{_id:id}),404,'Record not found');
export const publicUser=u=>u?({_id:u._id,name:u.name,city:u.city,bio:u.bio,interests:u.interests,languages:u.languages,travelStyle:u.travelStyle}):null;
export const ownUser=u=>({...publicUser(u),email:u.email,role:u.role,discoverable:u.discoverable,adult:u.adult});
export const pair=(a,b)=>[a,b].sort().join(':');
export const blocked=async(db,a,b)=>!!(await db.one('blocks',{from:a,to:b})||await db.one('blocks',{from:b,to:a}));
export const notify=(db,userId,text,kind)=>db.insert('notifications',{userId,text,kind,read:false});
export const audit=(db,actorId,action,targetId,details={})=>db.insert('audit',{actorId,action,targetId,details});
export const str=(max=100)=>z.string().trim().min(1).max(max);
export const list=(max=10)=>z.array(str(40)).max(max).transform(a=>[...new Set(a.map(x=>x.trim().toLowerCase()))]);
export const isoDate=z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s=>{const d=new Date(s);return !Number.isNaN(+d)&&d.toISOString().slice(0,10)===s;},'Invalid date');
export const money=z.number().int().min(0).max(1000000);
export const sortRecent=a=>a.sort((x,y)=>y.createdAt.localeCompare(x.createdAt));
export const reply=(res,data,status=200)=>res.status(status).json({success:true,data});
export const parse=(schema,data)=>schema.parse(data);
export const page=(rows,q)=>{const num=(v,def)=>Number.isFinite(Number(v))?Math.floor(Number(v)):def;const limit=Math.min(100,Math.max(1,num(q.limit,30)));const offset=Math.max(0,num(q.offset,0));return {items:rows.slice(offset,offset+limit),total:rows.length,limit,offset};};
export function scoreMatch(a,b){
 const days=(s)=>Date.parse(s)/86400000;
 const overlap=Math.max(0,Math.min(days(a.endDate),days(b.endDate))-Math.max(days(a.startDate),days(b.startDate))+1);
 if(a.destination.trim().toLowerCase()!==b.destination.trim().toLowerCase()||overlap<=0)return null;
 const span=Math.max(days(a.endDate)-days(a.startDate)+1,days(b.endDate)-days(b.startDate)+1);
 const budget=Math.max(a.budgetMin,b.budgetMin)<=Math.min(a.budgetMax,b.budgetMax);
 const jaccard=(a=[],b=[])=>{const union=new Set([...a,...b]);return union.size?a.filter(x=>b.includes(x)).length/union.size:0;};
 const parts={destination:30,dates:Math.round(25*overlap/span),budget:budget?15:0,interests:Math.round(15*jaccard(a.interests,b.interests)),style:a.style===b.style?10:0,language:a.languages.some(x=>b.languages.includes(x))?5:0};
 return {score:Object.values(parts).reduce((x,y)=>x+y,0),parts,overlap,commonInterests:a.interests.filter(x=>b.interests.includes(x))};
}
