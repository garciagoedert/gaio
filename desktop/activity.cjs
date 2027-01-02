const {execFile}=require('node:child_process')
const {promisify}=require('node:util')
const fs=require('node:fs/promises')
const path=require('node:path')
const run=promisify(execFile)
const games=new Map(Object.entries({
  'valorant-win64-shipping.exe':'VALORANT','cs2.exe':'Counter-Strike 2',
  'league of legends.exe':'League of Legends','leagueoflegends':'League of Legends',
  'league of legends':'League of Legends','minecraft.windows.exe':'Minecraft',
  'robloxplayerbeta.exe':'Roblox','robloxplayer':'Roblox','gta5.exe':'Grand Theft Auto V',
  'gta5_enhanced.exe':'Grand Theft Auto V','fortniteclient-win64-shipping.exe':'Fortnite',
  'dota2.exe':'Dota 2','dota2':'Dota 2','rocketleague.exe':'Rocket League',
  'overwatch.exe':'Overwatch','eldenring.exe':'ELDEN RING','r5apex.exe':'Apex Legends',
  'stardew valley':'Stardew Valley','stardew valley.exe':'Stardew Valley'
}))
const clean=value=>String(value||'').replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,100)
async function output(file,args){
  return (await run(file,args,{windowsHide:true,timeout:9000,maxBuffer:4194304})).stdout.trim()
}
const powershell=script=>output(path.win32.join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe'),
  ['-NoProfile','-NonInteractive','-Command',"[Console]::OutputEncoding=[Text.UTF8Encoding]::new();$ErrorActionPreference='Stop';"+script])
async function processes(){
  const out=process.platform==='darwin' ?
    await output('/bin/ps',['-U',require('node:os').userInfo().username,'-ww','-o','comm=']) :
    await powershell('Get-Process | ForEach-Object { if ($_.Path) { $_.Path } }')
  return out.split(/\r?\n/).map(v=>v.trim()).filter(Boolean)
}
// Only resolve metadata for running executables inside Steam libraries.
async function steamName(dir,folder){
  const files=await fs.readdir(dir)
  for(const file of files.filter(f=>/^appmanifest_\d+\.acf$/i.test(f))){
    const full=path.join(dir,file)
    const stat=await fs.lstat(full)
    if(!stat.isFile()||stat.size>524288) continue
    const name=manifest(await fs.readFile(full,'utf8'),folder)
    if(name) return name
  }
}
function manifest(data,folder){
  const install=data.match(/"installdir"\s+"([^"]+)"/i)?.[1]
  if(install?.toLowerCase()===folder.toLowerCase()) return clean(data.match(/"name"\s+"([^"]+)"/i)?.[1])
}
async function detect(paths,options,resolve=steamName){
  const candidates=new Map()
  let known
  for(const raw of paths){
    const file=raw.replaceAll('\\','/')
    const base=file.split('/').pop().toLowerCase()
    if(options.games){
      const custom=options.custom?.find(g=>g.file===raw || (g.file.endsWith('.app') && raw.startsWith(g.file+'/Contents/MacOS/')))
      if(custom) return {name:custom.name,source:'manual'}
      if(games.has(base)) known ||= {name:games.get(base),source:'catalog'}
    }
    const m=options.steam && file.match(/^(.+\/steamapps)\/common\/([^/]+)\//i)
    if(m && !file.startsWith('//') && !/^(steamworks shared|steamvr|steam controller configs)$/i.test(m[2])
      && !/^(crash|unins|setup|easyanticheat|unitycrash|launcher|redist)/.test(base))
      candidates.set(m[1]+'/common/'+m[2],m)
  }
  for(const [,dir,folder] of candidates.values()){
    const name=await resolve(dir,folder).catch(()=>null)
    if(name) return {name,source:'Steam'}
  }
  return known||null
}
const winMusic=String.raw`
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$mgr=[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager,Windows.Media.Control,ContentType=WindowsRuntime]
$props=[Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties,Windows.Media.Control,ContentType=WindowsRuntime]
function Resolve-WinRT($op,$type){
 $method=[System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.IsGenericMethod -and $_.GetParameters().Count -eq 1 -and $_.GetGenericArguments().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -like 'IAsyncOperation*' } | Select-Object -First 1
 return $method.MakeGenericMethod($type).Invoke($null,@($op)).GetAwaiter().GetResult()
}
$manager=Resolve-WinRT ($mgr::RequestAsync()) $mgr
foreach($session in $manager.GetSessions()){
 if($session.SourceAppUserModelId -match '^(Spotify.exe$|Spotify$|SpotifyAB.SpotifyMusic_)' -and $session.GetPlaybackInfo().PlaybackStatus.ToString() -eq 'Playing'){
  $track=Resolve-WinRT ($session.TryGetMediaPropertiesAsync()) $props
  if($track.Title){Write-Output ($track.Title+' — '+$track.Artist)}
  break
 }
}`
async function spotify(){
  if(process.platform==='win32') return clean(await powershell(winMusic))
  // JXA checks running() before addressing the player, so it won't launch Spotify.
  return clean(await output('/usr/bin/osascript',['-l','JavaScript','-e',
    'const app=Application("com.spotify.client"); if(app.running() && app.playerState()==="playing"){const t=app.currentTrack(); t.name()+" — "+t.artist()}']))
}
function createReader(list=processes,music=spotify){
  let previous
  return async function read(options){
    const errors=[]
    let game=null,track=''
    if(options.games||options.steam){
      try {game=await detect(await list(),options)} catch {errors.push('games')}
    }
    if(game) game.since=previous?.name===game.name ? previous.since : Date.now()
    previous=game
    if(options.spotify){
      try {track=await music()} catch {errors.push('spotify')}
    }
    return {game,track,errors}
  }
}
module.exports={createReader,detect,manifest,clean}
