# Nginx image: frontend'ni build qilib, statik uzatadi + reverse proxy.
# Build konteksti = repo ildizi (compose'da context: ..).

# ── 1-bosqich: frontend build ──
FROM node:20-slim AS frontend-build
WORKDIR /fe
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm install
COPY frontend/ ./
RUN npm run build

# ── 2-bosqich: nginx ──
FROM nginx:1.27-alpine
COPY infra/nginx/nginx.conf /etc/nginx/nginx.conf
COPY --from=frontend-build /fe/dist /usr/share/nginx/html
# Sertifikatlar volume yoki build orqali (infra/nginx/certs)
COPY infra/nginx/certs/ /etc/nginx/certs/
EXPOSE 80 443
