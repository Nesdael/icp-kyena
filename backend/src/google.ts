import { createSign } from "node:crypto";

// Lee una hoja de Google Sheets privada con una cuenta de servicio (solo lectura)
const ID = process.env.GOOGLE_SHEET_ID?.trim() ?? "";
const CREDENCIALES = process.env.GOOGLE_CREDENCIALES?.trim() ?? ""; // el JSON completo que entrega Google
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const XLSX = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";

export const hayGoogle = ID !== "" && CREDENCIALES !== "";

let token = { valor: "", vence: 0 };

const base64 = (dato: object) => Buffer.from(JSON.stringify(dato)).toString("base64url");

async function pedirToken(): Promise<string> {
  if (token.vence > Date.now()) return token.valor;
  const { client_email, private_key } = JSON.parse(CREDENCIALES) as { client_email: string; private_key: string };
  const ahora = Math.floor(Date.now() / 1000);
  const contenido = `${base64({ alg: "RS256", typ: "JWT" })}.${base64({
    iss: client_email,
    scope: "https://www.googleapis.com/auth/drive.readonly",
    aud: TOKEN_URL,
    iat: ahora,
    exp: ahora + 3600,
  })}`;
  const firma = createSign("RSA-SHA256").update(contenido).sign(private_key, "base64url");

  const res = await fetch(TOKEN_URL, {
    method: "POST",
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${contenido}.${firma}` }),
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`Google rechazó la cuenta de servicio (${res.status}).`);
  const datos = (await res.json()) as { access_token: string; expires_in: number };
  token = { valor: datos.access_token, vence: Date.now() + (datos.expires_in - 60) * 1000 };
  return token.valor;
}

async function pedirDrive(ruta: string): Promise<Response> {
  const res = await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(ID)}${ruta}`, {
    headers: { Authorization: `Bearer ${await pedirToken()}` },
    signal: AbortSignal.timeout(20000),
  });
  if (res.status === 401) token = { valor: "", vence: 0 };
  if (!res.ok) {
    throw new Error(`Google no entregó la hoja (${res.status}). Revisa que Drive API esté habilitada y la hoja compartida con la cuenta de servicio.`);
  }
  return res;
}

// Sirve para una hoja de Google (se exporta como .xlsx) y para un .xlsx guardado en Drive (se descarga igual)
export async function descargarHoja(): Promise<{ archivo: Buffer; nombre: string; editado: string }> {
  const { mimeType, name, modifiedTime } = (await (await pedirDrive("?fields=mimeType,name,modifiedTime&supportsAllDrives=true")).json()) as {
    mimeType: string; name: string; modifiedTime: string;
  };
  const res = await pedirDrive(
    mimeType === XLSX ? "?alt=media&supportsAllDrives=true" : `/export?mimeType=${encodeURIComponent(XLSX)}`,
  );
  return { archivo: Buffer.from(await res.arrayBuffer()), nombre: name, editado: modifiedTime };
}
