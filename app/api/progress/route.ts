import { NextRequest,NextResponse } from 'next/server';
import { readProfile,progressSnapshot,progressHistory } from '@/lib/accounts';
import { validateBackup } from '@/lib/progressBackup';

export const dynamic='force-dynamic';
const response=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
async function owner(req:NextRequest){
  const user=await readProfile(req.cookies.get('jlpt_session')?.value);
  return user && req.headers.get('x-learner-id')===user.id ? user.id : null;
}
export async function GET(req:NextRequest){
  try {
    const id=await owner(req);
    if (!id) return response({},401);
    const query = req.nextUrl.searchParams;
    if (query.has('history')) {
      if (!query.get('history')) return response({versions:await progressHistory(id)});
      const revision=Number(query.get('history'));
      if (!Number.isSafeInteger(revision) || revision<=0) return response({},400);
      const backup=await progressHistory(id,revision);
      return backup ? response({backup}) : response({},404);
    }
    const since=Number(query.get('since') || -1);
    return response(await progressSnapshot(id, undefined, Number.isSafeInteger(since)?since:-1)
      ?? {revision:0,backup:null});
  } catch { return response({},503); }
}
export async function POST(req:NextRequest){
  if (req.headers.get('x-jlpt-client')!=='web' || req.headers.get('content-type')!=='application/json' ||
    (req.headers.has('sec-fetch-site') && req.headers.get('sec-fetch-site')!=='same-origin')) return response({},403);
  if (Number(req.headers.get('content-length'))>3500000) return response({},413);
  try {
    const id=await owner(req);
    if (!id) return response({},401);
    const text=await req.text();
    if (Buffer.byteLength(text)>3500000) return response({},413);
    let revision, payload;
    try {
      const data=JSON.parse(text);
      revision=data.revision;
      if (!Number.isSafeInteger(revision) || revision<0) return response({},400);
      payload=JSON.stringify(validateBackup(data.backup,id));
    } catch { return response({},400); }
    const saved=await progressSnapshot(id,{revision,payload});
    return saved ? response({revision:saved.revision}) : response({},409);
  } catch { return response({},503); }
}
