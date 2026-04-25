FROM node:20-alpine

WORKDIR /app

# Install dependencies first (cache layer)
COPY package.json ./
RUN npm install --omit=dev

COPY src ./src

# Data directory for SQLite
RUN mkdir -p /data && chown node:node /data

USER node

ENV NODE_ENV=production
ENV PORT=4000
ENV DB_PATH=/data/app.db

EXPOSE 4000

CMD ["node", "src/server.js"]
