Deploying from GitHub (keep source off the server)

Overview
- Push your site source to a GitHub repo. The included GitHub Actions workflow builds a Docker image and pushes it to GitHub Container Registry (GHCR) as `ghcr.io/<your-username>/portfolio:latest` on every push to `main`/`master`.
- On your server use `docker/docker-compose.remote.yml` which pulls and runs the image (no site source kept on the host).

Steps
1. Create a GitHub repo and push this project (keep `docker/docker-compose.remote.yml`, the workflow and `docker/Dockerfile`).

2. (Optional) If you want to use Docker Hub instead, update the workflow to login to Docker Hub and set `tags` accordingly.

3. Replace the image name in `docker/docker-compose.remote.yml`:

   ghcr.io/USERNAME/portfolio:latest -> ghcr.io/<your-github-username>/portfolio:latest

4. Push changes to `main`.

5. On the server, deploy the published image (no source needed):

```bash
# in /home/robin/docker/portfolio (keep only compose file here if desired)
docker compose -f docker-compose.remote.yml pull
docker compose -f docker-compose.remote.yml up -d
```

6. To update after new pushes:
```bash
docker compose -f docker-compose.remote.yml pull
docker compose -f docker-compose.remote.yml up -d
```

Notes
- GitHub Actions uses `GITHUB_TOKEN` to push to GHCR. This normally works for the same repository; if you have permission errors you may need to create a Personal Access Token with `write:packages` and store it as a repo secret, then update the workflow to use that secret.
- If you prefer Docker Hub, create a `DOCKERHUB_USERNAME` and `DOCKERHUB_TOKEN` secret and update the `docker/login-action` and `tags` in the workflow.
- Only `docker-compose.remote.yml` needs to be copied to the server (e.g. from `docker/`); it contains no site source, only the image reference.
