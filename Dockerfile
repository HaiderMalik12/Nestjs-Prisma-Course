FROM node:20-alpine as base

WORKDIR /app

FROM base as build

COPY  package*.json ./

RUN npm install

COPY . .


RUN npm run build

FROM base as production

COPY package*.json ./

RUN npm install --only=production

COPY --from=build /app/dist ./dist

# COPY  .env .env

EXPOSE 3000

CMD [ "node", "dist/main" ]