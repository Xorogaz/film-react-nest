FROM node:22-bookworm-slim AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
ENV VITE_API_URL=/api/afisha VITE_CDN_URL=/content/afisha
RUN npm run build && chmod -R a+rX dist

FROM alpine:3.22
COPY --from=build /app/dist /app/dist
CMD ["cp", "-R", "/app/dist/.", "/site/"]
