import './initialize.mjs';
import {spawn} from 'node:child_process';
const child=spawn('pnpm',['exec','agent-eval-playground','--port','3000','--results-dir','/app/results','--evals-dir','/app/evals','--watch'],{stdio:'inherit',env:{...process.env,HOST:'0.0.0.0',HOSTNAME:'0.0.0.0'}});
for(const s of ['SIGTERM','SIGINT'])process.on(s,()=>child.kill(s));
child.on('exit',code=>process.exit(code??1));
