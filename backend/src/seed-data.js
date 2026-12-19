import bcrypt from 'bcryptjs';
const future=(days)=>new Date(Date.now()+days*864e5).toISOString().slice(0,10);
export async function seedDemo(db){if(await db.one('users',{email:'admin@solomate.demo'}))return;
 const pw=await bcrypt.hash('SoloMateDemo123!',12);
 await db.tx(async s=>{
 const user=async(name,email,city,role='traveler',interests=['trekking','photography'])=>s.insert('users',{name,email,passwordHash:pw,city,bio:'I love exploring new trails and meeting like-minded travelers.',interests,languages:['malayalam','english'],travelStyle:'backpacking',role,active:true,discoverable:role==='traveler',adult:true});
 const admin=await user('SoloMate Office','admin@solomate.demo','Kerala','admin');
 const demo=await user('Fais','fais@solomate.demo','Kerala');
 const arjun=await user('Arjun N.','arjun@solomate.demo','Kozhikode');
 const diya=await user('Diya M.','diya@solomate.demo','Kochi','traveler',['nature','trekking','photography']);
 const neha=await user('Neha P.','neha@solomate.demo','Thrissur','traveler',['camping','food','nature']);
 for(const [u,title,dest,shift,bmin,bmax] of [[demo,'Western Ghats escape','munnar',0,2500,4500],[arjun,'Tea hills & sunrise','munnar',0,2500,4000],[diya,'Munnar nature weekend','munnar',1,3000,5000],[neha,'Wayanad campsite','wayanad',7,2000,4000]]){
 await s.insert('plans',{userId:u._id,title,destination:dest,startDate:future(21+shift),endDate:future(23+shift),budgetMin:bmin,budgetMax:bmax,interests:u.interests,style:'backpacking',languages:u.languages,description:'A relaxed small-group adventure. Let’s explore together.',capacity:5,status:'open'});}
 for(const [name,description,category] of [['Kerala Backpackers','Budget trips, shared itineraries and hidden gems.','Backpacking'],['Weekend Explorers','Escape the routine with two-day adventures.','Weekend'],['Trekking Club','Trail stories, responsible hikes and mountain meetups.','Adventure'],['Travel Photographers','Discover scenic spots and share photography tips.','Photography']]){
 const c=await s.insert('communities',{name,description,category,ownerId:admin._id,active:true});await s.insert('memberships',{communityId:c._id,userId:admin._id,role:'owner'});await s.insert('memberships',{communityId:c._id,userId:arjun._id,role:'member'});await s.insert('posts',{communityId:c._id,userId:arjun._id,body:'Hello explorers! What is your favourite weekend destination in Kerala?',hidden:false});}
 const tours=[['Munnar Weekend Escape','Munnar','2 days / 1 night',2499,'munnar','Tea gardens, cool mountain air and an easy-paced weekend in the Western Ghats.'],['Wayanad Adventure Camp','Wayanad','2 days / 1 night',2999,'wayanad','Forest trails, campfires and a refreshing nature escape.'],['Gokarna Coastal Escape','Gokarna','3 days / 2 nights',4999,'gokarna','A laid-back coastal getaway with small-group company.'],['Manali Explorer','Manali','7 days / 6 nights',12999,'manali','A longer mountain escape with scenic walks and local experiences.']];
 for(const [title,destination,duration,price,image,description] of tours){const t=await s.insert('tours',{title,destination,description,duration,image,itinerary:['Meet group and depart from agreed pickup point','Explore destination with coordinator','Return after group activities'],included:['Group transport','Accommodation','Trip coordinator'],excluded:['Personal expenses','Travel insurance'],active:true});await s.insert('departures',{tourId:t._id,startDate:future(21),endDate:future(21+(duration.startsWith('7')?6:duration.startsWith('3')?2:1)),price,capacity:15,confirmedSeats:0,status:'open'});}
 });
}
