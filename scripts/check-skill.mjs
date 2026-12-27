// Optional, read-only verification of the development resource on this machine.
// A public build has no need for the editor's skill files or an AWS login.
import {readFile,readdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {strict as assert} from 'node:assert'
const project=new URL('../',import.meta.url)
const local=new URL('.agents/skills/aws-amplify/',project)
const sha=bytes=>createHash('sha256').update(bytes).digest('hex')
const previous=await readFile(new URL('evidence/skill-install.txt',project),'utf8')
const expected=previous.match(/SKILL.md SHA256 ([a-fA-F0-9]{64})/)[1].toLowerCase()
const count=Number(previous.match(/Files (\d+)/)[1])
let items
try{items=await readdir(local,{recursive:true,withFileTypes:true})}
catch{
  console.error('Optional check needs the pinned Amplify skill in .agents/skills/aws-amplify. See evidence/Amplify.md.')
  process.exitCode=1
}
if(items){
  const files=items.filter(item=>item.isFile())
  console.log('Skill file count:',files.length)
  assert.equal(files.length,count)
  for(const name of ['SKILL.md','references/getting-started.md','references/core-app.md','references/core-routes.md','references/deployment-deploy.md']){
    const bytes=await readFile(new URL(name,local))
    const normalized=bytes.toString().replaceAll('\r\n','\n')
    console.log(name,'SHA-256 (LF)',sha(normalized))
    if(name==='SKILL.md'){
      assert.ok([sha(bytes),sha(normalized),sha(normalized.replaceAll('\n','\r\n'))].includes(expected))
      assert.match(normalized,/^name: aws-amplify$/m)
    }
  }
  const config=JSON.parse(await readFile(new URL('amplify.jsonc',project),'utf8'))
  assert.equal(config.deploy.output_directory,'dist')
  assert.equal(config.routes['/desk'].to,'/desk.html')
  assert.equal(config.spa_fallback,'/index.html')
  assert.ok(!config.routes['/*'])
  console.log('Local configuration matches the documented design.')
  console.log(JSON.stringify(config,null,2))
}
