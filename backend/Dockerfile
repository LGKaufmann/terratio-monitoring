FROM node:24-bookworm-slim

WORKDIR /app

RUN npm install -g bun

COPY package.json bun.lock ./

RUN bun install --frozen-lockfile

COPY . .

RUN mkdir -p uploads

EXPOSE 3001

CMD ["bun", "run", "start"]