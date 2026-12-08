FROM node:20-bookworm

# Library yang dibutuhkan Chrome headless milik Remotion + font emoji
RUN apt-get update && apt-get install -y --no-install-recommends \
    libnss3 libdbus-1-3 libatk1.0-0 libgbm-dev libasound2 libxrandr2 \
    libxkbcommon-dev libxfixes3 libxcomposite1 libxdamage1 libatk-bridge2.0-0 \
    libpango-1.0-0 libcairo2 libcups2 fonts-noto-color-emoji fonts-noto-core \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY . .
RUN node -e "require('@remotion/renderer').ensureBrowser().then(()=>console.log('Browser siap'))"

ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "server/index.js"]
