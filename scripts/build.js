/* Static build: writes prerendered pages, SEO files and assets to _site/.
   Usage: node scripts/build.js
   site.config.json holds siteUrl, basePath and the public contact address.
   SITE_URL / BASE_PATH env vars override them ("/" on a custom domain or Vercel). */
const fs=require("fs"),path=require("path"),vm=require("vm");
const ROOT=path.join(__dirname,".."),OUT=path.join(ROOT,"_site");
const CFG=JSON.parse(fs.readFileSync(path.join(ROOT,"site.config.json"),"utf8"));
const onVercel=!!process.env.VERCEL;
const BASE=(process.env.BASE_PATH||(onVercel?"/":CFG.basePath)).replace(/\/?$/,"/");
const SITE=(process.env.SITE_URL||CFG.siteUrl).replace(/\/$/,"");
const CANON=SITE+CFG.basePath.replace(/\/$/,""); // canonical always points at the primary host
const VERIFY=(CFG.googleSiteVerification?`\n<meta name="google-site-verification" content="${CFG.googleSiteVerification}">`:"")+(CFG.bingSiteVerification?`\n<meta name="msvalidate.01" content="${CFG.bingSiteVerification}">`:"");
/* When the site was last edited: the time of the latest commit, with its time zone (Google wants a full date and time).
   The daily rebuild keeps the same value, because nothing was edited. Falls back to now if git is not available. */
const EDITED=(()=>{try{const t=require("child_process").execSync("git log -1 --format=%cI",{stdio:["ignore","pipe","ignore"]}).toString().trim();if(!isNaN(Date.parse(t)))return t}catch(e){}return new Date().toISOString()})();
const CONTACT={email:CFG.contactEmail||"",linkedin:CFG.linkedin,github:CFG.github,resume:CFG.resumeUrl||""};

const ctx={module:{exports:{}},console,CONTACT};vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT,"data.js"),"utf8")+"\n;this.__d={UI,PROFILE,IMPACT,SKILLS,EXPERIENCE,EDUCATION,PROJECTS,LISTED,PRODUCTS,FLOWS,UNLISTED};",ctx,{filename:"data.js"});
vm.runInContext(fs.readFileSync(path.join(__dirname,"render.js"),"utf8"),ctx,{filename:"render.js"});
const R=ctx.module.exports,D=ctx.__d,{esc}=R;

const write=(rel,s)=>{const f=path.join(OUT,rel);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,s)};
const copy=rel=>{const s=path.join(ROOT,rel);if(fs.existsSync(s))fs.cpSync(s,path.join(OUT,rel),{recursive:true})};
const abs=rel=>CANON+"/"+rel.replace(/index\.html$/,"");

const PERSON={"@type":"Person","@id":CANON+"/#person",name:"Junghyeon Ahn",alternateName:"안정현",jobTitle:D.PROFILE.en.title,
  description:D.PROFILE.en.summary,url:CANON+"/",image:CANON+"/assets/project-images/public/profile.webp",
  knowsLanguage:["ko","en","de"],
  knowsAbout:["Marketing Operations","CRM automation","Braze","Google Apps Script","Python","GA4","Google Tag Manager","SQL","BigQuery","Supabase","GitHub Actions","Gemini API","Data pipelines","LLM data preparation"],
  sameAs:[CONTACT.linkedin,CONTACT.github].filter(Boolean)};
if(CONTACT.email)PERSON.email="mailto:"+CONTACT.email;

function page({lang,rel,other,title,desc,body,pageType,ld,image}){
  const alt={en:lang==="en"?rel:other,ko:lang==="ko"?rel:other},img=image||CANON+"/assets/og.png";
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<base href="${BASE}">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="author" content="Junghyeon Ahn">${VERIFY}
<link rel="canonical" href="${abs(rel)}">
<link rel="alternate" hreflang="en" href="${abs(alt.en)}">
<link rel="alternate" hreflang="ko" href="${abs(alt.ko)}">
<link rel="alternate" hreflang="x-default" href="${abs(alt.ko)}">
<meta property="og:type" content="${pageType==="detail"?"article":"profile"}">
<meta property="og:site_name" content="Junghyeon Ahn">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${abs(rel)}">
<meta property="og:image" content="${img}">
<meta property="og:locale" content="${lang==="ko"?"ko_KR":"en_US"}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+KR:wght@400;500;600;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="styles.css">
<script type="application/ld+json">${JSON.stringify({"@context":"https://schema.org","@graph":ld}).replace(/</g,"\\u003c")}</script>
</head>
<body data-page="${pageType}" data-lang="${lang}">
${R.header(lang,pageType,other,rel.replace(/index\.html$/,"")||"./")}
<main id="main">${body}</main>
<footer class="foot"><div class="wrap">© ${new Date().getFullYear()} Junghyeon Ahn</div></footer>
<script src="site.js" defer></script>
</body>
</html>
`}

fs.rmSync(OUT,{recursive:true,force:true});fs.mkdirSync(OUT,{recursive:true});
["styles.css","site.js","demos","assets"].forEach(copy);
// search-engine verification files (googleXXXX.html, BingSiteAuth.xml) are published as-is
for(const f of fs.readdirSync(ROOT))if(/^google[0-9a-f]+\.html$|^BingSiteAuth\.xml$/.test(f))copy(f);
// private originals are never published even if they exist locally
const imgDir=path.join(OUT,"assets/project-images");
for(const f of fs.readdirSync(imgDir))if(/\.(png|jpe?g)$/i.test(f))fs.rmSync(path.join(imgDir,f));

const urls=[],all=[...D.LISTED,...D.PRODUCTS,...D.UNLISTED];
for(const lang of ["ko","en"]){
  const o=lang==="en"?"ko":"en",P=D.PROFILE[lang],U=D.UI[lang],pre=R.pre(lang),opre=R.pre(o);
  const homeRel=pre+"index.html",listRel=pre+"projects/index.html";
  write(homeRel,page({lang,rel:homeRel,other:opre||"./",pageType:"home",
    title:lang==="ko"?`안정현 | ${P.title}`:`Junghyeon Ahn | ${P.title}`,desc:P.summary,body:R.homeBody(lang),
    ld:[PERSON,{"@type":"ProfilePage","@id":abs(homeRel),url:abs(homeRel),inLanguage:lang,name:P.title,mainEntity:{"@id":PERSON["@id"]},dateModified:EDITED},
      {"@type":"WebSite","@id":CANON+"/#site",url:CANON+"/",name:"Junghyeon Ahn",inLanguage:["en","ko"],publisher:{"@id":PERSON["@id"]}}]}));
  write(listRel,page({lang,rel:listRel,other:opre+"projects/",pageType:"list",
    title:`${U.allTitle} | Junghyeon Ahn`,desc:U.allLead,body:R.listBody(lang),
    ld:[PERSON,{"@type":"CollectionPage",url:abs(listRel),inLanguage:lang,name:U.allTitle,
      mainEntity:{"@type":"ItemList",itemListElement:D.LISTED.map((p,i)=>({"@type":"ListItem",position:i+1,url:abs(R.projUrl(lang,p.id)),name:p[lang].t}))}}]}));
  if(lang==="en")urls.push([homeRel,"index.html"],[listRel,"projects/index.html"]);
  for(const p of all){const t=p[lang],rel=R.projUrl(lang,p.id)+"index.html",img=p.cover||p.images[0];
    write(rel,page({lang,rel,other:R.projUrl(o,p.id),pageType:"detail",title:`${t.t} | Junghyeon Ahn`,
      desc:[t.s,...(t.o||[]).slice(0,2)].join(" "),body:R.detailBody(p,lang),image:img?CANON+"/assets/project-images/"+img:undefined,
      ld:[PERSON,{"@type":"CreativeWork",url:abs(rel),name:t.t,headline:t.t,description:t.s,inLanguage:lang,author:{"@id":PERSON["@id"]},
        about:t.p,abstract:(t.o||[]).join(" "),keywords:p.tools,sourceOrganization:{"@type":"Organization",name:t.org},dateModified:EDITED},
        {"@type":"BreadcrumbList",itemListElement:[{"@type":"ListItem",position:1,name:"Home",item:abs(pre+"index.html")},{"@type":"ListItem",position:2,name:U.projects,item:abs(listRel)},{"@type":"ListItem",position:3,name:t.t,item:abs(rel)}]}]}));
    if(lang==="en")urls.push([rel,R.projUrl("ko",p.id)+"index.html"]);}
}

// Old addresses keep working: project.html?id=x and projects.html
write("project.html",`<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><base href="${BASE}"><title>Redirecting</title><script>var q=new URLSearchParams(location.search),id=q.get("id"),k="";try{k=localStorage.getItem("lang")==="en"?"en/":""}catch(e){}location.replace(document.baseURI+k+(id?"projects/"+encodeURIComponent(id)+"/":"projects/"))</script><a href="projects/">Projects</a>`);
write("projects.html",`<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${BASE}projects/"><a href="${BASE}projects/">Projects</a>`);
write("404.html",`<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><base href="${BASE}"><title>Page not found | Junghyeon Ahn</title><link rel="stylesheet" href="styles.css"><main class="wrap page"><h1>Page not found</h1><p class="lead"><a href="./">Home</a> · <a href="projects/">Projects</a> · <a href="en/">English</a></p></main></html>`);
write(".nojekyll","");

/* Same list under two names. Search Console can keep an old fetch error for one address, so the second gives it a fresh one. */
const SITEMAP=`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${urls.flatMap(([en,ko])=>[en,ko].map(u=>`<url><loc>${abs(u)}</loc><lastmod>${EDITED}</lastmod><xhtml:link rel="alternate" hreflang="en" href="${abs(en)}"/><xhtml:link rel="alternate" hreflang="ko" href="${abs(ko)}"/></url>`)).join("\n")}
</urlset>
`;
write("sitemap.xml",SITEMAP);write("sitemap-pages.xml",SITEMAP);
write("robots.txt",`User-agent: *\nAllow: /\n\nSitemap: ${CANON}/sitemap.xml\n`);

// llms.txt: a plain-text summary for AI assistants; llms-full.txt carries every project in full
const P=D.PROFILE.en,line=p=>`- [${p.en.t}](${abs(R.projUrl("en",p.id))}): ${p.en.s}${p.en.o&&p.en.o.length?" Result: "+p.en.o.join("; ")+".":""}`;
write("llms.txt",`# Junghyeon Ahn (안정현)

> ${P.title}. ${P.summary} Based in Seoul, South Korea.

${P.about.join(" ")}

## Key results
${D.IMPACT.en.map(i=>`- ${i[0]}: ${i[1]}`).join("\n")}

## Projects (in priority order)
${D.LISTED.map(line).join("\n")}

## Personal products
${D.PRODUCTS.map(p=>`- [${p.en.t}](${abs(R.projUrl("en",p.id))}): ${p.en.s} Live: ${p.link}`).join("\n")}

## Experience
${D.EXPERIENCE.en.map(e=>`- ${e[0]}, ${e[1]} (${e[2]}): ${e[3].join(" ")}`).join("\n")}

## Education
${D.EDUCATION.en.map(e=>`- ${e[0]}, ${e[1]} (${e[2]})`).join("\n")}

## Links
- LinkedIn: ${CONTACT.linkedin}
- GitHub: ${CONTACT.github}
- English version: ${CANON}/en/
- Korean version (default): ${CANON}/
- Full project detail: ${CANON}/llms-full.txt
`);
write("llms-full.txt",`# Junghyeon Ahn: full project detail

${all.map(p=>{const t=p.en,S=R.steps(p,"en");return `## ${t.t}
URL: ${abs(R.projUrl("en",p.id))}
Organization: ${t.org}${t.status?` (${t.status})`:""}
Tools: ${p.tools}

Problem: ${t.p}
Role: ${t.r}
Built:
${t.b.map(x=>"- "+x).join("\n")}
Result:
${t.o.map(x=>"- "+x).join("\n")}
${t.d?"Key decisions:\n"+t.d.map(x=>"- "+x).join("\n")+"\n":""}${S.length?"How it works:\n"+S.map((s,i)=>`${i+1}. ${s.t}${s.d?": "+s.d:""}`).join("\n")+"\n":""}`}).join("\n")}`);

console.log(`Built ${urls.length*2} pages to _site (base ${BASE}, canonical ${CANON})`);
