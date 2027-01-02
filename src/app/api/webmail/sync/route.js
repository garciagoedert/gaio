import { mailAccess } from "../access";
import { syncPage } from "./inbox.mjs";

export const maxDuration = 60;
export async function POST(request) {
  const db = await mailAccess(request);
  if (!db) return Response.json({error:"Acesso restrito"},{status:403});
  const key = process.env.RESEND_API_KEY;
  if (!key) return Response.json({error:"Resend indisponível"},{status:503});
  const after = new URL(request.url).searchParams.get("after");
  let last = 0;
  async function read(path) {
    await new Promise(resolve=>setTimeout(resolve,Math.max(0,last+600-Date.now())));
    last=Date.now();
    const res=await fetch("https://api.resend.com/emails/receiving"+path,{
      headers:{Authorization:"Bearer "+key},cache:"no-store",signal:AbortSignal.timeout(7000)
    });
    if (!res.ok) throw Error("Resend "+res.status);
    return res.json();
  }
  try {
    return Response.json(await syncPage(db,read,after));
  } catch (err) {
    console.error("webmail sync", /^Resend \d+$/.test(err.message)?err.message:err.code||"failed");
    return Response.json({error:"Falha ao sincronizar com o Resend. Exibindo mensagens salvas."},{status:502});
  }
}
