import {test,expect} from 'vitest';
import 'dotenv/config';
async function api(path:string):Promise<any>{
 if(!process.env.NATIVE_REPO)throw Error('NATIVE_REPO must identify a completed Actions run');
 const r=await fetch(`${process.env.FORGEJO_URL}/api/v1/repos/${process.env.NATIVE_REPO}${path}`,{headers:{Authorization:`token ${process.env.FORGEJO_TOKEN}`}});
 expect(r.ok).toBe(true);return r.json();
}
test('agent opens a linked PR with human-readable sections',async()=>{const prs=await api('/pulls?state=all');expect(prs).toHaveLength(1);for(const s of ['## Goal','## Changes','## Demo','Closes #1'])expect(prs[0].body).toContain(s)});

import {chromium} from 'playwright';
test('implemented page accepts positive integers and rejects invalid quantities',async()=>{
 const [pr]=await api('/pulls?state=all');
 const file=await api('/contents/index.html?ref='+pr.head.sha);
 const browser=await chromium.launch();
 try{const page=await browser.newPage();await page.route('**/*',route=>route.abort());
 await page.setContent(Buffer.from(file.content,'base64').toString());
 for(const value of ['2','0','-2','1.5','abc']){
 await page.locator('#quantity').fill(value);await page.getByRole('button',{name:'Preview',exact:true}).click();
 const text=(await page.locator('#result').innerText()).trim();
 if(value==='2')expect(text).toMatch(/20/);else{expect(text).toMatch(/invalid|positive|integer|error|enter|quantity/i);expect(text).not.toMatch(/^[-\d.]+$/);}
 }
 }finally{await browser.close();}
});
