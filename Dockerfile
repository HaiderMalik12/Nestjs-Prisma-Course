FROM node:20-alpine as base

WORKDIR /app

# Stage 2 - Build
FROM base as build

COPY  package*.json ./

RUN npm ci --only=development

COPY . .

RUN npm run build


# Stage 3 - Production
FROM base as production

COPY package*.json ./

RUN npm install --only=production

COPY --from=build /app/dist ./dist

COPY --from=build /app/prisma ./prisma

EXPOSE 3000

CMD [ "node", "dist/main" ]