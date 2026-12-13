FROM node:20-alpine

# 零第三方依赖，无需 npm install
ENV NODE_ENV=production \
    PORT=8000 \
    DATA_DIR=/app/data

WORKDIR /app

COPY package.json ./
COPY server.js ./
COPY public ./public
COPY data ./data

# 以非 root 用户运行，并保证数据目录可写（否则会静默回退到 /tmp）
RUN mkdir -p /app/data && chown -R node:node /app
USER node

EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:8000/ >/dev/null 2>&1 || exit 1

CMD ["node", "server.js"]
