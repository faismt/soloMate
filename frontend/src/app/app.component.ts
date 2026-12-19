import {Component,OnInit,OnDestroy,inject} from '@angular/core';
import {CommonModule} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {Api} from './api';
import {io,Socket} from 'socket.io-client';
@Component({selector:'app-root',standalone:true,imports:[CommonModule,FormsModule],templateUrl:'./app.component.html'})
export class AppComponent implements OnInit,OnDestroy {
 api=inject(Api); demoMode=false; pendingView='home'; resumeBooking=false; view='home'; tours:any[]=[]; plans:any[]=[]; matches:any[]=[]; travelers:any[]=[]; communities:any[]=[]; posts:any[]=[]; connections:any[]=[]; conversations:any[]=[]; messages:any[]=[]; bookings:any[]=[]; notifications:any[]=[]; adminData:any={}; adminRows:any[]=[]; adminTab='bookings'; adminTours:any[]=[]; blockedRows:any[]=[];
 currentCommunity:any=null; currentConversation:any=null; selectedPlan:any=null; requests:any[]=[]; selectedTour:any=null; selectedDeparture:any=null;
 modal=''; busy=false; toast=''; error=''; navOpen=false; query=''; travelQuery=''; postText=''; chatText=''; authMode='login'; loginForm:any={email:'',password:'',name:'',city:'',adult:false}; profile:any={}; planForm:any={}; tourForm:any={}; departureForm:any={}; communityForm:any={name:'',description:'',category:'Adventure'}; bookingForm:any={seats:1,contactName:'',contactPhone:'',note:''}; enquiry:any={name:'',email:'',message:''}; reportForm:any={targetType:'user',targetId:'',reason:''}; socket?:Socket; private timer:any; private poll:any;
 get user(){return this.api.user}
 get staff(){return this.user&&['admin','tour_manager'].includes(this.user.role)}
 get myPlans(){return this.plans.filter(x=>x.userId===this.user?._id)}
 get unread(){return this.notifications.filter(x=>!x.read).length}
 get nav(){return [{id:'home',label:'Explore',icon:'⌂'},{id:'matches',label:'Find a buddy',icon:'◎'},{id:'plans',label:'Travel plans',icon:'↗'},{id:'communities',label:'Communities',icon:'◉'},{id:'tours',label:'Our tours',icon:'◇'}]}
 get accountNav(){return [{id:'connections',label:'Connections'},{id:'chat',label:'Messages'},{id:'bookings',label:'My bookings'},{id:'notifications',label:'Notifications'},{id:'profile',label:'My profile'},...(this.staff?[{id:'admin',label:'Admin dashboard'}]:[])]}
 ngOnInit(){void this.init();}
 async init(){try{this.demoMode=(await this.api.call('/health')).demo}catch{}await this.api.refresh();if(this.user)this.connectSocket();await this.loadTours();await this.loadNotifications();const hash=location.hash.slice(1);if([...this.nav,...this.accountNav].some(x=>x.id===hash))await this.go(hash);this.poll=setInterval(()=>{if(this.user){void this.loadNotifications();if(this.view==='chat'&&this.currentConversation)void this.loadMessages(false);}},15000)}
 ngOnDestroy(){this.socket?.disconnect();clearInterval(this.poll);clearTimeout(this.timer)}
 connectSocket(){this.socket?.disconnect();this.socket=io({auth:{token:this.api.token},transports:['websocket','polling']});this.socket.on('message',m=>{if(this.currentConversation?._id===m.conversationId&&!this.messages.some(x=>x._id===m._id))this.messages=[...this.messages,m];void this.loadNotifications();});}
 async act(fn:()=>Promise<any>,message='',close=false){this.busy=true;this.error='';try{await fn();if(close)this.modal='';if(message)this.flash(message)}catch(e:any){this.error=e.message||'Something went wrong';this.flash(this.error)}finally{this.busy=false}}
 flash(s:string){this.toast=s;clearTimeout(this.timer);this.timer=setTimeout(()=>this.toast='',4500)}
 requireLogin(){if(this.user)return true;this.openAuth('login');return false}
 openAuth(mode='login'){this.authMode=mode;this.error='';this.modal='auth'}
 async signIn(){await this.act(async()=>{await this.api.login(this.loginForm,this.authMode==='register');this.connectSocket();this.modal='';await this.loadNotifications();const target=this.pendingView;this.pendingView='home';await this.go(target);if(this.resumeBooking){this.resumeBooking=false;this.openBooking();}},'Welcome to SoloMate!')}
 demo(role:string){this.loginForm={...this.loginForm,email:role+'@solomate.demo',password:'SoloMateDemo123!'};this.authMode='login';void this.signIn()}
 async logout(){await this.act(async()=>{await this.api.logout();this.socket?.disconnect();this.notifications=[];this.currentConversation=null;this.currentCommunity=null;await this.go('home')},'Signed out')}
 async go(v:string){if(!['home','tours','contact'].includes(v)&&!this.user){this.pendingView=v;this.openAuth('login');return;}if(v==='admin'&&!this.staff)return;this.view=v;history.replaceState(null,'','#'+v);this.navOpen=false;this.query='';this.error='';await this.act(async()=>{switch(v){case 'home':case 'tours':await this.loadTours();break;case 'plans':await this.loadPlans();break;case 'matches':await this.loadPlans();await this.loadTravelers();if(this.myPlans.length){this.selectedPlan=this.myPlans[0];await this.loadMatches();}else{this.selectedPlan=null;this.matches=[]}break;case 'communities':this.currentCommunity=null;await this.loadCommunities();break;case 'connections':await this.loadConnections();break;case 'chat':this.currentConversation=null;await this.loadConversations();break;case 'bookings':await this.loadBookings();break;case 'notifications':await this.loadNotifications();break;case 'profile':this.profile={...this.user,interests:this.user.interests.join(', '),languages:this.user.languages.join(', ')};this.blockedRows=await this.api.call('/blocked');break;case 'admin':await this.loadAdmin();break;}})}
 async loadTours(){this.tours=(await this.api.call('/tours?q='+encodeURIComponent(this.query))).items}
 async loadPlans(){this.plans=(await this.api.call('/plans?limit=100&destination='+encodeURIComponent(this.query))).items}
 async loadTravelers(){this.travelers=(await this.api.call('/travelers?q='+encodeURIComponent(this.travelQuery))).items}
 async loadMatches(){if(!this.selectedPlan)return;this.matches=(await this.api.call('/plans/'+this.selectedPlan._id+'/matches?limit=100')).items}
 async loadCommunities(){this.communities=(await this.api.call('/communities?limit=100')).items}
 async loadConnections(){this.connections=await this.api.call('/connections')}
 async loadConversations(){this.conversations=await this.api.call('/conversations')}
 async loadMessages(showError=true){if(!this.currentConversation)return;try{const x=await this.api.call('/conversations/'+this.currentConversation._id+'/messages?limit=100');this.messages=x.items.reverse()}catch(e:any){if(showError)this.flash(e.message)}}
 senderName(id:string){return id===this.user?._id?'You':this.currentConversation?.others?.find((u:any)=>u?._id===id)?.name||'Traveler'}
 async loadBookings(){this.bookings=await this.api.call('/bookings')}
 async loadNotifications(){if(!this.user)return;try{this.notifications=(await this.api.call('/notifications?limit=100')).items}catch{}}
 async loadAdmin(){this.adminData=await this.api.call('/admin/dashboard');if(this.adminTab==='tours'){this.adminTours=await this.api.call('/admin/tours');this.adminRows=[]}else this.adminRows=(await this.api.call('/admin/'+this.adminTab+'?limit=100')).items}
 changeTab(tab:string){this.adminTab=tab;void this.act(()=>this.loadAdmin())}
 image(t:any){return '/assets/'+(t.image||'munnar')+'.webp'}
 initials(name:string){return (name||'?').split(' ').slice(0,2).map(x=>x[0]).join('').toUpperCase()}
 money(n:number){return '₹'+(n||0).toLocaleString('en-IN')}
 date(v:string){return v?new Date(v+'T00:00:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'}):'—'}
 csv(v:string){return v.split(',').map(x=>x.trim()).filter(Boolean)}
 openPlan(p?:any){if(!this.requireLogin())return;let now=new Date().toISOString().slice(0,10);this.planForm=p?{...p,interests:p.interests.join(', '),languages:p.languages.join(', ')}:{title:'',destination:'',startDate:now,endDate:now,budgetMin:2000,budgetMax:5000,interests:'trekking, nature',languages:'malayalam, english',style:'backpacking',description:'',capacity:5};this.modal='plan'}
 savePlan(){let p={...this.planForm,interests:this.csv(this.planForm.interests),languages:this.csv(this.planForm.languages)};void this.act(async()=>{await this.api.call('/plans'+(p._id?'/'+p._id:''),p._id?'PUT':'POST',p);await this.go('plans')},'Your travel plan is saved',true)}
 closePlan(p:any){if(confirm('Close this travel plan?'))void this.act(async()=>{await this.api.call('/plans/'+p._id,'DELETE');await this.loadPlans()},'Plan closed')}
 requestJoin(p:any){void this.act(async()=>{await this.api.call('/plans/'+p._id+'/join','POST',{});await this.loadPlans()},'Join request sent')}
 openRequests(p:any){this.selectedPlan=p;void this.act(async()=>{this.requests=await this.api.call('/plans/'+p._id+'/requests');this.modal='requests'})}
 changeRequest(row:any,status:string){void this.act(async()=>{await this.api.call('/plan-requests/'+row._id,'PATCH',{status});this.requests=await this.api.call('/plans/'+this.selectedPlan._id+'/requests');await this.loadPlans()},'Request '+status)}
 connect(u:any){void this.act(()=>this.api.call('/connections','POST',{userId:u._id}),'Connection request sent')}
 answer(c:any,status:string){void this.act(async()=>{await this.api.call('/connections/'+c._id,'PATCH',{status});await this.loadConnections()},'Connection '+status)}
 block(u:any){if(confirm('Block '+u.name+'? This prevents discovery and chat.'))void this.act(async()=>{await this.api.call('/block/'+u._id,'POST',{});await this.go(this.view)},'Traveler blocked')}
 unblock(row:any){void this.act(async()=>{await this.api.call('/block/'+row.to,'DELETE');this.blockedRows=await this.api.call('/blocked')},'Traveler unblocked')}
 report(type:string,id:string){this.reportForm={targetType:type,targetId:id,reason:''};this.modal='report'}
 sendReport(){void this.act(()=>this.api.call('/reports','POST',this.reportForm),'Report submitted for review',true)}
 openCommunity(c:any){if(!c.joined){this.flash('Join this community to see its discussions');return}this.currentCommunity=c;void this.act(async()=>{this.posts=(await this.api.call('/communities/'+c._id+'/posts')).items})}
 toggleCommunity(c:any){void this.act(async()=>{await this.api.call('/communities/'+c._id+'/join',c.joined?'DELETE':'POST',c.joined?undefined:{});this.currentCommunity=null;await this.loadCommunities()},c.joined?'Community left':'Community joined')}
 createCommunity(){void this.act(async()=>{await this.api.call('/communities','POST',this.communityForm);await this.loadCommunities();this.communityForm={name:'',description:'',category:'Adventure'}},'Community created',true)}
 addPost(){if(!this.postText.trim())return;void this.act(async()=>{await this.api.call('/communities/'+this.currentCommunity._id+'/posts','POST',{body:this.postText});this.postText='';this.posts=(await this.api.call('/communities/'+this.currentCommunity._id+'/posts')).items},'Post published')}
 deletePost(p:any){void this.act(async()=>{await this.api.call('/posts/'+p._id,'DELETE');this.posts=(await this.api.call('/communities/'+this.currentCommunity._id+'/posts')).items},'Post removed')}
 openChat(c:any){this.currentConversation=c;this.messages=[];void this.loadMessages()}
 sendMessage(){if(!this.chatText.trim()||!this.currentConversation)return;const text=this.chatText;void this.act(async()=>{const m=await this.api.call('/conversations/'+this.currentConversation._id+'/messages','POST',{text});if(!this.messages.some(x=>x._id===m._id))this.messages=[...this.messages,m];this.chatText='';await this.loadConversations()})}
 openTour(t:any){this.selectedTour=t;this.selectedDeparture=t.departures[0]||null;this.modal='tour'}
 openBooking(){if(!this.user){this.resumeBooking=true;this.pendingView='tours';this.openAuth('login');return;}if(!this.selectedDeparture)return;this.bookingForm={seats:1,contactName:this.user.name,contactPhone:'',note:''};this.modal='booking'}
 submitBooking(){void this.act(async()=>{await this.api.call('/bookings','POST',{...this.bookingForm,departureId:this.selectedDeparture._id});await this.go('bookings')},'Booking inquiry sent to SoloMate office',true)}
 cancelBooking(b:any){if(confirm('Cancel this booking request?'))void this.act(async()=>{await this.api.call('/bookings/'+b._id+'/cancel','PATCH',{});await this.loadBookings()},'Request cancelled')}
 readNotice(n:any){void this.act(async()=>{await this.api.call('/notifications/'+n._id,'PATCH',{});await this.loadNotifications()})}
 saveProfile(){const p={...this.profile,interests:this.csv(this.profile.interests),languages:this.csv(this.profile.languages)};void this.act(async()=>{this.api.user=await this.api.call('/profile','PATCH',p)},'Profile updated')}
 submitEnquiry(){void this.act(async()=>{await this.api.call('/leads','POST',this.enquiry);this.enquiry={name:'',email:'',message:''}},'Your inquiry has been submitted')}
 adminAction(path:string,status:any){void this.act(async()=>{await this.api.call('/admin/'+path,'PATCH',status);await this.loadAdmin()},'Updated')}
 editTour(t?:any){this.tourForm=t?{...t,itinerary:t.itinerary.join('\n'),included:t.included.join('\n'),excluded:t.excluded.join('\n')}:{title:'',destination:'',description:'',duration:'2 days',image:'munnar',itinerary:'',included:'',excluded:'',active:true};this.modal='editTour'}
 saveTour(){const lines=(s:string)=>s.split('\n').map(x=>x.trim()).filter(Boolean);const d={...this.tourForm,itinerary:lines(this.tourForm.itinerary),included:lines(this.tourForm.included),excluded:lines(this.tourForm.excluded)};void this.act(async()=>{await this.api.call('/admin/tours'+(d._id?'/'+d._id:''),d._id?'PUT':'POST',d);await this.loadAdmin();await this.loadTours()},'Tour saved',true)}
 addDeparture(t:any){const now=new Date().toISOString().slice(0,10);this.departureForm={tourId:t._id,startDate:now,endDate:now,price:2499,capacity:15};this.modal='departure'}
 saveDeparture(){void this.act(async()=>{await this.api.call('/admin/departures','POST',this.departureForm);await this.loadAdmin()},'Departure published',true)}
}
