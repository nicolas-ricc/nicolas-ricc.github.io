// Infra del sitio personal en myxomatosis.xyz: un Worker de Cloudflare que sirve
// dist/ (el mapa y el lab) como assets estáticos, con www redirigiendo al apex.
//
//   scripts/node24.sh npx alchemy deploy --stage prod
//
// Alchemy corre `npm run build` en cada deploy (memo: false, porque el build
// baja el feed del blog y eso cambia sin que cambie el repo).
//
// La zona myxomatosis.xyz la declara el stack de damodaran. El blog
// (/blog/*) y mudanza-site (/mudanza-site/*) son Workers en rutas de sus
// propios repos: las rutas corren antes que este custom domain.
import * as Alchemy from "alchemy";
import * as Cloudflare from "@alchemy.run/cloudflare";
import * as Effect from "effect/Effect";

const ZONE = "myxomatosis.xyz";

export default Alchemy.Stack(
  "personal-site",
  { providers: Cloudflare.providers(), state: Cloudflare.state() },
  Effect.gen(function* () {
    const site = yield* Cloudflare.Website.StaticSite("Site", {
      command: "npm run build",
      outdir: "dist",
      memo: false,
      domain: { name: ZONE, redirects: [`www.${ZONE}`], zoneName: ZONE },
      assets: { notFoundHandling: "404-page" },
    });

    return { url: site.url };
  }),
);
