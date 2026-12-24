import { NextResponse } from "next/server";
import { getCloudflareContext } from "@opennextjs/cloudflare";
type RateLimiter={limit(input:{key:string}):Promise<{success:boolean}>};
type R=Record<string,unknown>;
const fail=(error:string,status:number)=>NextResponse.json({error},{status,headers:{"Cache-Control":"no-store"}});
function obj(v:unknown):R{return v&&typeof v==="object"&&!Array.isArray(v)?v as R:{}}
function str(o:R,...keys:string[]):string{for(const k of keys)if(typeof o[k]==="string"&&(o[k] as string).trim())return(o[k] as string).trim().slice(0,300);return""}
function num(v:unknown):number{if(typeof v==="number"&&Number.isFinite(v))return Math.max(0,v);if(typeof v==="string"&&v.trim()&&Number.isFinite(Number(v)))return Math.max(0,Number(v));return 0}
function volume(o:R):number{const m=obj(o.market);return num(m.volume24h??m.volume_24h??o.volume24h??o.volume_24h)}
function creator(o:R):string{const u=obj(o.user),c=obj(o.creator);const a=str(o,"token_admin","tokenAdmin","creator_address","creatorAddress")||str(c,"address","walletAddress")||str(u,"verifiedAddress","address")||str(o,"deployer","deployer_address","msg_sender","msgSender");return /^0x[a-fA-F0-9]{40}$/.test(a)?a:""}
export const dynamic="force-dynamic";
export async function GET(request:Request){
 try{
  const env=getCloudflareContext().env as unknown as {CLANKRECAP_ONCHAIN_LIMITER?:RateLimiter};const limiter=env.CLANKRECAP_ONCHAIN_LIMITER;const ip=request.headers.get("cf-connecting-ip");
  if(!limiter||!ip)return fail("Creator leaderboard protection is not configured yet.",503);
  if(!(await limiter.limit({key:"creators-leaderboard:"+ip})).success)return fail("Too many leaderboard requests. Please wait a minute.",429);
  const map=new Map<string,{address:string;volume24hUsd:number;tokenCount:number;name:string;username:string;avatar:string;tokens:Array<{address:string;name:string;symbol:string;volume24hUsd:number}>}>();
  let cursor="",scanned=0;
  for(let p=0;p<5;p++){
   const url=new URL("https://www.clanker.world/api/tokens");url.searchParams.set("chainId","8453");url.searchParams.set("limit","20");url.searchParams.set("sortBy","volume-h24");url.searchParams.set("includeMarket","true");url.searchParams.set("includeUser","true");if(cursor)url.searchParams.set("cursor",cursor);
   const res=await fetch(url,{headers:{Accept:"application/json"},signal:AbortSignal.timeout(10000)});if(!res.ok)return fail("Clanker data is temporarily unavailable. Please try again.",502);
   const payload=obj(await res.json());if(!Array.isArray(payload.data))return fail("Clanker returned an unexpected creator response.",502);
   for(const v of payload.data){const t=obj(v),address=creator(t);if(!address)continue;const key=address.toLowerCase(),u=obj(t.user),c=obj(t.creator),amount=volume(t);
    const item=map.get(key)||{address,volume24hUsd:0,tokenCount:0,name:str(u,"displayName","display_name","name")||str(c,"displayName","name"),username:str(u,"username","handle")||str(c,"username","handle"),avatar:str(u,"pfpUrl","pfp_url","avatar","avatarUrl")||str(c,"pfpUrl","avatar"),tokens:[]};
    item.volume24hUsd+=amount;item.tokenCount++;const tokenAddress=str(t,"contract_address","address");if(/^0x[a-fA-F0-9]{40}$/.test(tokenAddress))item.tokens.push({address:tokenAddress,name:str(t,"name")||"Unnamed token",symbol:str(t,"symbol")||"—",volume24hUsd:amount});
    if(!item.name)item.name=str(u,"displayName","display_name","name")||str(c,"displayName","name");if(!item.username)item.username=str(u,"username","handle")||str(c,"username","handle");if(!item.avatar)item.avatar=str(u,"pfpUrl","pfp_url","avatar","avatarUrl")||str(c,"pfpUrl","avatar");map.set(key,item);
   }
   scanned+=payload.data.length;cursor=typeof payload.cursor==="string"?payload.cursor:"";if(!cursor||!payload.data.length)break;
  }
  const creators=[...map.values()].sort((a,b)=>b.volume24hUsd-a.volume24hUsd).slice(0,10).map(v=>({...v,tokens:v.tokens.sort((a,b)=>b.volume24hUsd-a.volume24hUsd).slice(0,3)}));
  return NextResponse.json({chain:"Base",chainId:8453,period:"24h",scannedTokens:scanned,creators,scope:"Top 100 Clanker tokens on Base by 24-hour trading volume. Creator attribution uses token admin/deployer addresses in Clanker's public token metadata."},{headers:{"Cache-Control":"public, s-maxage=60, stale-while-revalidate=120"}});
 }catch(e){if(e instanceof Error&&e.name==="TimeoutError")return fail("Clanker took too long to respond. Please refresh in a moment.",504);return fail("Could not connect to Clanker right now.",502)}
}