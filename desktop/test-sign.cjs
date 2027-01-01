// Local integrity signature for test builds. Does not establish a developer identity.
const {execFileSync}=require('node:child_process')
const path=require('node:path')
module.exports=async context=>{
  if(context.electronPlatformName!=='darwin') return
  const app=path.join(context.appOutDir,'Gaio.app')
  execFileSync('codesign',['--force','--deep','--sign','-',app])
  execFileSync('codesign',['--verify','--strict','--deep',app])
}
