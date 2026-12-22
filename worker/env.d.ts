// Optional Worker secrets bound in Cloudflare Dashboard / API (never committed to wrangler.jsonc)
interface Env {
  IP_HASH_SECRET?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
}
