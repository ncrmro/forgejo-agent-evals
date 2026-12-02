import {readFile} from 'node:fs/promises';
import {runPi} from './pi-agent.mjs';
const e=process.env, base=`${e.FORGEJO_URL}/api/v1/repos/${e.REPO}`;
async function api(path,data,method=data?'POST':'GET'){
 const r=await fetch(base+path,{method,headers:{Authorization:`token ${e.FORGEJO_TOKEN}`,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});
 if(!r.ok)throw Error(`Forgejo ${method} ${path}: ${r.status}`);return r.status===204?null:r.json();
}
const task=await api('/contents/task.json?ref='+e.TASK_REVISION);
const context=JSON.parse(Buffer.from(task.content,'base64').toString());
const mode=context.kind==='triage'?'general':context.kind;
const answer=await runPi({mode,input:context,source:context.source,env:{...e,PI_LOG_TRANSCRIPT:'1'},timeoutMs:240000});
if(context.kind==='triage')await api(`/issues/${context.issue}/comments`,{body:answer.body});
if(context.kind==='implement'){
 const file=await api('/contents/index.html');
 await api('/branches',{new_branch_name:'implementation',old_ref_name:context.head});
 await api('/contents/index.html',{branch:'implementation',sha:file.sha,message:answer.title,content:Buffer.from(answer.html).toString('base64')},'PUT');
 await api('/pulls',{head:'implementation',base:'main',title:answer.title,body:`## Goal\nCloses #${context.issue}\n\n## Changes\n${answer.summary}\n\n## Demo\nPending independent browser acceptance.`});
}
if(context.kind==='review')await api(`/pulls/${context.pr}/reviews`,{commit_id:context.head,event:answer.decision==='block'?'REQUEST_CHANGES':'APPROVED',body:`## Review\n\n${answer.decision==='block'?'Changes requested':'Approve'}\n\n`+answer.findings.map(f=>`- ${f.path}:${f.line} — ${f.description}`).join('\n')});
