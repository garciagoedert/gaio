const {app,BrowserWindow,Menu,Tray,nativeImage,globalShortcut,ipcMain,Notification,shell,desktopCapturer,dialog,systemPreferences}=require('electron')
const path=require('node:path')
const origin='https://gaio.app'
const mac=process.platform==='darwin'
let win,tray,quitting=false,pending,ready=false,count=0,last=0
function show(){
  if(!win) return
  if(win.isMinimized()) win.restore()
  win.show()
  win.focus()
}
function invite(url){
  const match=/^gaio:\/\/invite\/([a-f0-9]{8})\/?$/i.exec(url)
  if(!match) return
  pending=match[1].toLowerCase()
  show()
  deliver()
}
function deliver(){
  if(ready && pending){
    win.webContents.send('invite',pending)
    pending=null
  }
}
function external(url){
  try{
    const u=new URL(url)
    if(u.protocol==='https:') shell.openExternal(u.href).catch(()=>{})
    if(u.protocol==='gaio:') invite(url)
  }catch{}
}
function trusted(frame){
  return frame && frame===win.webContents.mainFrame && frame.url.startsWith(origin+'/')
}
function badge(n){
  count=n
  app.setBadgeCount(n)
  tray.setToolTip(n?'Gaio • '+n+' novas mensagens':'Gaio')
  if(!mac) win.setOverlayIcon(n?nativeImage.createFromPath(path.join(__dirname,'tray.png')):null,String(n))
}
function setup(){
  app.setAppUserModelId('app.gaio.desktop')
  if(app.isPackaged) app.setAsDefaultProtocolClient('gaio')
  win=new BrowserWindow({width:1280,height:820,minWidth:840,minHeight:600,title:'Gaio',backgroundColor:'#201b37',
    webPreferences:{preload:path.join(__dirname,'preload.cjs'),sandbox:true,contextIsolation:true,nodeIntegration:false,webviewTag:false}})
  const wc=win.webContents
  wc.setWindowOpenHandler(({url})=>{external(url);return {action:'deny'}})
  for(const event of ['will-navigate','will-redirect']) wc.on(event,(e,url)=>{
    if(!url.startsWith(origin+'/')){e.preventDefault();external(url)}
  })
  wc.on('did-start-navigation',(_e,_url,inPlace,main)=>{if(main&&!inPlace) ready=false})
  wc.session.setPermissionCheckHandler((contents,permission,requestingOrigin)=>
    contents===wc && (requestingOrigin===origin || requestingOrigin===origin+'/') && ['media','display-capture','speaker-selection','clipboard-sanitized-write'].includes(permission))
  const allowed=new Set()
  wc.session.setPermissionRequestHandler(async(contents,permission,cb,details)=>{
    if(contents!==wc || !trusted(wc.mainFrame) || !details.isMainFrame) return cb(false)
    if(permission!=='media') return cb(['display-capture','speaker-selection','clipboard-sanitized-write'].includes(permission))
    try{
      for(const type of details.mediaTypes || []){
        const key=type==='audio'?'microphone':'camera'
        if(allowed.has(key)) continue
        const {response}=await dialog.showMessageBox(win,{message:'Permitir ao Gaio usar '+(key==='camera'?'a câmera':'o microfone')+' nesta sessão?',buttons:['Permitir','Cancelar'],cancelId:1,defaultId:1})
        if(response!==0 || (mac && !await systemPreferences.askForMediaAccess(key))) return cb(false)
        allowed.add(key)
      }
      cb(trusted(wc.mainFrame))
    }catch{cb(false)}
  })
  wc.session.setDisplayMediaRequestHandler(async(req,cb)=>{
    if(!trusted(req.frame)||!req.userGesture) return cb(null)
    try{
      const sources=await desktopCapturer.getSources({types:['screen','window'],thumbnailSize:{width:0,height:0}})
      const list=sources.filter(s=>s.id.startsWith('screen:')).slice(0,8)
      const windows=sources.filter(s=>s.id.startsWith('window:'))
      let page=0
      while(true){
        const choices=[...list,...windows.slice(page,page+6)]
        const more=windows.length>6
        const {response}=await dialog.showMessageBox(win,{message:'Escolha a tela ou janela para transmitir',buttons:['Cancelar',...choices.map(s=>s.name.slice(0,65)),...(more?['Outras janelas']:[])],cancelId:0,defaultId:0})
        if(!response || !trusted(req.frame)) return cb(null)
        if(choices[response-1]) return cb({video:choices[response-1]})
        page=page+6>=windows.length?0:page+6
      }
    }catch{cb(null)}
  },{useSystemPicker:true})
  tray=new Tray(nativeImage.createFromPath(path.join(__dirname,'tray.png')).resize({width:18,height:18}))
  tray.on('click',show)
  const mute=()=>wc.send('mute')
  const shortcut=globalShortcut.register('CommandOrControl+Shift+M',mute)
  tray.setContextMenu(Menu.buildFromTemplate([
    {label:'Abrir Gaio',click:show},
    {label:'Alternar microfone'+(shortcut?' (Ctrl/Cmd + Shift + M)':''),click:mute},
    {label:'Abrir ao iniciar',type:'checkbox',checked:app.getLoginItemSettings().openAtLogin,click:item=>app.setLoginItemSettings({openAtLogin:item.checked})},
    {label:'Sair do Gaio',click:()=>app.quit()}
  ]))
  badge(0)
  win.on('close',e=>{if(!quitting){e.preventDefault();win.hide()}})
  win.on('focus',()=>badge(0))
  require('./activity-ipc.cjs')({win,app,dialog,ipcMain,trusted})
  ipcMain.on('ready-invite',e=>{if(trusted(e.senderFrame)){ready=true;deliver()}})
  ipcMain.on('clear',e=>{if(trusted(e.senderFrame))badge(0)})
  ipcMain.on('notice',(e,kind)=>{
    if(!trusted(e.senderFrame)||win.isFocused()) return
    badge(count+1)
    if(Date.now()-last<2000) return
    last=Date.now()
    const note=new Notification({title:'Gaio',body:kind==='mention'?'Você foi mencionado':kind==='dm'?'Nova mensagem direta':'Nova mensagem na comunidade'})
    note.on('click',show)
    note.show()
  })
  wc.on('did-fail-load',(_e,code,_desc,_url,main)=>{
    if(main && code!==-3) dialog.showMessageBox(win,{message:'Não foi possível abrir o Gaio. Confira a conexão.',buttons:['Tentar novamente','Sair']}).then(({response})=>response?app.quit():win.loadURL(origin))
  })
  win.loadURL(origin).catch(()=>{})
  if(app.isPackaged && require('./package.json').signedUpdates){
    const {autoUpdater}=require('electron-updater')
    require('electron').autoUpdater.on('before-quit-for-update',()=>quitting=true)
    const check=()=>autoUpdater.checkForUpdatesAndNotify().catch(()=>{})
    check()
    setInterval(check,6*3600000).unref()
  }
}
if(!app.requestSingleInstanceLock()) app.quit()
else{
  app.on('open-url',(e,url)=>{e.preventDefault();invite(url)})
  app.on('second-instance',(_e,args)=>{args.forEach(invite);show()})
  app.on('activate',show)
  app.on('before-quit',()=>quitting=true)
  app.on('will-quit',()=>globalShortcut.unregisterAll())
  process.argv.forEach(invite)
  app.whenReady().then(setup)
}
