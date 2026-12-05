import { createServer } from "node:http";
import { readFile, realpath, stat, mkdtemp, writeFile, rm } from "node:fs/promises";
import { constants } from "node:fs";
import { spawn, execFile as execFileCallback } from "node:child_process";
import { promisify } from "node:util";
import { homedir, tmpdir } from "node:os";
import { dirname, extname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
const execFile = promisify(execFileCallback);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const HOST = "127.0.0.1";
const PORT = 43171;
const BASE_URL = "http://" + HOST + ":" + PORT;
const MAX_BODY_BYTES = 15000000;
const MAX_IMAGE_CHARS = 13000000;
const mime = {".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json; charset=utf-8",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".svg":"image/svg+xml",".ico":"image/x-icon",".glb":"model/gltf-binary"};
let codexBinary = null;
let activeTask = false;
function reply(res,status,value){res.writeHead(status,{"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store"});res.end(JSON.stringify(value));}
function cleanEnv(){const env={...process.env};delete env.OPENAI_API_KEY;delete env.CODEX_API_KEY;delete env.OPENAI_BASE_URL;return env;}
async function findCodex(){
 const list=[join(homedir(),".local","bin","codex"),"/opt/homebrew/bin/codex","/usr/local/bin/codex","/usr/bin/codex"];
 for(const path of list){try{await execFile("test",["-x",path]);return path;}catch{}}
 try{const out=await execFile("which",["codex"],{timeout:5000,env:cleanEnv()});return out.stdout.trim()||null;}catch{return null;}
}
async function codexStatus(){
 codexBinary=codexBinary||await findCodex();
 if(!codexBinary)return{installed:false,authenticated:false,method:"missing"};
 try{
  const result=await execFile(codexBinary,["login","status"],{timeout:10000,env:cleanEnv()});
  const output=String(result.stdout||"")+" "+String(result.stderr||"");
  const apiKey=/api[ _-]?key/i.test(output);
  const chatgpt=/chatgpt|oauth/i.test(output);
  return{installed:true,authenticated:result.code===0&&chatgpt&&!apiKey,method:apiKey?"api-key":chatgpt?"chatgpt":"signed-out",message:apiKey?"Codex verwendet einen API-Key.":chatgpt?"ChatGPT-Konto verbunden.":"Noch nicht angemeldet."};
 }catch{return{installed:true,authenticated:false,method:"signed-out",message:"Bitte mit ChatGPT anmelden."};}
}
async function readJsonBody(req){
 const chunks=[];let size=0;
 for await(const chunk of req){size+=chunk.length;if(size>MAX_BODY_BYTES)throw Object.assign(new Error("Anfrage zu groß."),{status:413});chunks.push(chunk);}
 try{return JSON.parse(Buffer.concat(chunks).toString("utf8"));}catch{throw Object.assign(new Error("Ungültiges JSON."),{status:400});}
}
async function serveStatic(req,res,pathname){
 let decoded;try{decoded=decodeURIComponent(pathname);}catch{res.writeHead(400);return res.end("Bad request");}
 let relativePath=decoded.replace(/^\\/+ /,"");
 relativePath=decoded.replace(/^\\/+ /,"");
 relativePath=decoded.replace(/^\\/+ /,"");
 relativePath=decoded.replace(/^\\/+ /,"");
 relativePath=decoded.replace(/^\\/+ /,"");
 relativePath=decoded.replace(/^\\/+ /,"");
 relativePath=decoded.replace(/^\\/+ /,"");
 relativePath=decoded.replace(/^\\/+ /,"");
 relativePath=decoded.replace(/^\\/+ /,"");
 relativePath=decoded.replace(/^\\/+ /,"");
 relativePath=decoded.replace(/^\\/+ /,"");
 relativePath=decoded.replace(/^\\/+ /,"");
 relativePath=decoded.replace(/^\\/+ /,"");
 relativePath=decoded.replace(/^\\/+ /,"");
 relativePath=decoded.replace(/^\\/+ /,"");
 if(!relativePath)relativePath="index.html";
 if(relativePath.split("/").some(part=>part.startsWith("."))){res.writeHead(404);return res.end("Not found");}
 let filePath=resolve(ROOT,relativePath);
 if(filePath!==ROOT&&!filePath.startsWith(ROOT+sep)){res.writeHead(403);return res.end("Forbidden");}
 try{const real=await realpath(filePath);if(real!==ROOT&&!real.startsWith(ROOT+sep)){res.writeHead(403);return res.end("Forbidden");}const info=await stat(real);if(info.isDirectory())filePath=join(real,"index.html");else filePath=real;const content=await readFile(filePath);res.writeHead(200,{"Content-Type":mime[extname(filePath).toLowerCase()]||"application/octet-stream","Cache-Control":"no-store"});res.end(content);}catch{res.writeHead(404);res.end("Not found");}
}
const server=createServer(async(req,res)=>{
 let url;try{url=new URL(req.url||"/",BASE_URL);}catch{res.writeHead(400);return res.end("Bad request");}
 if(url.pathname==="/api/health"&&req.method==="GET")return reply(res,200,{ok:true,...await codexStatus()});
 if(url.pathname.startsWith("/api/"))return reply(res,404,{error:"Route not found"});
 if(req.method!=="GET"&&req.method!=="HEAD"){res.writeHead(405);return res.end("Method not allowed");}
 return serveStatic(req,res,url.pathname);
});
server.listen(PORT,HOST,()=>{console.log("Secret Tales local server: "+BASE_URL);spawn("open",[BASE_URL+"/generator/chatgpt-building-studio.html"],{stdio:"ignore",detached:true}).unref();});
