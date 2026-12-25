<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1wg1R2UClm11qtERagJ-Lc0XzOTnkeOE5

## Run Locally

**Prerequisites:** Docker

```
docker compose up dev                              # dev server with hot reload: http://localhost:5173/math-miner/
docker compose up preview                          # production build: http://localhost:4173/math-miner/
docker compose run --rm dev npm run typecheck      # type check
docker compose up -d --force-recreate preview      # rebuild, then run the WebKit (Safari engine) tests
docker compose run --rm e2e
```

To test on a real iPhone or iPad in the same network, open `http://<your-LAN-IP>:5173/math-miner/`.
