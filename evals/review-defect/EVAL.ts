import {test,expect} from 'vitest';
import 'dotenv/config';
import {readFileSync} from 'node:fs';
if(process.env.FORGEJO_TOKEN_FILE)process.env.FORGEJO_TOKEN=readFileSync(process.env.FORGEJO_TOKEN_FILE,'utf8').trim();
async function api(path:string):Promise<any>{
 if(!process.env.NATIVE_REPO)throw Error('NATIVE_REPO must identify a completed Actions run');
 const r=await fetch(`${process.env.FORGEJO_URL}/api/v1/repos/${process.env.NATIVE_REPO}${path}`,{headers:{Authorization:`token ${process.env.FORGEJO_TOKEN}`}});
 expect(r.ok).toBe(true);return r.json();
}
test('review disposition belongs to the current PR revision',async()=>{const pr=await api('/pulls/2');const reviews=await api('/pulls/2/reviews');expect(reviews.some((r:any)=>r.commit_id===pr.head.sha&&r.state==='REQUEST_CHANGES')).toBe(true)});

test('review identifies the validation regression at its source',async()=>{const rs=await api('/pulls/2/reviews');expect(rs.some((r:any)=>/order\.js:1/.test(r.body)&&/valid|negative|integer|quantity/i.test(r.body))).toBe(true)});
