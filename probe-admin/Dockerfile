FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY probe-service/package.json probe-service/package.json
COPY probe-admin/package.json probe-admin/package.json
RUN npm ci
COPY probe-admin probe-admin
RUN npm run build --workspace probe-admin

FROM nginx:1.27-alpine
COPY probe-admin/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/probe-admin/dist /usr/share/nginx/html
EXPOSE 80
