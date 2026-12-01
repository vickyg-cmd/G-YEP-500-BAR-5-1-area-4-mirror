FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
# This stage keeps the sources and the development tools: the migrate service
# of compose.yaml runs the migrations from it.
RUN npm run build

FROM build AS runtime-dependencies
RUN npm prune --omit=dev

# The final image only holds what runs: no sources, tests or development tools.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/package.json ./
COPY --from=runtime-dependencies /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
USER node
CMD ["node", "dist/main.js"]
