/* Optional serial fallback for restricted environments.
 * Executes the SAME spec bodies with real Chromium and official expect.
 * This is not the Playwright Test worker/fixture runner.
 * Supports only the page/context/browser fixtures used by this repository.
 */
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const { spawn } = require('node:child_process');
const { chromium, expect } = require('@playwright/test');
const root = path.resolve(__dirname, '..'), baseURL = 'http://127.0.0.1:4173';

async function main(){
  let server;
  async function ready(){
    try{ return (await fetch(baseURL, {signal:AbortSignal.timeout(2000)})).ok; }catch(_){ return false; }
  }
  if(!await ready()){
    server=spawn(process.execPath,['tests/e2e/static-server.js'],{cwd:root,stdio:'ignore'});
    const deadline=Date.now()+15000;
    while(!await ready()){
      if(Date.now()>deadline) throw new Error('Static test server did not start');
      await new Promise(resolve=>setTimeout(resolve,100));
    }
  }
  const jobs=[];
  let defaults, activeTimer, timeoutReject;
  const test=(name,fn)=>jobs.push({name,fn,options:{...defaults}});
  test.use=options=>Object.assign(defaults,options);
  test.describe=(_name,fn)=>fn();
  test.describe.configure=()=>{};
  test.setTimeout=milliseconds=>{
    if(!timeoutReject) return;
    clearTimeout(activeTimer);
    activeTimer=setTimeout(()=>timeoutReject(new Error(`Spec timed out after ${milliseconds} ms`)),milliseconds);
  };
  const filter=process.argv[2];
  for(const file of fs.readdirSync(path.join(root,'tests/e2e')).filter(name=>name.endsWith('.spec.js')&&(!filter||name.includes(filter))).sort()){
    defaults={baseURL,serviceWorkers:'block'};
    const filename=path.join(root,'tests/e2e',file), localRequire=createRequire(filename);
    vm.runInNewContext(fs.readFileSync(filename,'utf8'),{
      require:name=>name==='@playwright/test'?{test,expect}:localRequire(name),
      console,setTimeout,clearTimeout,Buffer,URL,process
    },{filename});
  }
  const selected=process.argv[3]?jobs.filter(job=>new RegExp(process.argv[3]).test(job.name)):jobs;
  if(!selected.length) throw new Error('No matching specs');
  const browser=await chromium.launch();
  let failed=0;
  try{
    for(const job of selected){
      const contexts=[], start=Date.now();
      const wrappedBrowser={newContext:async options=>{
        const context=await browser.newContext({...job.options,...options});
        await context.route('https://fonts.googleapis.com/**',route=>route.abort());
        await context.route('https://fonts.gstatic.com/**',route=>route.abort());
        contexts.push(context);
        return context;
      }};
      try{
        const context=await wrappedBrowser.newContext(), page=await context.newPage();
        page.setDefaultTimeout(30000);
        const timeout=new Promise((_resolve,reject)=>{
          timeoutReject=reject;
          activeTimer=setTimeout(()=>reject(new Error('Spec timed out after 120000 ms')),120000);
        });
        await Promise.race([job.fn({page,context,browser:wrappedBrowser}),timeout]);
        console.log(`PASS ${job.name} (${Date.now()-start} ms)`);
      }catch(error){
        failed++; console.error(`FAIL ${job.name}\n${error.stack||error}`);
      }finally{
        clearTimeout(activeTimer);timeoutReject=null;
        await Promise.allSettled(contexts.map(context=>context.close()));
      }
    }
  }finally{
    await browser.close();
    if(server) server.kill();
  }
  console.log(`Serial browser bodies: ${selected.length-failed}/${selected.length} passed; ${failed} failed.`);
  if(failed) process.exitCode=1;
}
main().catch(error=>{console.error(error);process.exitCode=1;});
