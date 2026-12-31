'use strict';
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {worker}=require('../tests/helpers/worker.cjs');
const BASE='59427cf4cf0e2f386a5c1c1d4e582068ecfaa38e';
const source=process.argv[2]?fs.readFileSync(process.argv[2],'utf8'):execFileSync('git',['show',BASE+':background.js'],{encoding:'utf8'});
async function run(on,baseline){const w=worker({count:20,on,...(baseline?{source}:{})});for(let i=0;i<100;i++)await w.run();return w.stats;}
(async()=>{const report={scenario:'20 YouTube tabs, 100 scan passes; simulated browser APIs',baseline:BASE,enabled:{before:await run(true,true),after:await run(true,false)},disabled:{before:await run(false,true),after:await run(false,false)}};console.log(JSON.stringify(report,null,2));})().catch(e=>{console.error(e.message);process.exitCode=1;});
