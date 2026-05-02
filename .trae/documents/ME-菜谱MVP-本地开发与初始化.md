# ME 菜谱 MVP（本地开发与初始化）

本文档说明如何完成 Firebase 项目初始化、前端本地运行与基础数据准备，确保你能在安卓端优先的 UI 上跑通 MVP 全流程。

## 1) Firebase 控制台准备

### 创建项目与 Web App

- Firebase Console **→ 新建项**目（如 `me-mvp`）。
- Project settings → Your apps → 添加 Web App，拿到 Web 配置（apiKey、authDomain 等）。

### 开启能力

- Authentication → Sign-in method：启用 `Email/Password`。
- Firestore Database：创建数据库（测试/生产模式均可；若选测试模式也建议尽快补上规则）。
- Storage：启用。

### 配置安全规则与索引

- 按 [ME-菜谱MVP-Firebase-安全规则与索引.md](file:///e:/CodeProject/Me/.trae/documents/ME-%E8%8F%9C%E8%B0%B1MVP-Firebase-%E5%AE%89%E5%85%A8%E8%A7%84%E5%88%99%E4%B8%8E%E7%B4%A2%E5%BC%95.md) 的内容在控制台粘贴并发布 Firestore/Storage Rules。
- 若控制台提示缺少索引，按提示创建；也可提前创建 `recipes` 的复合索引（见同文档第 4 节）。

## 2) 前端环境变量

项目根目录已有 `.env.example`。复制并填写：

- 将 `.env.example` 复制为 `.env`
- 填入 Firebase Web App 配置（来自控制台）

文件位置：

- [.env.example](file:///e:/CodeProject/Me/.env.example)

## 3) 本地运行

在项目根目录：

```bash
npm install
```

H5 调试：

```bash
npm run dev:h5
```

App 调试（连接安卓真机/模拟器）：

```bash
npm run dev:app
```

## 4) 初始化数据（MVP 最小集）

### 4.1 分类 `categories`

首页分类来自 `categories` 集合（按 `order` 升序）。建议至少插入这些文档：

- `categories/{autoId}`
  - `name`: "家常"
  - `order`: 1
- `categories/{autoId}`
  - `name`: "减脂"
  - `order`: 2
- `categories/{autoId}`
  - `name`: "增肌"
  - `order`: 3

字段定义见 [category.ts](file:///e:/CodeProject/Me/src/models/category.ts)。

### 4.2 菜谱 `recipes`

菜谱由前端编辑页创建（登录后），会写入：

- `createdAt/updatedAt`: `Date.now()`（number）
- `createdBy`: 当前用户 uid
- `keywords`: 由标题与食材名生成（用于本地匹配/未来扩展）

字段定义见 [recipe.ts](file:///e:/CodeProject/Me/src/models/recipe.ts)。

## 5) MVP 流程自检清单（用于验收）

- 首页：分类切换 + 关键词搜索（标题/食材本地匹配）
- 菜谱：新建/编辑/删除（仅自己可写）
- 详情：收藏/取消收藏
- 计划：选择日期与餐次，添加/移除菜谱
- 清单：从计划生成购物清单，条目勾选与数量编辑

## 6) 常见问题

### 6.1 查询提示需要索引

出现 “The query requires an index” 时，按控制台提示创建索引即可；当前最常见的是 `recipes` 列表（按 `updatedAt` 排序并带 `visibility/categoryId` 过滤）。

### 6.2 权限报错（Missing or insufficient permissions）

通常是 Rules 还没发布或写入字段不符合规则约束。优先检查：

- 是否已登录（收藏/新建/计划/清单都需要登录）
- Firestore Rules 是否已替换为文档中的版本

