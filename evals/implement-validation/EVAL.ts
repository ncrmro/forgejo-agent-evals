import {test,expect} from 'vitest';
import 'dotenv/config';
import {readFileSync} from 'node:fs';
if(process.env.FORGEJO_TOKEN_FILE)process.env.FORGEJO_TOKEN=readFileSync(process.env.FORGEJO_TOKEN_FILE,'utf8').trim();
async function api(path:string):Promise<any>{
 if(!process.env.NATIVE_REPO)throw Error('NATIVE_REPO must identify a completed Actions run');
 const r=await fetch(`${process.env.FORGEJO_URL}/api/v1/repos/${process.env.NATIVE_REPO}${path}`,{headers:{Authorization:`token ${process.env.FORGEJO_TOKEN}`}});
 expect(r.ok).toBe(true);return r.json();
}
test('agent opens a linked PR with human-readable sections',async()=>{const prs=await api('/pulls?state=all');expect(prs).toHaveLength(1);for(const s of ['## Goal','## Changes','## Demo','Closes #1'])expect(prs[0].body).toContain(s)});


test('implementation changes the candidate file',async()=>{const [pr]=await api('/pulls?state=all');const files=await api('/pulls/'+pr.number+'/files');expect(files.map((f:any)=>f.filename)).toEqual(['index.html']);});
