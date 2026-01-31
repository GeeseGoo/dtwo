FROM node:20-alpine

WORKDIR /app

RUN apk add --no-cache openssl libc6-compat

COPY package*.json ./
COPY prisma ./prisma

RUN npm ci
RUN npx prisma generate

COPY tsconfig.json ./
COPY src ./src

RUN npm run build

ENV PORT=8080
EXPOSE 8080

CMD ["sh", "-c", "npx prisma db push && node dist/server.js"]
