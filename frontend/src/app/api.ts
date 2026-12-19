import {Injectable} from '@angular/core';
@Injectable({providedIn:'root'})
export class Api {
 token=''; user:any=null; private refreshing:Promise<boolean>|null=null;
 async raw(path:string,method='GET',body?:any){
  const response=await fetch('/api/v1'+path,{method,credentials:'same-origin',headers:{...(body!==undefined?{'Content-Type':'application/json'}:{}),...(this.token?{Authorization:'Bearer '+this.token}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
  let data:any={};try{data=await response.json()}catch{}
  if(!response.ok){const e:any=new Error(data.message||('Request failed ('+response.status+')'));e.status=response.status;throw e}
  return data.data;
 }
 async refresh(){if(!this.refreshing)this.refreshing=this.raw('/auth/refresh','POST').then(x=>{this.token=x.accessToken;this.user=x.user;return true}).catch(()=>{this.token='';this.user=null;return false}).finally(()=>this.refreshing=null);return this.refreshing}
 async call(path:string,method='GET',body?:any){try{return await this.raw(path,method,body)}catch(e:any){if(e.status===401&&!path.startsWith('/auth/')&&await this.refresh())return this.raw(path,method,body);throw e}}
 async login(body:any,register=false){const x=await this.raw('/auth/'+(register?'register':'login'),'POST',body);this.token=x.accessToken;this.user=x.user;return x.user}
 async logout(){await this.raw('/auth/logout','POST');this.token='';this.user=null}
}
