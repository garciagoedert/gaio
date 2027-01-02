import { createHash } from "node:crypto";
import { convert } from "html-to-text";

export function destinations(mail) {
  const addresses = [...(mail.to || []), ...(mail.cc || []), ...(mail.bcc || [])]
    .map(s => (s.match(/<([^<>]+)>/)?.[1] || s).trim().toLowerCase())
    .filter(s => /^[^\s@<>]+@gaio\.app$/.test(s));
  return [...new Set(addresses)].map(mailbox => ({
    mailbox,
    id: createHash("sha256").update("resend:"+mail.id+":"+mailbox).digest("hex").slice(0,32)
      .replace(/^(........)(....)(....)(....)(............)$/, "$1-$2-$3-$4-$5")
  }));
}

export async function syncPage(db, read, after) {
  const page = await read("?limit=50" + (after ? "&after="+encodeURIComponent(after) : ""));
  const items = page.data.flatMap(mail => destinations(mail).map(dest => ({...dest, mail})));
  const known = new Set();
  for (let i=0; i<items.length; i+=80) {
    const {data,error} = await db.from("webmail_messages").select("id").in("id",items.slice(i,i+80).map(x=>x.id));
    if (error) throw error;
    data.forEach(row=>known.add(row.id));
  }
  let count=0;
  for (const mail of page.data) {
    const missing = items.filter(x=>x.mail===mail && !known.has(x.id));
    if (!missing.length) continue;
    if (count===5) return {next:after || "",more:true};
    const full = await read("/"+encodeURIComponent(mail.id));
    if (full.id!==mail.id) throw Error("Invalid message");
    const body = full.text?.trim() || convert(full.html || "",{wordwrap:false,selectors:[{selector:"img",format:"skip"}]});
    const rows = missing.map(({id,mailbox})=>({
      id,mailbox,folder:"inbox",from_address:full.from,to_address:full.to.join(", "),
      cc_address:(full.cc||[]).join(", "),subject:full.subject||"(Sem assunto)",
      body:(body+(full.attachments?.length?"\n\n[Anexos disponíveis no Resend]":"")).replaceAll("\u0000",""),
      created_at:full.created_at || mail.created_at
    }));
    const {error} = await db.from("webmail_messages").upsert(rows,{onConflict:"id",ignoreDuplicates:true});
    if (error) throw error;
    count++;
  }
  return {more:!!page.has_more,next:page.has_more?page.data.at(-1).id:""};
}
