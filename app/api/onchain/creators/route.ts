import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
type RateLimiter={limit(input:{key:string}):Promise<{success:boolean}>};
type R=Record<string,unknown>;
type TokenRow={address:string;name:string;symbol:string;volume24hUsd:number;raw:R};
const fail=(error:string,status:number)=>NextResponse.json({error},{status,headers:{"Cache-Control":"no-store"}});
const obj=(v:unknown):R=>v&&typeof v==="object"&&!Array.isArray(v)?v as R:{};
function str(o:R,...keys:string[]):string{for(const k of keys)if(typeof o[k]==="string"&&(o[k] as string).trim())return(o[k] as string).trim().slice(0,500);return""}
function num(v:unknown):number{if(typeof v==="number"&&Number.isFinite(v))return Math.max(0,v);if(typeof v==="string"&&v.trim()&&Number.isFinite(Number(v)))return Math.max(0,Number(v));return 0}
function volume(o:R):number{const m=obj(o.market),md=obj(o.marketData),d=obj(o.market_data),stats=obj(o.stats);return num(m.volume24h??m.volume_24h??m.volume_h24??md.volume24h??md.volume_h24??d.volume24h??d.volume_h24??o.volume24h??o.volume_24h??o.volume_h24??stats.volume24h)}
function creator(o:R):string{
 const u=obj(o.user),c=obj(o.creator),r=obj(o.related),ru=obj(r.user);
 const a=str(o,"token_admin","tokenAdmin","token_admin_address","tokenAdminAddress","creator_address","creatorAddress","admin")
 ||str(c,"address","walletAddress","wallet_address")||str(u,"verifiedAddress","verified_address","address","walletAddress")
 ||str(ru,"verifiedAddress","address")||str(o,"deployer","deployer_address","msg_sender","msgSender");
 return /^0x[a-fA-F0-9]{40}$/.test(a)?a:"";
}
function walk(o:unknown,depth=0):R[]{if(depth>4||!o||typeof o!=="object")return[];if(Array.isArray(o))return o.flatMap(v=>walk(v,depth+1));const r=o as R;return[r,...Object.values(r).flatMap(v=>walk(v,depth+1))]}
function profileFields(data:unknown){
 const rows=walk(data),pick=(keys:string[])=>{for(const row of rows){const value=str(row,...keys);if(value)return value}return""};
 return {name:pick(["displayName","display_name","name"]),username:pick(["username","handle","fname"]),avatar:pick(["pfpUrl","pfp_url","avatarUrl","avatar_url","avatar","profileImage","profile_image","imageUrl","image_url"])};
}
function imageUrl(v:string){return /^https?:\/\//i.test(v)&&!v.toLowerCase().endsWith(".svg")?v:""}
async function json(url:string):Promise<unknown>{const r=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(8000)});if(!r.ok)throw new Error("upstream");return r.json()}
async function mapLimit<T,RV>(items:T[],limit:number,fn:(item:T)=>Promise<RV>):Promise<RV[]>{const out:RV[]=[];let next=0;const workers=Array.from({length:Math.min(limit,items.length)},async()=>{while(next<items.length){const i=next++;out[i]=await fn(items[i])}});await Promise.all(workers);return out}
export const dynamic="force-dynamic";
export async function GET(request:Request){
 try{
  const env=getCloudflareContext().env as unknown as {CLANKRECAP_ONCHAIN_LIMITER?:RateLimiter};const limiter=env.CLANKRECAP_ONCHAIN_LIMITER;const ip=request.headers.get("cf-connecting-ip");
  if(!limiter||!ip)return fail("Creator leaderboard protection is not configured yet.",503);
  if(!(await limiter.limit({key:"creators-leaderboard:"+ip})).success)return fail("Too many leaderboard requests. Please wait a minute.",429);
  const tokens:TokenRow[]=[];let cursor="",scanned=0;
  for(let p=0;p<5;p++){
   const url=new URL("https://www.clanker.world/api/tokens");url.searchParams.set("chainId","8453");url.searchParams.set("limit","20");url.searchParams.set("sortBy","volume-h24");url.searchParams.set("includeMarket","true");url.searchParams.set("includeUser","true");if(cursor)url.searchParams.set("cursor",cursor);
   const payload=obj(await json(url.toString()));if(!Array.isArray(payload.data))return fail("Clanker returned an unexpected token response.",502);
   for(const value of payload.data){const t=obj(value),address=str(t,"contract_address","address");if(/^0x[a-fA-F0-9]{40}$/.test(address))tokens.push({address,name:str(t,"name")||"Unnamed token",symbol:str(t,"symbol")||"—",volume24hUsd:volume(t),raw:t})}
   scanned+=payload.data.length;cursor=typeof payload.cursor==="string"?payload.cursor:"";if(!cursor||!payload.data.length)break;
  }
  // Clanker's list and market-detail routes expose market data in different shapes.
  // Read the documented market endpoint per token so an omitted list-market field never silently becomes zero.
  await mapLimit(tokens,8,async token=>{try{const data=obj(await json("https://www.clanker.world/api/tokens/"+token.address+"/market?chainId=8453"));const market=obj(data.market);const actual=num(market.volume24h??market.volume_24h??market.volume_h24);if(actual>0||token.volume24hUsd===0)token.volume24hUsd=actual}catch{/* retain any market volume embedded in the list response */}});
  const groups=new Map<string,{address:string;volume24hUsd:number;tokenCount:number;name:string;username:string;avatarCandidates:string[];tokens:Array<{address:string;name:string;symbol:string;volume24hUsd:number}>}>();
  for(const token of tokens){const t=token.raw,address=creator(t);if(!address)continue;const key=address.toLowerCase(),u=obj(t.user),c=obj(t.creator),rel=obj(t.related),ru=obj(rel.user);
   const current=groups.get(key)||{address,volume24hUsd:0,tokenCount:0,name:str(u,"displayName","display_name","name")||str(ru,"displayName","display_name","name")||str(c,"displayName","name"),username:str(u,"username","handle")||str(ru,"username","handle")||str(c,"username","handle"),avatarCandidates:[],tokens:[]};
   current.volume24hUsd+=token.volume24hUsd;current.tokenCount++;
   const candidates=[str(u,"pfpUrl","pfp_url","avatar","avatarUrl"),str(ru,"pfpUrl","pfp_url","avatar","avatarUrl"),str(c,"pfpUrl","avatar"),str(t,"creatorPfpUrl","creator_pfp_url")].map(imageUrl).filter(Boolean);
   current.avatarCandidates.push(...candidates);
   current.tokens.push({address:token.address,name:token.name,symbol:token.symbol,volume24hUsd:token.volume24hUsd});groups.set(key,current);
  }
  const leaders=[...groups.values()].sort((a,b)=>b.volume24hUsd-a.volume24hUsd).slice(0,10);
  const creators=await mapLimit(leaders,5,async item=>{
   let profile:unknown=null;try{profile=await json("https://www.clanker.world/api/creator/"+item.address)}catch{}
   let walletProfile:unknown=null;try{walletProfile=await json("https://www.clanker.world/api/get-user-by-address?address="+item.address)}catch{}
   const p=profileFields(profile),w=profileFields(walletProfile);
   const candidates=[imageUrl(p.avatar),imageUrl(w.avatar),...item.avatarCandidates,
    item.username?"https://unavatar.io/farcaster/"+encodeURIComponent(item.username):"",
    item.username?"https://unavatar.io/twitter/"+encodeURIComponent(item.username.replace(/^@/,"")):"",
    "https://metadata.ens.domains/mainnet/avatar/"+item.address].filter(Boolean);
   return {...item,name:item.name||p.name||w.name,username:item.username||p.username||w.username,avatarCandidates:[...new Set(candidates)],tokens:item.tokens.sort((a,b)=>b.volume24hUsd-a.volume24hUsd).slice(0,3)};
  });
  const totalVolume=tokens.reduce((sum,t)=>sum+t.volume24hUsd,0);
  return NextResponse.json({chain:"Base",chainId:8453,period:"24h",scannedTokens:scanned,marketDataTokens:tokens.filter(t=>t.volume24hUsd>0).length,totalVolume24hUsd:totalVolume,creators,scope:"Top 100 Clanker tokens on Base by 24-hour trading volume. Volume is read from each token's documented market endpoint. Profile images are resolved from Clanker creator profiles, Farcaster user data, token creator metadata, and public avatar providers."},{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=120"}});
 }catch(e){if(e instanceof Error&&e.name==="TimeoutError")return fail("Clanker took too long to respond. Please refresh in a moment.",504);return fail("Could not connect to Clanker right now.",502)}
}