import fs from 'node:fs/promises';
import {dirname} from 'node:path';
import {randomBytes,scrypt as sc,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
const scrypt=promisify(sc);
export const initial=()=>({open:true,accounts:{},logs:[]});
export class Store{
  constructor({url=process.env.SUPABASE_URL,key=process.env.SUPABASE_SERVICE_KEY,file=process.env.DATA_FILE||'data/state.json'}={}){this.url=url?.replace(/\/$/,'');this.key=key;this.file=file;this.queue=Promise.resolve();}
  async remote(method,body){const r=await fetch(`${this.url}/rest/v1/wild_life_state?id=eq.1`,{method,headers:{apikey:this.key,Authorization:`Bearer ${this.key}`,'Content-Type':'application/json',Prefer:'return=representation'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000)});if(!r.ok)throw Error(`DB ${r.status}`);return r.json();}
  async init(){if(this.url&&this.key){const rows=await this.remote('GET');if(!rows[0])throw Error('Run supabase.sql first');this.state=rows[0].payload;}else{try{this.state=JSON.parse(await fs.readFile(this.file,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;this.state=initial();await this.save(this.state);}}return this;}
  async save(s){if(this.url&&this.key){const rows=await this.remote('PATCH',{payload:s});if(rows.length!==1)throw Error('DB row missing');}else{await fs.mkdir(dirname(this.file),{recursive:true});const tmp=this.file+'.tmp';await fs.writeFile(tmp,JSON.stringify(s),{mode:0o600});await fs.rename(tmp,this.file);}}
  change(fn){const job=this.queue.then(async()=>{const next=structuredClone(this.state);const result=fn(next);await this.save(next);this.state=next;return result;});this.queue=job.catch(()=>{});return job;}
}
export async function hashPin(pin,pepper){const salt=randomBytes(16).toString('hex');const h=await scrypt(pin+'\0'+pepper,salt,64);return salt+':'+h.toString('hex');}
export async function checkPin(pin,stored,pepper){try{const [s,h]=stored.split(':');const buf=Buffer.from(h,'hex');const test=await scrypt(pin+'\0'+pepper,s,64);return buf.length===test.length&&timingSafeEqual(buf,test);}catch{return false;}}
export function equal(a,b){const aa=Buffer.from(String(a)),bb=Buffer.from(String(b));return aa.length===bb.length&&timingSafeEqual(aa,bb);}
export function emptyStats(){return {wins:0,best:0,kills:0,deaths:0,spawns:0,seconds:0,animalWins:{}};}
export function log(s,action,detail=''){s.logs.push({at:new Date().toISOString(),action,detail});if(s.logs.length>200)s.logs.shift();}
