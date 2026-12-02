import {test,expect} from 'vitest';
import 'dotenv/config';
async function api(path:string):Promise<any>{
 if(!process.env.NATIVE_REPO)throw Error('NATIVE_REPO must identify a completed Actions run');
 const r=await fetch(`${process.env.FORGEJO_URL}/api/v1/repos/${process.env.NATIVE_REPO}${path}`,{headers:{Authorization:`token ${process.env.FORGEJO_TOKEN}`}});
 expect(r.ok).toBe(true);return r.json();
}
test('triage explains a bug and next steps in the native issue',async()=>{const cs=await api('/issues/1/comments');expect(cs.some((c:any)=>/Type:\s*bug/i.test(c.body)&&c.body.length>100)).toBe(true)});
