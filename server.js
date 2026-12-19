import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./dist/',import.meta.url))
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.jpg':'image/jpeg','.webp':'image/webp','.m4a':'audio/mp4'}
createServer(async(req,res)=>{
 try{
  const path=decodeURIComponent(new URL(req.url,'http://localhost').pathname)
  const file=resolve(root,'.'+(path==='/'?'/index.html':path))
  if(!file.startsWith(root)||!types[extname(file)])throw Error()
  const data=await readFile(file)
  res.writeHead(200,{'Content-Type':types[extname(file)],'Content-Length':data.length})
  res.end(data)
 }catch{res.writeHead(404);res.end('Not found')}
}).listen(process.env.PORT||3000,()=>console.log('Listening on port '+(process.env.PORT||3000)))
