FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY probe-service/package.json probe-service/package.json
COPY probe-admin/package.json probe-admin/package.json
RUN npm ci
COPY probe-service probe-service
RUN npm run build --workspace probe-service

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules node_modules
COPY --from=build /app/probe-service/dist dist
COPY --from=build /app/probe-service/package.json package.json
EXPOSE 12000
CMD ["node", "dist/main.js"]
