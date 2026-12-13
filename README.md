# SQE 供应商质量管理平台（8D）

供应商质量管理 Web 应用，含管理后台与供应商在线协同入口：

- **异常登记**：异常录入、分类、状态流转（待处理 → 处理中 → 待验证 → 已关闭）、各环节处理时间线跟踪。
- **8D 报告工作台**：富文本编制（图片粘贴自动压缩、视频嵌入、自定义行列表格）；可生成**带口令的临时链接**供供应商在线填报，链接与口令默认 **7 天有效**、到期自动失效，管理员可随时重新生成；支持独立只读访问链接与 **PDF 导出**（A4 排版打印）。
- **供应商绩效**：来料合格率、过程 PPM、异常响应时间、报告回复及时性、客户投诉五维综合评分，各维度权重可在后台设置，支持月度评比与年度统计。

技术栈：Node.js 20 原生 `http` 模块（**零第三方依赖，无需 npm install**）+ 原生前端 SPA + JSON 文件存储。

---

## 一、部署环境要求

| 项目 | 要求 | 说明 |
|---|---|---|
| 运行时 | **Node.js ≥ 20**（必需） | 零 npm 依赖，无需 `npm install` |
| 操作系统 | Linux / macOS / Windows 均可 | 生产推荐 Linux（Ubuntu 22.04、Debian 12、CentOS Stream 9 等） |
| 内存 | ≥ 512 MB | 单进程轻量服务，512 MB 足够 |
| 磁盘 | 应用 < 1 MB；预留数据空间 | 数据全部落在单个 `db.json`，随业务增长（含图片 base64，建议预留 ≥ 1 GB） |
| 网络 | 监听 `0.0.0.0`，默认端口 **8000** | 端口可通过 `PORT` 环境变量修改；公网访问需放行端口或配置反向代理 |
| CPU | 1 核即可 | 无构建步骤，无计算密集操作 |
| 浏览器（客户端） | Chrome / Edge / Firefox / Safari 最新版 | 富文本编辑、表格、PDF 打印导出依赖现代浏览器能力 |

> 使用 Docker / Docker Compose 部署时，宿主机无需安装 Node.js，仅需 **Docker 20.10+ 与 Compose v2**（见方式二）。

## 二、环境变量

| 变量 | 必填 | 默认值 | 说明 |
|---|---|---|---|
| `PORT` | 否 | `8000` | HTTP 监听端口 |
| `DATA_DIR` | 否 | `<应用目录>/data` | 数据目录；若该目录**不可写**（如只读容器 FS），自动回退到系统临时目录。生产建议显式指向可持久化的可写目录 |
| `APP_SECRET` | **生产强烈建议** | 内置默认值 | 用于管理员登录态签名（HMAC）与供应商链接令牌加密（AES-256-GCM）。**修改后所有已生成的供应商链接、独立访问链接和登录会话立即失效**，需重新生成链接 |

## 三、部署方式

### 方式一：标准服务器部署（裸机 / 传统 VPS）

```bash
# 1. 确认 Node 版本
node -v   # 要求 v20 及以上

# 2. 克隆代码
git clone https://github.com/Tao9208/hysqe8d.git
cd hysqe8d

# 3.（生产建议）设置密钥与数据目录
export APP_SECRET="请替换为随机长字符串"
export DATA_DIR="/var/lib/sqe-qms"    # 可持久化的可写目录
mkdir -p "$DATA_DIR"

# 4. 启动（零依赖，无需 install）
npm start          # 等价于 node server.js

# 5. 验证
curl http://127.0.0.1:8000/
```

首次启动时，若 `DATA_DIR` 中没有 `db.json`，会自动用仓库内 `data/db.json` 种子数据初始化（含演示供应商、异常、报告），管理员默认口令见「初始账号」。

**生产进程守护（systemd 示例）**：

```ini
# /etc/systemd/system/sqe-qms.service
[Unit]
Description=SQE Supplier Quality Platform
After=network.target

[Service]
WorkingDirectory=/opt/hysqe8d
Environment=PORT=8000
Environment=APP_SECRET=请替换为随机长字符串
Environment=DATA_DIR=/var/lib/sqe-qms
ExecStart=/usr/bin/node server.js
Restart=always
RestartSec=3

[Install]
WantedBy=multi-user.target
```

```bash
systemctl daemon-reload && systemctl enable --now sqe-qms
```

**Nginx 反向代理 + HTTPS 示例**：

```nginx
server {
    listen 443 ssl;
    server_name sqe.example.com;
    # ssl_certificate / ssl_certificate_key 按实际配置

    client_max_body_size 50m;   # 富文本含图片、视频，建议调大

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

### 方式二：Docker Compose 部署（推荐，一条命令）

仓库已内置 `Dockerfile`、`docker-compose.yml`、`.dockerignore`，**无需修改任何代码**。宿主机只需 Docker 20.10+ 与 Compose v2，无需安装 Node.js。

```bash
git clone https://github.com/Tao9208/hysqe8d.git
cd hysqe8d
docker compose up -d --build
```

访问 `http://<服务器IP>:8000`。首次启动会依次完成：构建镜像（Node 20 Alpine，零依赖无需 `npm install`）→ 创建命名卷 `sqe-data` → 自动初始化演示数据 → 监听 8000。

**常用运维命令**：

| 操作 | 命令 |
|---|---|
| 查看状态与健康检查 | `docker compose ps` |
| 实时日志 | `docker compose logs -f` |
| 重启 | `docker compose restart` |
| 停止（保留数据） | `docker compose down` |
| 停止并**清空数据** | `docker compose down -v` |
| 升级到最新代码 | `git pull && docker compose up -d --build` |
| 备份数据 | `docker compose cp sqe-qms:/app/data/db.json ./db-backup-$(date +%F).json` |

**自定义密钥（强烈建议）**：在 `docker-compose.yml` 同目录创建 `.env`：

```bash
APP_SECRET=替换为随机长字符串
```

或临时指定：`APP_SECRET="随机长字符串" docker compose up -d`。更换 `APP_SECRET` 会使已生成的供应商链接与登录会话全部失效。

**修改对外端口**：编辑 `docker-compose.yml` 中 `ports` 为 `"9000:8000"`（容器内始终为 8000，只改左侧宿主机端口）。

**HTTPS**：容器内不终止 TLS，建议前置 Nginx / Caddy 反向代理到 `127.0.0.1:8000`，并设置 `client_max_body_size 50m`。

**数据持久化**：默认使用命名卷 `sqe-data`，删容器不丢数据；若改用 bind mount（如 `- ./data:/app/data`）且目录为空，应用会自动生成种子数据，无需手工准备（已实测）。

**不使用 Compose 时的等价单条命令**：

```bash
docker build -t sqe-qms .
docker run -d --name sqe-qms -p 8000:8000 \
  -e APP_SECRET="请替换为随机长字符串" \
  -v sqe-data:/app/data \
  --restart unless-stopped \
  sqe-qms
```

### 方式三：云托管平台（build.sh / run.sh 约定）

仓库已内置符合「build 产出 dist 自包含产物 + run 启动」契约的脚本，可直接在 Trae 等支持该约定的托管平台部署：

- `build.sh`：将 `server.js`、`public/`、`package.json`、`run.sh` 及 `data/db.json` 快照拷贝进 `dist/`；
- `run.sh`：在 `dist/` 中执行 `node server.js`；
- 平台注入 `PORT` 环境变量（约定 8000），应用绑定 `0.0.0.0`。

**已知限制**：平台若为只读文件系统且运行多实例，各实例会分别落盘到各自的临时目录——登录态与供应商链接通过无状态令牌保持全局一致，但**业务数据（填报内容等）为实例级持久化**。正式生产建议使用方式一/二并挂载持久化目录，或后续接入数据库。

### 方式四：宝塔面板（aaPanel / 宝塔 Linux 面板）

本项目可直接用面板的 **Node 项目**功能托管，**无需改动任何代码**（面板注入 `PORT`、PM2 托管、面板接管反代与证书）。

1. **安装 Node 版本**：软件商店 → 安装「Node.js 版本管理器」→ 安装 Node **20 或 22**。
2. **放置代码**：面板终端执行
   ```bash
   cd /www/wwwroot
   git clone https://github.com/Tao9208/hysqe8d.git
   chown -R www:www /www/wwwroot/hysqe8d
   ```
   > **务必 chown 给 www**。应用以 `www` 用户运行，若 `data/` 不可写会自动回退到 `/tmp` 且不报错，表现为「重启后面板数据全部丢失」。
3. **添加 Node 项目**：网站 → Node 项目 → 添加 Node 项目，填写：
   | 字段 | 填写值 |
   |---|---|
   | 项目名称 | `sqe-qms` |
   | 项目目录 | `/www/wwwroot/hysqe8d` |
   | Node 版本 | 20 或 22 |
   | 启动命令 | `node server.js`（或 `npm start`） |
   | 项目端口 | `8000`（面板会注入 `PORT`，代码自动跟随） |
   | 运行用户 | `www` |
   | 环境变量 | `APP_SECRET=随机长字符串`（建议一并加 `DATA_DIR=/www/wwwroot/hysqe8d/data`） |
   | 开机自启 | 勾选 |
4. **域名 + HTTPS**：网站 → 添加站点（PHP/静态占位均可，仅用于绑定域名）→ 站点设置 → **反向代理** → 目标 URL `http://127.0.0.1:8000` → SSL → Let's Encrypt 一键申请并开启「强制 HTTPS」。
5. **上传体积**：站点设置 → 配置文件，在 `server` 块内加 `client_max_body_size 50m;`（富文本含图片/视频，默认 1m 会报 413）。
6. **运维**：Node 项目列表可直接查看日志、重启、停止（底层 PM2）。应用已实现 `SIGTERM` 优雅落盘，面板「重启/重载」不会丢未保存数据。

### 方式五：1Panel（v2）

1. **安装运行环境**：应用商店 → 运行环境 → 安装 **Node.js 20/22**。
2. **创建应用**：「应用」→ 创建应用 → 类型选 **Node.js 运行环境**，填写：
   | 字段 | 填写值 |
   |---|---|
   | 名称 | `sqe-qms` |
   | 源码目录 | `/opt/hysqe8d`（把仓库 clone/上传到此目录） |
   | 启动命令 | `node server.js` |
   | 端口 | `8000` |
   | 环境变量 | `APP_SECRET=随机长字符串`、`DATA_DIR=/opt/hysqe8d/data` |
   | 挂载/持久化 | 确保 `/opt/hysqe8d/data` 落在持久目录 |
3. **目录权限**：容器/进程以非 root 用户运行时，需 `chmod -R 775 /opt/hysqe8d/data` 并归属运行用户，否则数据会回退到临时目录。
4. **域名 + HTTPS**：网站 → 创建网站 → **反向代理** → 代理地址 `http://127.0.0.1:8000` → 绑定域名 → 开启 HTTPS（一键申请证书）。
5. **上传体积**：网站 → 配置 → 反向代理配置中设置 `client_max_body_size 50m;`。
6. **运维**：应用详情页可查看日志、重启、停止；升级时替换源码并保留 `data/` 目录即可。

> 说明：不同版本面板的菜单名称略有差异（「Node 项目」与「Node 运行环境」、「网站」与「应用」），按上述字段对应填写即可，核心只有四项——**Node ≥ 20、启动命令 `node server.js`、端口 `PORT`、data 目录可写**。

## 四、初始账号与首次配置

| 项目 | 值 | 修改方式 |
|---|---|---|
| 管理后台入口 | `http://<服务器地址>:<PORT>/` | — |
| 管理员默认口令 | `sqe123456` | 登录后进入「系统设置」修改；或编辑 `db.json` 中 `settings.adminPassword` 后重启 |
| 供应商链接有效期 | 7 天 | 「系统设置」中可调整 `linkDays` |
| 绩效权重 | 合格率 30 / PPM 25 / 响应 15 / 及时性 20 / 客诉 10 | 「系统设置」中可配置，立即生效 |

> **上线前必做**：修改默认管理员口令，并设置独立的 `APP_SECRET`。

## 五、数据与运维

- **存储结构**：全部业务数据存于 `DATA_DIR/db.json`，修改后约 200ms 防抖自动落盘。
- **备份**：定时复制 `DATA_DIR/db.json` 即可（如 `crontab` 每日备份）。
- **升级版本**：替换应用代码，**保留 `DATA_DIR` 数据目录**不动；新代码启动时检测到已有数据不会覆盖。
- **重置演示数据**：停止服务 → 删除 `DATA_DIR/db.json` → 重启（将重新从仓库种子数据初始化）。
- **供应商链接失效排查**：链接与口令与 `APP_SECRET` 绑定，若更换过密钥需在「8D 报告」页重新生成链接。

## 六、常见问题

| 现象 | 原因与处理 |
|---|---|
| 启动日志显示 `data=/tmp/...` | 应用目录只读，数据已回退到临时目录。设置 `DATA_DIR` 指向可写目录后重启 |
| 端口被占用 | 换端口启动：`PORT=9000 node server.js` |
| 供应商打开链接提示「链接不存在或已被重置」 | 链接超过有效期（默认 7 天）、重新生成过，或服务端 `APP_SECRET` 与生成链接时不一致，请重新生成 |
| 8D 报告提交后图片丢失/超大 | 图片粘贴时会自动压缩至 ≤1280px JPEG；若外网带宽受限建议经 Nginx 反代并开启 gzip |
| 多实例部署下部分数据不一致 | 见「方式三」已知限制，单文件存储仅支持单写实例，生产请单实例 + 持久化目录 |
| 面板部署后访问 502 / 打不开 | Node 项目未启动或端口不一致：确认启动命令 `node server.js`、Node ≥ 20，并让反代目标与项目端口一致 |
| 面板重启后数据回到初始演示数据 | `data/` 目录归运行用户不可写（如属主仍为 root），执行 `chown -R www:www` 或设置 `DATA_DIR` 指向可写目录 |
| 面板上传图片报 413 | Nginx 默认 `client_max_body_size 1m`，站点配置中改为 `50m` |
| `docker compose` 启动后浏览器打不开 | 确认 `docker compose ps` 为 `running` 且健康；检查宿主机防火墙是否放行 8000，或端口被占用时改 `ports: "9000:8000"` |
| 执行 `docker compose down -v` 后数据消失 | `-v` 会删除命名卷 `sqe-data`。仅停止服务请用 `docker compose down`，删除容器前先按上文命令备份 `db.json` |
| 容器内报 `data=/tmp/...` 且数据不持久 | 挂载未生效或目录不可写：确认 compose 中 `DATA_DIR=/app/data` 且 `volumes` 指向该路径 |
