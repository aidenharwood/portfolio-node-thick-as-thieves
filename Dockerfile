FROM node:24.22.0-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:24.22.0-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=7490
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY src/shared src/shared
COPY src/server src/server
COPY --from=build /app/dist dist
EXPOSE 7490
USER node
CMD ["node", "src/server/main.ts"]
