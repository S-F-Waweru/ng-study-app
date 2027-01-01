# Builds the Angular app and serves it with Caddy. The Caddyfile is mounted by
# studyApp-api/deploy/docker-compose.yml, which also proxies /api to the backend.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx ng build

FROM caddy:2-alpine
COPY --from=build /app/dist/ng-study-app/browser /srv
