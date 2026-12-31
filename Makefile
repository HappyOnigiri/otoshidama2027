.PHONY: run

PORT ?= 5277

run: node_modules/.package-lock.json
	npm run dev -- --port $(PORT) --strictPort

node_modules/.package-lock.json: package-lock.json
	npm ci
