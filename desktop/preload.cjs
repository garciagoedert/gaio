const {contextBridge,ipcRenderer}=require('electron')
function listen(channel,callback){
  const handler=(_,value)=>callback(value)
  ipcRenderer.on(channel,handler)
  return ()=>ipcRenderer.removeListener(channel,handler)
}
if(process.isMainFrame && location.origin==='https://gaio.app'){
  contextBridge.exposeInMainWorld('gaioDesktop',{
    activity:(id,action,key,value)=>ipcRenderer.invoke("activity",id,action,key,value),
    onMute:fn=>listen('mute',fn),
    onInvite:fn=>{
      const off=listen('invite',fn)
      ipcRenderer.send('ready-invite')
      return off
    },
    notify:kind=>ipcRenderer.send('notice',kind),
    clear:()=>ipcRenderer.send('clear'),
  })
}
