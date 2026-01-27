# Seeed Solution Toolbox - 迁移计划

## Context

### Original Request
将当前 config-generator 项目重构为**工具商店 (Toolbox)** 架构，使用 Astro Islands + Vue，支持多工具托管。

### Architecture Decision
- **工具独立性**: 每个工具自包含（组件、逻辑、状态）
- **统一 VI**: 共享设计系统，保证视觉一致性
- **可复用性**: 工具之间可共享模板、组件
- **无 packages/**: 简单直接，所有代码在 src/ 下

### Target Structure
```
solution-tools/
├── src/
│   ├── layouts/              # 共享布局
│   ├── components/           # 共享 UI 组件
│   ├── styles/               # 设计系统
│   ├── lib/templates/        # 可复用模板
│   ├── pages/                # 路由
│   └── tools/                # 🔧 工具模块
│       ├── esphome-config/   # ESPHome 配置生成器
│       └── _registry.ts      # 工具注册表
├── astro.config.mjs
├── package.json
└── wrangler.toml
```

---

## Work Objectives

### Core Objective
将 config-generator 从 Vue SPA 迁移到 Astro Islands 工具商店架构。

### Definition of Done
- [ ] 访问 `/` 显示工具商店首页
- [ ] 访问 `/tools/esphome-config/` 显示配置生成器
- [ ] 所有原有功能正常
- [ ] 可以轻松添加新工具

### Must Have
- Astro 5.x + Vue Islands
- Nanostores 状态管理
- 工具注册表机制
- 统一 UI 布局

### Must NOT Have (Guardrails)
- 不创建 packages/ 目录
- 不使用 SSR
- 不重写现有业务逻辑

---

## Task Flow

```
Phase A: 初始化 Astro 项目
  Task 0 → Task 1 → Task 2

Phase B: 创建共享基础设施
  Task 3 → Task 4 → Task 5

Phase C: 迁移 ESPHome 工具
  Task 6 → Task 7 → Task 8 → Task 9

Phase D: 创建首页和路由
  Task 10 → Task 11

Phase E: 部署和验证
  Task 12 → Task 13
```

---

## TODOs

### Phase A: 初始化 Astro 项目

- [x] 0. 重构目录结构，初始化 Astro

  **What to do**:
  - 备份当前 `config-generator/` 内容
  - 在 `solution-tools/` (父目录) 初始化新 Astro 项目
  - 创建 `package.json`, `astro.config.mjs`, `tsconfig.json`
  - 设置静态输出模式

  **Expected Files**:
  
  `package.json`:
  ```json
  {
    "name": "seeed-solution-toolbox",
    "type": "module",
    "version": "0.1.0",
    "scripts": {
      "dev": "astro dev",
      "build": "astro build",
      "preview": "astro preview"
    },
    "dependencies": {
      "astro": "^5.0.0",
      "vue": "^3.5.0",
      "nanostores": "^0.11.0",
      "@nanostores/vue": "^0.10.0"
    },
    "devDependencies": {
      "@astrojs/vue": "^5.0.0",
      "typescript": "^5.3.0"
    }
  }
  ```

  `astro.config.mjs`:
  ```javascript
  import { defineConfig } from 'astro/config';
  import vue from '@astrojs/vue';

  export default defineConfig({
    output: 'static',
    integrations: [vue()],
  });
  ```

  **Acceptance Criteria**:
  - [ ] `ls astro.config.mjs` 存在
  - [ ] `pnpm install && pnpm build` 成功

  **Commit**: YES
  - Message: `feat: initialize Astro toolbox project`

---

- [ ] 1. 创建基础目录结构

  **What to do**:
  - 创建 `src/layouts/`
  - 创建 `src/components/`
  - 创建 `src/styles/`
  - 创建 `src/lib/`
  - 创建 `src/tools/`
  - 创建 `src/pages/`

  **Expected Structure**:
  ```
  src/
  ├── layouts/
  ├── components/
  │   └── ui/
  ├── styles/
  ├── lib/
  │   ├── templates/
  │   │   ├── devices/
  │   │   └── sensors/
  │   └── utils/
  ├── tools/
  └── pages/
  ```

  **Acceptance Criteria**:
  - [ ] 所有目录已创建
  - [ ] 结构符合设计

  **Commit**: NO (groups with 2)

---

- [ ] 2. 迁移全局样式

  **What to do**:
  - 复制 `config-generator/src/style.css` 到 `src/styles/global.css`
  - 创建 `src/styles/variables.css` 提取 CSS 变量
  - 确保暗色主题样式保留

  **Acceptance Criteria**:
  - [ ] `src/styles/global.css` 存在
  - [ ] CSS 变量已提取

  **Commit**: YES
  - Message: `feat: setup styles and directory structure`

---

### Phase B: 创建共享基础设施

- [ ] 3. 创建 BaseLayout

  **What to do**:
  - 创建 `src/layouts/BaseLayout.astro`
  - 引入全局样式
  - 设置 HTML 基础结构

  **Expected Code**:
  ```astro
  ---
  import '../styles/global.css';
  
  interface Props {
    title: string;
  }
  
  const { title } = Astro.props;
  ---
  
  <!DOCTYPE html>
  <html lang="zh-CN">
    <head>
      <meta charset="UTF-8" />
      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      <title>{title} | Seeed Toolbox</title>
    </head>
    <body>
      <slot />
    </body>
  </html>
  ```

  **Acceptance Criteria**:
  - [ ] 文件存在并语法正确

  **Commit**: NO (groups with 4, 5)

---

- [ ] 4. 创建 ToolLayout

  **What to do**:
  - 创建 `src/layouts/ToolLayout.astro`
  - 继承 BaseLayout
  - 添加工具页面专用结构（container）

  **Expected Code**:
  ```astro
  ---
  import BaseLayout from './BaseLayout.astro';
  
  interface Props {
    title: string;
  }
  
  const { title } = Astro.props;
  ---
  
  <BaseLayout title={title}>
    <div class="tool-container">
      <slot />
    </div>
  </BaseLayout>
  
  <style>
    .tool-container {
      display: flex;
      width: 100%;
      height: 100vh;
    }
  </style>
  ```

  **Acceptance Criteria**:
  - [ ] 文件存在
  - [ ] 继承 BaseLayout

  **Commit**: NO (groups with 3, 5)

---

- [ ] 5. 创建共享 UI 组件

  **What to do**:
  - 创建 `src/components/ToolCard.astro` - 工具卡片
  - 创建 `src/components/Header.astro` - 全站头部（可选）

  **ToolCard.astro**:
  ```astro
  ---
  interface Props {
    id: string;
    name: string;
    description: string;
    icon: string;
  }
  
  const { id, name, description, icon } = Astro.props;
  ---
  
  <a href={`/tools/${id}/`} class="tool-card">
    <span class="icon">{icon}</span>
    <h3>{name}</h3>
    <p>{description}</p>
  </a>
  
  <style>
    .tool-card {
      background: #2a2a2a;
      padding: 20px;
      border-radius: 8px;
      text-decoration: none;
      color: inherit;
      transition: transform 0.2s;
    }
    .tool-card:hover {
      transform: translateY(-4px);
    }
    .icon {
      font-size: 2rem;
    }
  </style>
  ```

  **Acceptance Criteria**:
  - [ ] ToolCard.astro 存在
  - [ ] 样式正确

  **Commit**: YES
  - Message: `feat: create shared layouts and components`

---

### Phase C: 迁移 ESPHome 工具

- [ ] 6. 创建工具元信息和注册表

  **What to do**:
  - 创建 `src/tools/esphome-config/meta.ts`
  - 创建 `src/tools/_registry.ts`

  **meta.ts**:
  ```typescript
  export const meta = {
    id: 'esphome-config',
    name: 'ESPHome 配置生成器',
    description: '可视化生成 ESPHome YAML 配置文件，支持 XIAO ESP32 系列',
    icon: '🔧',
    category: 'iot',
    tags: ['esphome', 'yaml', 'esp32', 'xiao'],
  };
  ```

  **_registry.ts**:
  ```typescript
  import { meta as esphomeConfigMeta } from './esphome-config/meta';

  export interface ToolMeta {
    id: string;
    name: string;
    description: string;
    icon: string;
    category: string;
    tags: string[];
  }

  export const tools: ToolMeta[] = [
    esphomeConfigMeta,
  ];

  export function getToolById(id: string) {
    return tools.find(t => t.id === id);
  }
  ```

  **Acceptance Criteria**:
  - [ ] meta.ts 存在且导出正确
  - [ ] _registry.ts 存在且可导入

  **Commit**: NO (groups with 7, 8, 9)

---

- [ ] 7. 迁移 config-engine 逻辑

  **What to do**:
  - 创建 `src/tools/esphome-config/logic/` 目录
  - 复制 `config-generator/src/lib/config-engine/` 内容到这里
  - 文件: `types.ts`, `templates.ts`, `generator.ts`, `index.ts`
  - 保持代码不变，只是移动位置

  **Target Structure**:
  ```
  src/tools/esphome-config/logic/
  ├── types.ts
  ├── templates.ts
  ├── generator.ts
  └── index.ts
  ```

  **Acceptance Criteria**:
  - [ ] 所有文件已复制
  - [ ] 导出结构不变
  - [ ] TypeScript 无错误

  **Commit**: NO (groups with 6, 8, 9)

---

- [ ] 8. 创建 Nanostores 状态管理

  **What to do**:
  - 创建 `src/tools/esphome-config/stores/configStore.ts`
  - 从 App.vue 的 reactive 状态迁移到 Nanostores
  - 使用 computed store 处理 YAML 生成

  **Expected Code**:
  ```typescript
  import { atom, computed } from 'nanostores';
  import { 
    generator, 
    BASE_TEMPLATES, 
    SENSOR_TEMPLATES,
    ACTUATOR_TEMPLATES,
    INDUSTRIAL_TEMPLATES,
    type Template, 
    type GlobalParams 
  } from '../logic';

  export const $globalParams = atom<GlobalParams>({
    device_name: 'seeed-xiao-c3',
    friendly_name: 'XIAO C3 智能采集终端',
    wifi_ssid: 'chaihuo-makerspace',
    wifi_password: 'your_password',
    ap_password: 'fallback_password',
    api_key: 'YOUR_API_KEY',
    ota_password: 'your_ota_password'
  });

  export const $selectedBase = atom<Template>(BASE_TEMPLATES[0]);
  export const $selectedComponents = atom<Template[]>([]);
  export const $componentParams = atom<Record<string, Record<string, any>>>({});

  export const $generatedYaml = computed(
    [$selectedBase, $selectedComponents, $globalParams, $componentParams],
    (base, components, global, params) => {
      return generator.generate(base, components, global, params);
    }
  );

  // Actions
  export function updateGlobalParam(key: keyof GlobalParams, value: string) {
    $globalParams.set({ ...$globalParams.get(), [key]: value });
  }

  export function selectBase(base: Template) {
    $selectedBase.set(base);
  }

  export function toggleComponent(comp: Template) {
    const current = $selectedComponents.get();
    const index = current.findIndex(c => c.id === comp.id);
    
    if (index === -1) {
      $selectedComponents.set([...current, comp]);
      if (comp.parameters) {
        const params: Record<string, any> = {};
        comp.parameters.forEach(p => {
          params[p.id] = p.default;
        });
        $componentParams.set({ 
          ...$componentParams.get(), 
          [comp.id]: params 
        });
      }
    } else {
      $selectedComponents.set(current.filter(c => c.id !== comp.id));
      const newParams = { ...$componentParams.get() };
      delete newParams[comp.id];
      $componentParams.set(newParams);
    }
  }

  export function updateComponentParam(compId: string, paramId: string, value: any) {
    const current = $componentParams.get();
    $componentParams.set({
      ...current,
      [compId]: {
        ...current[compId],
        [paramId]: value
      }
    });
  }

  // Re-export for UI
  export { BASE_TEMPLATES, SENSOR_TEMPLATES, ACTUATOR_TEMPLATES, INDUSTRIAL_TEMPLATES };
  ```

  **Acceptance Criteria**:
  - [ ] 文件存在
  - [ ] 导出所有状态和 actions
  - [ ] TypeScript 无错误

  **Commit**: NO (groups with 6, 7, 9)

---

- [ ] 9. 创建 Vue Islands 组件

  **What to do**:
  - 创建 `src/tools/esphome-config/components/ConfigSidebar.vue`
  - 创建 `src/tools/esphome-config/components/YamlPreview.vue`
  - 从 App.vue 迁移模板，使用 Nanostores

  **ConfigSidebar.vue** (关键部分):
  ```vue
  <script setup lang="ts">
  import { useStore } from '@nanostores/vue';
  import { 
    $globalParams, 
    $selectedBase, 
    $selectedComponents,
    $componentParams,
    updateGlobalParam,
    selectBase,
    toggleComponent,
    updateComponentParam,
    BASE_TEMPLATES,
    SENSOR_TEMPLATES,
    ACTUATOR_TEMPLATES,
    INDUSTRIAL_TEMPLATES
  } from '../stores/configStore';

  const globalParams = useStore($globalParams);
  const selectedBase = useStore($selectedBase);
  const selectedComponents = useStore($selectedComponents);
  const componentParams = useStore($componentParams);

  function isSelected(compId: string) {
    return selectedComponents.value.some(c => c.id === compId);
  }
  </script>

  <template>
    <div class="sidebar">
      <h2>🧱 配置生成器</h2>
      <!-- 从原 App.vue 迁移 sidebar template -->
    </div>
  </template>
  ```

  **YamlPreview.vue**:
  ```vue
  <script setup lang="ts">
  import { useStore } from '@nanostores/vue';
  import { $generatedYaml, $globalParams } from '../stores/configStore';

  const generatedYaml = useStore($generatedYaml);
  const globalParams = useStore($globalParams);

  function downloadYaml() {
    const blob = new Blob([generatedYaml.value], { type: 'text/yaml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${globalParams.value.device_name}.yaml`;
    a.click();
    URL.revokeObjectURL(url);
  }
  </script>

  <template>
    <div class="main-content">
      <div class="preview-header">
        实时预览：{{ globalParams.device_name }}.yaml
      </div>
      <pre class="yaml-preview">{{ generatedYaml }}</pre>
      <button class="btn-primary" @click="downloadYaml">
        📥 下载 YAML 配置文件
      </button>
    </div>
  </template>
  ```

  **Acceptance Criteria**:
  - [ ] ConfigSidebar.vue 存在且使用 useStore
  - [ ] YamlPreview.vue 存在且显示 generatedYaml
  - [ ] 组件模板与原 App.vue 一致

  **Commit**: YES
  - Message: `feat: migrate esphome-config tool to Astro Islands`

---

### Phase D: 创建首页和路由

- [ ] 10. 创建工具入口和导出

  **What to do**:
  - 创建 `src/tools/esphome-config/Tool.astro`
  - 创建 `src/tools/esphome-config/index.ts`

  **Tool.astro**:
  ```astro
  ---
  import ConfigSidebar from './components/ConfigSidebar.vue';
  import YamlPreview from './components/YamlPreview.vue';
  ---

  <div class="container">
    <ConfigSidebar client:load />
    <YamlPreview client:load />
  </div>

  <style>
    .container {
      display: flex;
      width: 100%;
      height: 100%;
    }
  </style>
  ```

  **index.ts**:
  ```typescript
  export { meta } from './meta';
  export { default as Tool } from './Tool.astro';
  ```

  **Acceptance Criteria**:
  - [ ] Tool.astro 使用 client:load
  - [ ] index.ts 导出 meta 和 Tool

  **Commit**: NO (groups with 11)

---

- [ ] 11. 创建页面路由

  **What to do**:
  - 创建 `src/pages/index.astro` - 首页
  - 创建 `src/pages/tools/[tool]/index.astro` - 动态工具路由

  **pages/index.astro**:
  ```astro
  ---
  import BaseLayout from '../layouts/BaseLayout.astro';
  import ToolCard from '../components/ToolCard.astro';
  import { tools } from '../tools/_registry';
  ---

  <BaseLayout title="Seeed Solution Toolbox">
    <main class="home">
      <h1>🧰 Seeed Solution Toolbox</h1>
      <p class="subtitle">AI 硬件配置 & IoT 开发工具集</p>
      
      <div class="tool-grid">
        {tools.map(tool => (
          <ToolCard 
            id={tool.id}
            name={tool.name}
            description={tool.description}
            icon={tool.icon}
          />
        ))}
      </div>
    </main>
  </BaseLayout>

  <style>
    .home {
      max-width: 1200px;
      margin: 0 auto;
      padding: 40px 20px;
    }
    .subtitle {
      color: #888;
      margin-bottom: 40px;
    }
    .tool-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
      gap: 20px;
    }
  </style>
  ```

  **pages/tools/[tool]/index.astro**:
  ```astro
  ---
  import ToolLayout from '../../../layouts/ToolLayout.astro';
  import { tools, getToolById } from '../../../tools/_registry';

  export function getStaticPaths() {
    return tools.map(tool => ({
      params: { tool: tool.id },
    }));
  }

  const { tool: toolId } = Astro.params;
  const toolMeta = getToolById(toolId);

  if (!toolMeta) {
    return Astro.redirect('/404');
  }

  // Dynamic import the tool component
  const toolModule = await import(`../../../tools/${toolId}/index.ts`);
  const ToolComponent = toolModule.Tool;
  ---

  <ToolLayout title={toolMeta.name}>
    <ToolComponent />
  </ToolLayout>
  ```

  **Acceptance Criteria**:
  - [ ] 首页显示工具列表
  - [ ] /tools/esphome-config/ 显示工具
  - [ ] 动态路由正确工作

  **Commit**: YES
  - Message: `feat: create homepage and dynamic tool routing`

---

### Phase E: 部署和验证

- [ ] 12. 配置 Cloudflare Pages

  **What to do**:
  - 创建 `wrangler.toml`
  - 配置重定向（旧路径 → 新路径）

  **wrangler.toml**:
  ```toml
  name = "seeed-solution-toolbox"
  compatibility_date = "2026-01-26"

  [assets]
  directory = "dist"

  [[redirects]]
  from = "/lab/config-generator"
  to = "/tools/esphome-config/"
  status = 301

  [[redirects]]
  from = "/lab/config-generator/*"
  to = "/tools/esphome-config/"
  status = 301
  ```

  **Acceptance Criteria**:
  - [ ] wrangler.toml 存在
  - [ ] 重定向配置正确

  **Commit**: YES
  - Message: `chore: configure Cloudflare Pages deployment`

---

- [ ] 13. 完整功能验证

  **What to do**:
  - 运行 `pnpm build && pnpm preview`
  - 使用 Playwright 验证：
    1. 首页显示工具列表
    2. 点击工具卡片进入工具页
    3. ESPHome 工具功能完整（选择、预览、下载）
  - 清理旧的 config-generator/ 内容

  **Acceptance Criteria**:
  - [ ] 首页 `/` 正确显示
  - [ ] 工具页 `/tools/esphome-config/` 功能完整
  - [ ] 传感器选择、参数修改、YAML 预览、下载全部正常
  - [ ] 旧文件已清理

  **Commit**: YES
  - Message: `chore: cleanup and finalize toolbox migration`

---

## Commit Strategy

| After Task | Message | Files |
|------------|---------|-------|
| 0 | `feat: initialize Astro toolbox project` | package.json, astro.config.mjs |
| 2 | `feat: setup styles and directory structure` | src/styles/*, directories |
| 5 | `feat: create shared layouts and components` | src/layouts/*, src/components/* |
| 9 | `feat: migrate esphome-config tool to Astro Islands` | src/tools/esphome-config/* |
| 11 | `feat: create homepage and dynamic tool routing` | src/pages/* |
| 12 | `chore: configure Cloudflare Pages deployment` | wrangler.toml |
| 13 | `chore: cleanup and finalize toolbox migration` | 删除旧文件 |

---

## Success Criteria

```bash
# 安装和构建
pnpm install  # 成功
pnpm build    # 成功，输出 dist/

# 预览
pnpm preview  # 服务启动

# 功能验证
# - 首页显示工具卡片
# - 点击进入 ESPHome 工具
# - 选择传感器 → YAML 更新
# - 修改参数 → YAML 同步
# - 下载按钮 → 文件下载
```

---

## Final Checklist

- [ ] Astro 项目构建成功
- [ ] Vue Islands 正确渲染
- [ ] Nanostores 状态同步正常
- [ ] 工具注册表机制正常
- [ ] 动态路由正确工作
- [ ] 所有原有功能保留
- [ ] Cloudflare 部署配置正确
