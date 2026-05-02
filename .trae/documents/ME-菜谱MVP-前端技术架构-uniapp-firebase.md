## 1.Architecture design
```mermaid
graph TD
  U["User Device (iOS/Android/H5)"] --> A["uni-app Frontend"]
  A --> S["Firebase Web SDK"]
  S --> AU["Firebase Auth"]
  S --> DB["Cloud Firestore"]
  S --> ST["Cloud Storage"]

  subgraph "Frontend Layer"
    A
  end
  subgraph "Service Layer (Firebase)"
    AU
    DB
    ST
  end
```

## 2.Technology Description
- Frontend: uni-app + Vue 3（建议 TypeScript）
- Backend: None
- BaaS: Firebase Auth + Cloud Firestore + Cloud Storage

## 3.Route definitions
（uni-app 通过 pages.json 配置页面路由）
| Route | Purpose |
|-------|---------|
| /pages/home/index | 首页：搜索/分类/菜谱列表/入口区 |
| /pages/recipe/detail | 菜谱详情：步骤/食材/收藏/加入计划 |
| /pages/recipe/edit | 菜谱编辑：新建/编辑/删除 |
| /pages/plan/index | 菜单计划：周视图/选餐/生成清单 |
| /pages/shopping/index | 购物清单：聚合条目/勾选/编辑 |
| /pages/auth/login | 登录：登录/注册/退出 |

## 4.Directory (Layered) Structure
以“页面-组件-领域模型-数据访问-第三方服务”的分层组织，降低 Firebase 细节对 UI 的耦合：
```
src/
  pages/
    home/
    recipe/
      detail.vue
      edit.vue
    plan/
    shopping/
    auth/
  components/
    RecipeCard.vue
    CategoryChips.vue
    IngredientEditor.vue
  models/
    recipe.ts
    mealPlan.ts
    shopping.ts
  services/
    firebase/
      app.ts
      authService.ts
      firestoreService.ts
      storageService.ts
    repositories/
      recipeRepo.ts
      favoriteRepo.ts
      mealPlanRepo.ts
      shoppingRepo.ts
  stores/             # 可选（Pinia 或简单 composables）
    userStore.ts
  utils/
    id.ts
    time.ts
```

## 5.Data model(if applicable)
### 5.1 Data model definition（Firestore Collections）
```mermaid
graph TD
  U["users/{uid}"] --> F["users/{uid}/favorites/{recipeId}"]
  U --> MP["users/{uid}/mealPlanItems/{itemId}"]
  U --> SL["users/{uid}/shoppingLists/{listId}"]
  R["recipes/{recipeId}"] --> C["categories/{categoryId}"]
  MP --> R
  SL --> R
```

**categories/{categoryId}**
- name: string
- order: number

**recipes/{recipeId}**（建议支持 public + personal）
- title: string
- coverUrl: string (optional)
- categoryId: string
- ingredients: { name: string, amount: number, unit: string, group: string }[]
- steps: { order: number, text: string }[]
- createdBy: string (uid)
- visibility: "public" | "private"
- createdAt/updatedAt: number（Date.now 毫秒时间戳）

**users/{uid}/favorites/{recipeId}**
- recipeId: string
- createdAt: number（Date.now 毫秒时间戳）

**users/{uid}/mealPlanItems/{itemId}**
- date: string（YYYY-MM-DD）
- slot: "breakfast" | "lunch" | "dinner" | "snack"
- recipeId: string
- servings: number (optional)
- createdAt: number（Date.now 毫秒时间戳）

**users/{uid}/shoppingLists/{listId}**（listId 可用 weekStart，例如 2026-05-04）
- rangeStart/rangeEnd: string
- items: { key: string, name: string, amount: number, unit: string, group: string, checked: boolean, sourceRecipeIds: string[] }[]
- updatedAt: number（Date.now 毫秒时间戳）

### 5.2 Data Definition Language（Firestore 规则/索引建议）
完整规则与索引建议请参考：
- [ME-菜谱MVP-Firebase-安全规则与索引.md](file:///e:/CodeProject/Me/.trae/documents/ME-%E8%8F%9C%E8%B0%B1MVP-Firebase-%E5%AE%89%E5%85%A8%E8%A7%84%E5%88%99%E4%B8%8E%E7%B4%A2%E5%BC%95.md)
- [ME-菜谱MVP-本地开发与初始化.md](file:///e:/CodeProject/Me/.trae/documents/ME-%E8%8F%9C%E8%B0%B1MVP-%E6%9C%AC%E5%9C%B0%E5%BC%80%E5%8F%91%E4%B8%8E%E5%88%9D%E5%A7%8B%E5%8C%96.md)
