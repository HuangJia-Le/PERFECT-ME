# ME 菜谱 MVP（Firebase 安全规则与索引）

本文档给出当前前端实现（`uni-app` 直连 Firebase Web SDK）所需的 **Firestore Security Rules**、**Storage Rules** 与 **复合索引建议**。可直接复制到 Firebase 控制台使用。

## 1) 数据路径（以代码为准）

### 顶层集合
- `categories/{categoryId}`：分类
- `recipes/{recipeId}`：菜谱

### 用户子集合（都在 `users/{uid}` 下）
- `users/{uid}/favorites/{recipeId}`：收藏（文档 ID = `recipeId`）
- `users/{uid}/mealPlanItems/{id}`：菜单计划条目（`id = ${date}_${slot}_${recipeId}`）
- `users/{uid}/shoppingLists/{listId}`：购物清单（当前实现：`listId = weekStart(YYYY-MM-DD)`）
- `users/{uid}/scores/main`：五维成长得分（厨艺/健身/社交/学习/创新）

字段类型说明：当前实现把 `createdAt/updatedAt` 存为 **毫秒时间戳 number**（`Date.now()`），并额外写入 `_serverCreatedAt/_serverUpdatedAt`（`serverTimestamp()`）。

## 2) Firestore Security Rules（建议）

在 Firebase 控制台：Firestore Database → Rules，将以下内容粘贴后发布。

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    function authed() {
      return request.auth != null;
    }

    function isOwner(uid) {
      return authed() && request.auth.uid == uid;
    }

    function isRecipeVisibility(v) {
      return v in ['public', 'private'];
    }

    function recipeAllowedKeys() {
      return [
        'title',
        'coverUrl',
        'categoryId',
        'ingredients',
        'steps',
        'createdBy',
        'visibility',
        'keywords',
        'createdAt',
        'updatedAt',
        '_serverCreatedAt',
        '_serverUpdatedAt'
      ];
    }

    function recipeCoreValid(data) {
      return data.title is string
        && data.title.size() > 0
        && data.categoryId is string
        && data.categoryId.size() > 0
        && data.ingredients is list
        && data.steps is list
        && data.keywords is list
        && data.createdAt is int
        && data.updatedAt is int
        && isRecipeVisibility(data.visibility);
    }

    match /categories/{categoryId} {
      allow get, list: if true;
      allow create, update, delete: if false;
    }

    match /recipes/{recipeId} {
      allow get: if resource.data.visibility == 'public'
        || (authed() && resource.data.createdBy == request.auth.uid);

      allow list: if true;

      allow create: if authed()
        && request.resource.data.keys().hasOnly(recipeAllowedKeys())
        && request.resource.data.createdBy == request.auth.uid
        && recipeCoreValid(request.resource.data);

      allow update: if authed()
        && resource.data.createdBy == request.auth.uid
        && request.resource.data.keys().hasOnly(recipeAllowedKeys())
        && recipeCoreValid(request.resource.data)
        && request.resource.data.createdBy == resource.data.createdBy
        && request.resource.data.createdAt == resource.data.createdAt;

      allow delete: if authed() && resource.data.createdBy == request.auth.uid;
    }

    match /users/{uid} {
      allow read, write: if false;

      match /favorites/{recipeId} {
        allow get, list: if isOwner(uid);
        allow create: if isOwner(uid)
          && request.resource.data.keys().hasOnly(['recipeId', 'createdAt', '_serverCreatedAt'])
          && request.resource.data.recipeId == recipeId
          && request.resource.data.createdAt is int;
        allow delete: if isOwner(uid);
        allow update: if false;
      }

      match /mealPlanItems/{itemId} {
        allow get, list: if isOwner(uid);
        allow create, update: if isOwner(uid)
          && request.resource.data.keys().hasOnly(['date', 'slot', 'recipeId', 'createdAt', '_serverCreatedAt'])
          && request.resource.data.date is string
          && request.resource.data.slot in ['breakfast', 'lunch', 'dinner', 'snack']
          && request.resource.data.recipeId is string
          && request.resource.data.createdAt is int;
        allow delete: if isOwner(uid);
      }

      match /shoppingLists/{listId} {
        allow get, list: if isOwner(uid);
        allow create, update: if isOwner(uid)
          && request.resource.data.keys().hasOnly(['rangeStart', 'rangeEnd', 'items', 'updatedAt', '_serverUpdatedAt'])
          && request.resource.data.rangeStart is string
          && request.resource.data.rangeEnd is string
          && request.resource.data.items is list
          && request.resource.data.updatedAt is int;
        allow delete: if isOwner(uid);
      }

      match /scores/{docId} {
        allow get, list: if isOwner(uid);
        allow create, update: if isOwner(uid);
        allow delete: if isOwner(uid);
      }
    }
  }
}
```

### 关于 `recipes list` 的进一步收紧（可选）
当前规则允许 `recipes` 集合任意 `list` 查询，但仍会通过 `get` 规则保护单条读取（私有菜谱无法 `get` 到）。如果你希望阻止客户端通过查询“枚举”私有菜谱的字段，可把 `allow list` 收紧为只允许带 `visibility == 'public'` 的查询，并确保前端所有列表查询都包含该条件。

## 3) Storage Rules（建议）

在 Firebase 控制台：Storage → Rules，将以下内容粘贴后发布。

```js
rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {
    match /recipes/{uid}/{fileName} {
      allow read: if true;
      allow write: if request.auth != null
        && request.auth.uid == uid
        && request.resource.size < 5 * 1024 * 1024
        && request.resource.contentType.matches('image/.*');
    }

    match /avatars/{uid}/{fileName} {
      allow read: if true;
      allow write: if request.auth != null
        && request.auth.uid == uid
        && request.resource.size < 5 * 1024 * 1024
        && request.resource.contentType.matches('image/.*');
    }
  }
}
```

### 重要提示（与当前实现相关）
当前实现上传后会把 `getDownloadURL()` 的结果存入 `recipes.coverUrl`。该 URL 往往包含长期有效的访问 token，分享给第三方可能导致“私有菜谱封面可被直接访问”。如果未来需要更严格的私有资源策略，建议改为存储 `Storage path` 并在受控场景下换取可访问链接。

## 4) Firestore 复合索引建议

当你在控制台看到 “The query requires an index” 时，可直接点提示生成索引；也可以预先创建。

### 当前实现必备（覆盖首页列表）
- 集合：`recipes`
  - 字段：`visibility ASC, updatedAt DESC`
- 集合：`recipes`
  - 字段：`categoryId ASC, visibility ASC, updatedAt DESC`

### 可选（为未来“我的菜谱/私有菜谱”预留）
- 集合：`recipes`
  - 字段：`createdBy ASC, updatedAt DESC`
- 集合：`recipes`
  - 字段：`createdBy ASC, visibility ASC, updatedAt DESC`
- 集合：`recipes`
  - 字段：`categoryId ASC, createdBy ASC, visibility ASC, updatedAt DESC`
