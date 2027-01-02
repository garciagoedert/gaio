import { supabase } from "./supabase";
export async function rpc(fn, params) {
  if (!supabase) throw Error("Entre com sua conta online.");
  const { data, error } = await supabase.rpc(fn, params);
  if (error) throw Error(error.message || "Ação indisponível.");
  return data;
}
export const socialAction = (action, p = {}) => rpc("ga_social", { action, p });
export const publicCard = (page_type, handle, visit = false) =>
  rpc("ga_card", { page_type, handle, visit });
export const serverAction = (s, action, p = {}) =>
  rpc("ga_server", { s, action, p });
export const chatAction = (peer, dm, action, p = {}) =>
  rpc("ga_chat", { peer, dm, action, p });
export function external(raw) {
  try {
    const u = new URL(raw);
    if (u.protocol === "https:" && !u.username && !u.password) return u.href;
  } catch {}
  return "";
}
export function picture(raw) {
  return typeof raw === "string" &&
    /^data:image\/(jpeg|png|webp);base64,/.test(raw)
    ? raw
    : external(raw);
}
export async function compress(file, width = 1120) {
  if (
    !file ||
    file.size > 10000000 ||
    !/^image\/(jpeg|png|webp)$/.test(file.type)
  )
    throw Error("Escolha JPG, PNG ou WebP até 10 MB.");
  const img = await createImageBitmap(file);
  try {
    const c = document.createElement("canvas");
    for (const scale of [1, 0.75, 0.5, 0.35]) {
      const ratio = Math.min(
        1,
        (width * scale) / Math.max(img.width, img.height),
      );
      c.width = Math.max(1, Math.round(img.width * ratio));
      c.height = Math.max(1, Math.round(img.height * ratio));
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const url = c.toDataURL("image/jpeg", 0.78);
      if (url.length < 170000) return url;
    }
    throw Error("Tente uma foto menor.");
  } finally {
    img.close();
  }
}
