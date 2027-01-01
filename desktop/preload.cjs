const {contextBridge,ipcRenderer}=require('electron')
function listen(channel,callback){
  const handler=(_,value)=>callback(value)
  ipcRenderer.on(channel,handler)
  return ()=>ipcRenderer.removeListener(channel,handler)
}
if(process.isMainFrame && location.origin==='https://gaio-three.vercel.app'){
  contextBridge.exposeInMainWorld('gaioDesktop',{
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
