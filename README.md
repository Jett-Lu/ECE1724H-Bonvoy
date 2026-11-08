# ECE 1724 Web Project

一个 Git 仓库，包含两个独立的 TypeScript 应用：

- `frontend/`：Next.js App Router，保留官方默认页面，使用 Tailwind CSS 和 ESLint。
- `backend/`：Express，包含最小启动入口和 `GET /health` 健康检查接口。

## 环境

使用 Node.js 24 和 npm。如果使用 nvm，可在仓库根目录运行 `nvm use`。

## 启动前端

在第一个终端中运行：

```bash
cd frontend
npm ci
npm run dev
```

访问 http://localhost:3000 。

## 启动后端

在另一个终端中，从仓库根目录运行：

```bash
cd backend
npm ci
npm run dev
```

访问 http://localhost:4000/health 。

首次创建时已安装依赖；以后克隆仓库时再分别运行 `npm ci`。

## 检查与构建

前端目录：

```bash
npm run lint
npm run build
```

后端目录：

```bash
npm run typecheck
npm run build
```

完成构建后，可以在各自目录运行 `npm start` 启动生产服务。

## 仓库约定

两个应用各自维护 `package.json` 和 `package-lock.json`，分别安装依赖、构建与运行。只在仓库根目录管理 Git。

这是初始化框架，尚未实现业务功能、数据库或前后端业务接口联调。
