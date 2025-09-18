FROM node:20-alpine AS base
WORKDIR /app

# Stage 1: Build
FROM base AS build
COPY package*.json ./
RUN npm ci
COPY . .

# Generate Prisma client (important!)
RUN npx prisma generate

RUN npm run build

# Stage 2: Production
FROM base AS production
COPY package*.json ./
RUN npm ci --only=production

# Copy build and prisma artifacts
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=build /app/node_modules/@prisma ./node_modules/@prisma


EXPOSE 3000
CMD ["npm", "run", "start:prod"]
