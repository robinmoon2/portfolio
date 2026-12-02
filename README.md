# Portfolio

Simple project to have a digital portfolio for the project of the card visit

## Demo

Here is the [demo](https://robinmoon2.github.io/portfolio/)

## Project structure

```
.
├── src/                     # The website (served as-is by nginx)
│   ├── index.html           # Pages
│   ├── about.html
│   ├── projects.html
│   ├── project.html
│   ├── css/style.css        # Styles
│   ├── js/                  # Scripts (script.js, widgets.js, mobile-robot.js)
│   ├── data/skills.js       # Skills catalogue (the only tags projects may use)
│   ├── data/projects.js     # Project content
│   ├── images/              # Images
│   └── assets/CV.pdf        # Resume (FR) + CV_english.pdf (EN)
├── docker/                  # Docker image & compose files
│   ├── Dockerfile
│   ├── nginx.conf
│   ├── docker-compose.yml          # build & run locally
│   └── docker-compose.remote.yml   # run the published image on a server
├── docs/DEPLOY.md           # Deployment guide
└── .github/workflows/       # CI: build & push the Docker image
```

## Run locally

```bash
docker compose -f docker/docker-compose.yml up -d --build
```

Then open http://localhost:70. See [docs/DEPLOY.md](docs/DEPLOY.md) for server deployment.
