// Local server: node tools/serve.mjs [port]
import {createServer} from 'node:http'
import {createReadStream} from 'node:fs'
import {stat} from 'node:fs/promises'
import {extname,join,normalize,sep} from 'node:path'
import {fileURLToPath} from 'node:url'

const root=normalize(fileURLToPath(new URL('..',import.meta.url)))
const port=Number(process.argv[2])||8325
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.md':'text/plain; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.wasm':'application/wasm','.glb':'model/gltf-binary','.gltf':'model/gltf+json'}
createServer(async(request,response)=>{
 try{
  const path=decodeURIComponent(new URL(request.url,'http://localhost').pathname)
  const file=normalize(join(root,path.endsWith('/')?path+'index.html':path))
  if(!file.startsWith(root)||file.split(sep).includes('.git')||!(await stat(file)).isFile())throw Error('not found')
  response.writeHead(200,{'Content-Type':types[extname(file)]??'application/octet-stream','Cache-Control':'no-cache'})
  createReadStream(file).on('error',()=>response.destroy()).pipe(response)
 }catch{response.writeHead(404).end('404')}
}).listen(port,'127.0.0.1',()=>process.stdout.write(`http://localhost:${port}/\n`))
