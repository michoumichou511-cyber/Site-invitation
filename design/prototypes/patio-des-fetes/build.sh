# Assemble la page d'essai : bash build.sh <dossier de sortie> (images déjà dans ce dossier)
set -e; R=$(cd "$(dirname "$0")/../../.." && pwd -W 2>/dev/null || pwd); cd "$R"; O=$1
NODE_PATH=node_modules node node_modules/.pnpm/esbuild@0.28.2/node_modules/esbuild/bin/esbuild design/prototypes/patio-des-fetes/page.ts --bundle --minify --format=iife --outfile="$O/patio.js" --log-level=warning
python -X utf8 - "$O" <<'P'
import base64,glob,html,json,sys
D="design/prototypes/patio-des-fetes/"; b=lambda f: base64.b64encode(open(f,"rb").read()).decode()
s=open(D+"index.src.html",encoding="utf-8").read(); p=json.load(open(D+"prompts.json",encoding="utf-8"))
f=lambda k:glob.glob(f".next/static/media/{k}*.woff2")[0]
N={"patio":"Le patio","mariage":"La salle du mariage","henne":"La salle du henné","naissance":"La salle de la naissance","anniversaire":"La salle de l'anniversaire"}
t="".join(f"<details><summary>{n}</summary><p lang=en>{html.escape((p['commun_patio'] if k=='patio' else p['commun_salle'])+' '+p[k])}</p></details>" for k,n in N.items())
for a,v in {"%MARCELLUS%":b("public/casbah/marcellus.woff2"),"%AREF%":b("public/casbah/aref.woff2"),"%TAJ%":b(f("413a98817cfac2ae")),"%TAJAR%":b(f("33937fdcfd95f425")),"%PROMPTS%":t}.items(): s=s.replace(a,v)
open(sys.argv[1]+"/index.html","w",encoding="utf-8",newline="\n").write(s)
P
