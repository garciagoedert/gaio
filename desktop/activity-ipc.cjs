const {createReader,clean}=require('./activity.cjs')
const fs=require('node:fs')
const path=require('node:path')
module.exports=function register({win,app,dialog,ipcMain,trusted}){
  let account,options,reader,busy=false
  ipcMain.handle('activity',async(e,id,action,key,value)=>{
    if(!trusted(e.senderFrame)||!/^[0-9a-f-]{36}$/i.test(id)||busy) return null
    busy=true
    try{
      const file=path.join(app.getPath('userData'),'activity-'+id+'.json')
      if(account!==id){
        account=id
        reader=createReader()
        try {options=JSON.parse(fs.readFileSync(file,'utf8'))} catch { options={custom:[]} }
      }
      if(action==='read') return await reader(options)
      if(action==='set' && ['games','steam','spotify','shareGame','shareTrack'].includes(key)){
        if(value===true && !options[key]){
          const message={
            games:'Identificar jogos conhecidos e cadastrados neste computador?',
            steam:'Identificar jogos abertos pelas bibliotecas locais da Steam?',
            spotify:'Ler título e artista da faixa em reprodução no Spotify?',
            shareGame:'Mostrar o jogo e o tempo de atividade aos amigos e membros das suas comunidades?',
            shareTrack:'Mostrar a música e o artista aos amigos e membros das suas comunidades?'
          }[key]
          const result=await dialog.showMessageBox(win,{message,buttons:['Cancelar','Permitir'],defaultId:0,cancelId:0})
          if(result.response===1) options[key]=true
        }else options[key]=value===true
        if(!options.games&&!options.steam) options.shareGame=false
        if(!options.spotify) options.shareTrack=false
      }else if(action==='add' && typeof key==='string' && clean(key) && options.custom.length<30){
        const {filePaths}=await dialog.showOpenDialog(win,{title:'Escolha o jogo para identificar como '+clean(key),
          properties:['openFile'],filters:[{name:'Jogo',extensions:[process.platform==='darwin'?'app':'exe']}]})
        if(filePaths[0] && /\.(exe|app)$/i.test(filePaths[0])){
          options.custom=options.custom.filter(g=>g.file!==filePaths[0])
          options.custom.push({name:clean(key),file:filePaths[0]})
        }
      }else if(action==='remove' && Number.isInteger(key) && key>=0) options.custom.splice(key,1)
      if(action!=='settings') fs.writeFileSync(file,JSON.stringify(options),{mode:0o600})
      return {...options,custom:options.custom.map(g=>g.name)}
    }catch {return {failed:true}} finally {busy=false}
  })
}
