FROM node:24-alpine AS web
WORKDIR /app
COPY package.json package-lock.json ./
COPY packages/comun/package.json packages/comun/
COPY apps/api/package.json apps/api/
COPY apps/web/package.json apps/web/
RUN npm ci --no-audit --no-fund -w packages/comun -w apps/api -w apps/web --include-workspace-root
COPY packages packages
COPY apps/web apps/web
RUN npm run build -w apps/web

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY packages/comun/package.json packages/comun/
COPY apps/api/package.json apps/api/
RUN npm ci --omit=dev --no-audit --no-fund -w packages/comun -w apps/api
COPY packages packages
COPY apps/api apps/api
COPY --from=web /app/apps/web/dist apps/web/dist
RUN mkdir -p apps/api/archivos && chown node:node apps/api/archivos
USER node
WORKDIR /app/apps/api
EXPOSE 4000
CMD ["node", "src/servidor.ts"]
