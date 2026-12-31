const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const root=path.join(__dirname,'..');
function auditFixture(transform){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'autopip-audit-'));
  try{
    fs.mkdirSync(path.join(dir,'scripts'));
    for(const f of ['manifest.json','autopip.js','settings.js','lab.js','background.js','popup.js','scripts/audit.cjs'])fs.copyFileSync(path.join(root,f),path.join(dir,f));
    const engine=path.join(dir,'autopip.js');
    fs.writeFileSync(engine,transform(fs.readFileSync(engine,'utf8').replace(/\r\n/g,'\n')));
    return spawnSync(process.execPath,[path.join(dir,'scripts/audit.cjs')],{encoding:'utf8'});
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
}
test('security audit accepts canonical LF engine',()=>{const r=auditFixture(s=>s);assert.equal(r.status,0,r.stderr);});
test('security audit accepts Windows CRLF engine',()=>{const r=auditFixture(s=>s.replace(/\n/g,'\r\n'));assert.equal(r.status,0,r.stderr);});
test('security audit still rejects changed engine content',()=>{const r=auditFixture(s=>s.replace('Esperando video','Modified video'));assert.notEqual(r.status,0);assert.match(r.stderr,/ERR_ASSERTION/);});
