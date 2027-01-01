.PHONY: run deploy introduce-movie

PORT ?= 5277

run: node_modules/.package-lock.json
	npm run dev -- --port $(PORT) --strictPort

node_modules/.package-lock.json: package-lock.json
	npm ci

deploy:
	@account=$$(vercel whoami) || exit 1; \
	if [ "$$account" != nodemeld-2236 ]; then \
		echo "Vercel アカウントが nodemeld-2236 と異なります ($$account)" >&2; exit 1; \
	fi
	vercel deploy --prod --yes --scope happyonigiris-projects --project melchamoon-otoshidama2027

introduce-movie: node_modules/.package-lock.json
	node tools/introduce-movie.ts
