import { computeUnlockState } from "@shared/validation";
import { countPoos, loadToiletRow } from "./toilets";

export async function handleToiletPageOg(
  request: Request,
  env: Env,
  slug: string,
): Promise<Response> {
  const url = new URL(request.url);
  const indexUrl = new URL("/index.html", url.origin);
  const assetRes = await env.ASSETS.fetch(new Request(indexUrl.toString(), { method: "GET" }));

  const toilet = await loadToiletRow(env.DB, slug);
  if (!toilet) {
    return new Response(assetRes.body, {
      status: 404,
      headers: assetRes.headers,
    });
  }

  const pooCount = await countPoos(env.DB, slug);
  const unlockState = computeUnlockState(
    {
      unlockMode: toilet.unlock_mode,
      unlockAt: toilet.unlock_at,
      unlockCount: toilet.unlock_count,
      forceUnlocked: toilet.force_unlocked === 1,
    },
    pooCount,
  );

  const title = `💩 Drop a poo on ${toilet.owner_name}'s Toilet!`;
  let description = `${pooCount} ${pooCount === 1 ? "poo" : "poos"} inside so far — come drop yours and leave a secret toilet-paper note!`;
  if (!unlockState.isUnlocked && unlockState.reason === "clog_locked" && unlockState.remainingCount) {
    description = `${pooCount} poos inside — only ${unlockState.remainingCount} more to clog ${toilet.owner_name}'s toilet & unlock the notes!`;
  } else if (toilet.is_closed === 1) {
    description = `${toilet.owner_name}'s stall door is locked (${pooCount} poos collected).`;
  }

  const rewritten = new HTMLRewriter()
    .on("title", {
      element(el) {
        el.setInnerContent(title, { html: false });
      },
    })
    .on('meta[property="og:title"]', {
      element(el) {
        el.setAttribute("content", title);
      },
    })
    .on('meta[name="twitter:title"]', {
      element(el) {
        el.setAttribute("content", title);
      },
    })
    .on('meta[property="og:description"]', {
      element(el) {
        el.setAttribute("content", description);
      },
    })
    .on('meta[name="twitter:description"]', {
      element(el) {
        el.setAttribute("content", description);
      },
    })
    .on('meta[name="description"]', {
      element(el) {
        el.setAttribute("content", description);
      },
    })
    .transform(assetRes);

  return rewritten;
}
