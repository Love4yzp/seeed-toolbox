# IoT Solution Orchestration Engine

## 设计规格说明书 v1.0

---

## 1. 项目定位

### 1.1 核心价值主张

本引擎是建立在 Node-RED JSON Flow Specification 之上的**元编程层（Meta-programming Layer）**，充当"逻辑编译器"角色：

```
┌─────────────────────────────────────────────────────────────┐
│                     业务意图层                               │
│         "T1000 传感器接入 Home Assistant"                    │
└─────────────────────────────────────────────────────────────┘
                            ↓ 编译
┌─────────────────────────────────────────────────────────────┐
│                     编排引擎                                 │
│   Manifest 调取 → 参数注入 → ID 生成 → 最佳实践装配          │
└─────────────────────────────────────────────────────────────┘
                            ↓ 输出
┌─────────────────────────────────────────────────────────────┐
│                  可执行 Node-RED JSON                        │
│         结构完整、无冲突、包含错误处理的生产级代码             │
└─────────────────────────────────────────────────────────────┘
```

### 1.2 目标用户

| 用户类型 | 典型场景 | 期望交付 |
|---------|---------|---------|
| 集成商工程师 | 现场快速部署，需要可靠的标准化方案 | 链路层 / 系统层 |
| 集成商售前 | 方案演示，需要快速出原型 | 系统层（整机） |
| 内部开发者 | 封装新硬件驱动，沉淀专家经验 | 原子层（Manifest 贡献） |

### 1.3 设计原则

1. **纯函数式编译**：输入配置 → 输出 JSON，无远程状态依赖
2. **被动交付优先**：复制/下载 JSON，不侵入用户 Node-RED 实例
3. **离线可用**：引擎为纯前端应用，无后端服务依赖
4. **幂等更新**：所有生成内容限定在专属 Tab，实现幂等更新

---

## 2. 交付层级模型

### 2.1 三层架构概览

```
┌─────────────────────────────────────────────────────────────┐
│  Level 3: 系统整机交付 (Turnkey System)                      │
│  ─────────────────────────────────────────────────────────  │
│  完整解决方案：多硬件协同 + Dashboard UI + 自动化规则         │
│  载体：完整 flow.json，包含多 Tab、Global Context、ui_group  │
│  类比：安装"操作系统"                                        │
├─────────────────────────────────────────────────────────────┤
│  Level 2: 链路场景交付 (Chain-based Scenario)                │
│  ─────────────────────────────────────────────────────────  │
│  端到端逻辑链：采集 → 清洗 → 转换 → 发送                      │
│  载体：一组连接好的 Nodes + Config Nodes                     │
│  类比：安装"自动备份脚本"                                    │
├─────────────────────────────────────────────────────────────┤
│  Level 1: 原子组件交付 (Atomic Component)                    │
│  ─────────────────────────────────────────────────────────  │
│  高内聚黑盒：封装 Decoder，暴露结构化输出                     │
│  载体：Subflow 或 Group                                      │
│  类比：安装"设备驱动"                                        │
└─────────────────────────────────────────────────────────────┘
```

### 2.2 Level 1: 原子组件交付

**目标**：屏蔽硬件复杂性，让用户无需理解 Payload 结构

**输入**：

- 硬件型号选择（如 T1000-E）

**输出**：

- Subflow JSON，包含版本嗅探与多版本 Decoder

**内部结构**：

```
┌───────────────────────────────────────────────────┐
│  Subflow: T1000-E Decoder                         │
│  ┌─────────────────────────────────────────────┐ │
│  │ [Input] → [Version Sniffer] → [Switch]      │ │
│  │                                  ↓          │ │
│  │               ┌──────────────────┼────────┐ │ │
│  │               ↓         ↓        ↓        │ │ │
│  │            [v1.x]    [v2.x]   [unknown]   │ │ │
│  │               └─────────┴────────┘        │ │ │
│  │                        ↓                  │ │ │
│  │               [Normalize Output]          │ │ │
│  │                        ↓                  │ │ │
│  │                    [Output]               │ │ │
│  └─────────────────────────────────────────────┘ │
│                                                   │
│  输入: Buffer (Raw LoRa Payload)                  │
│  输出: { battery, temperature, gps, ... }        │
└───────────────────────────────────────────────────┘
```

**版本兼容策略**：

- Decoder 版本可变，输出 Schema 保持向后兼容
- 新版本只能增加字段，不能修改或删除已有字段
- 未知版本输出 `{ error: "Unsupported firmware", raw: <hex> }`

### 2.3 Level 2: 链路场景交付

**目标**：交付端到端的完整数据链路，包含最佳实践

**输入**：

- 硬件型号
- 目标场景（如 "接入 Home Assistant"）
- 业务参数（MQTT Broker、Topic、HA 地址等）

**输出**：

- 一组连接好的 Nodes
- 必要的 Config Nodes
- 错误处理逻辑（Catch Node）

**典型链路结构**：

```
┌─────────────────────────────────────────────────────────────┐
│  Scenario: T1000 → Home Assistant                           │
│                                                             │
│  [MQTT In] → [Decoder Subflow] → [HA Entity Transform]     │
│      ↓                                 ↓                    │
│  [Catch] → [Error Handler]        [HA API Out]              │
│                                        ↓                    │
│                               [Status Feedback]             │
└─────────────────────────────────────────────────────────────┘
```

**内置最佳实践**：

| 实践项 | 实现方式 |
|-------|---------|
| 断线重连 | MQTT Config Node 配置 reconnect 参数 |
| 限流保护 | Delay Node 或 Rate Limit Node |
| 异常捕获 | Catch Node 绑定到关键节点 |
| 状态可视 | Status Node 反馈连接状态 |
| 数据校验 | Function Node 进行 Schema 验证 |

### 2.4 Level 3: 系统整机交付

**目标**：交付全套解决方案，适合全新项目部署

**输入**：

- 项目类型（如 "智能房车"、"温室监控"）
- 硬件清单（多设备）
- 业务规则（联动逻辑）

**输出**：

- 完整 flow.json
- 多个功能 Tab
- Dashboard UI 布局
- 自动化规则

**系统结构示例**：

```
┌─────────────────────────────────────────────────────────────┐
│  Project: Smart RV System                                   │
│                                                             │
│  Tab 1: 数据采集层                                          │
│  ├── T1000 GPS 采集链路                                     │
│  ├── SHT40 温湿度采集链路                                   │
│  └── 继电器状态采集链路                                      │
│                                                             │
│  Tab 2: 业务逻辑层                                          │
│  ├── 温度超限告警规则                                        │
│  ├── 地理围栏判断逻辑                                        │
│  └── 设备联动规则（温度高→开空调）                           │
│                                                             │
│  Tab 3: Dashboard UI                                        │
│  ├── 实时数据看板                                           │
│  ├── 地图轨迹显示                                           │
│  └── 设备控制面板                                           │
│                                                             │
│  Global Context:                                            │
│  ├── 告警阈值配置                                           │
│  └── 设备状态缓存                                           │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. Manifest 规范

### 3.1 Manifest 定义

Manifest 是引擎的核心资产，封装了：

- 硬件驱动逻辑（Decoder）
- 场景模版（Scenario Template）
- 最佳实践配置

### 3.2 目录结构

```
manifests/
├── vendors/
│   ├── seeed/
│   │   ├── t1000/
│   │   │   ├── manifest.yaml          # 设备元信息
│   │   │   ├── decoders/
│   │   │   │   ├── v1.js              # v1.x 固件解码器
│   │   │   │   └── v2.js              # v2.x 固件解码器
│   │   │   ├── scenarios/
│   │   │   │   ├── homeassistant.yaml # HA 接入场景
│   │   │   │   ├── influxdb.yaml      # InfluxDB 存储场景
│   │   │   │   └── webhook.yaml       # Webhook 推送场景
│   │   │   └── subflow.json           # 原子层 Subflow 模版
│   │   └── sht40/
│   │       └── ...
│   └── milesight/
│       └── ...
├── scenarios/
│   ├── smart-rv/
│   │   ├── manifest.yaml              # 系统级场景定义
│   │   └── flows/                     # 多 Tab 模版
│   └── greenhouse/
│       └── ...
└── shared/
    ├── error-handlers/                # 通用错误处理模版
    ├── dashboard-widgets/             # 通用 UI 组件
    └── transforms/                    # 通用数据转换
```

### 3.3 设备 Manifest 格式

```yaml
# manifests/vendors/seeed/t1000/manifest.yaml
apiVersion: oe/v1
kind: DeviceManifest
metadata:
  name: t1000-e
  vendor: seeed
  displayName: "SenseCAP T1000-E Tracker"
  description: "LoRaWAN GPS 追踪器，支持温度、电量、运动检测"
  icon: "📍"
  tags: ["lorawan", "gps", "tracker", "outdoor"]

spec:
  # 固件版本支持
  firmwareVersions:
    - version: "1.x"
      range: ">=1.0.0 <2.0.0"
      signature:
        payloadLength: 11
        headerByte: 0x01
      decoder: "./decoders/v1.js"
    - version: "2.x"
      range: ">=2.0.0"
      signature:
        payloadLength: 14
        headerByte: 0x02
      decoder: "./decoders/v2.js"

  # 输出 Schema（所有版本必须兼容）
  outputSchema:
    type: object
    properties:
      battery:
        type: number
        unit: "%"
        description: "电池电量"
      temperature:
        type: number
        unit: "°C"
        description: "设备温度"
      gps:
        type: object
        properties:
          latitude:
            type: number
          longitude:
            type: number
          altitude:
            type: number
            unit: "m"
      motion:
        type: boolean
        description: "运动状态"
      timestamp:
        type: string
        format: date-time

  # 可用场景
  availableScenarios:
    - homeassistant
    - influxdb
    - webhook
    - mqtt-republish

  # 原子层 Subflow 模版
  subflowTemplate: "./subflow.json"
```

### 3.4 场景 Manifest 格式

```yaml
# manifests/vendors/seeed/t1000/scenarios/homeassistant.yaml
apiVersion: oe/v1
kind: ScenarioManifest
metadata:
  name: t1000-homeassistant
  displayName: "T1000 → Home Assistant"
  description: "将 T1000 数据推送到 Home Assistant，自动创建实体"
  level: chain  # atomic | chain | system

spec:
  # 依赖的原子组件
  requires:
    - device: seeed/t1000

  # 用户输入参数
  parameters:
    - name: mqtt_broker
      type: string
      label: "MQTT Broker 地址"
      placeholder: "192.168.1.100"
      required: true
      validation:
        pattern: "^[a-zA-Z0-9.-]+$"
    - name: mqtt_port
      type: number
      label: "MQTT 端口"
      default: 1883
    - name: mqtt_topic
      type: string
      label: "订阅 Topic"
      placeholder: "lorawan/+/up"
      required: true
    - name: ha_url
      type: string
      label: "Home Assistant URL"
      placeholder: "http://homeassistant.local:8123"
      required: true
    - name: ha_token
      type: string
      label: "Long-Lived Access Token"
      inputType: password
      required: true
    - name: device_name
      type: string
      label: "设备名称（用于 HA 实体）"
      default: "T1000 Tracker"
    
    # 高级选项（可折叠）
    - name: existing_mqtt_broker_id
      type: string
      label: "复用已有 MQTT Broker 配置"
      advanced: true
      description: "填入 Node-RED 中已有的 MQTT Broker Config Node ID"
      placeholder: "留空则新建"

  # Node-RED 依赖检查
  dependencies:
    palettes:
      - name: "node-red-contrib-home-assistant-websocket"
        installCmd: "npm install node-red-contrib-home-assistant-websocket"

  # Flow 模版
  flowTemplate: |
    [
      {
        "id": "{{generateId('tab')}}",
        "type": "tab",
        "label": "{{params.device_name}} → HA",
        "info": "Generated by Orchestration Engine\nVersion: {{engine.version}}\nTimestamp: {{timestamp}}"
      },
      {{#if params.existing_mqtt_broker_id}}
      {{else}}
      {
        "id": "{{generateId('mqtt-broker')}}",
        "type": "mqtt-broker",
        "name": "[OE] MQTT Broker",
        "broker": "{{params.mqtt_broker}}",
        "port": "{{params.mqtt_port}}",
        "clientid": "nodered_{{randomHex(4)}}",
        "autoConnect": true,
        "usetls": false,
        "protocolVersion": "4",
        "keepalive": "60",
        "cleansession": true,
        "autoUnsubscribe": true,
        "z": "{{tabId}}"
      },
      {{/if}}
      // ... 更多节点模版
    ]
```

### 3.5 Manifest 版本管理

```
manifests/
├── .manifest-lock.json      # 锁定文件，记录当前使用的版本
├── CHANGELOG.md             # 变更日志
└── vendors/
    └── seeed/
        └── t1000/
            ├── manifest.yaml        # 当前版本
            └── versions/
                ├── 1.0.0/           # 历史版本归档
                └── 1.1.0/
```

**版本升级规则**：

- Patch (x.x.1): Bug 修复，不影响输出结构
- Minor (x.1.x): 新增固件支持、新增场景、新增可选参数
- Major (1.x.x): 输出 Schema 变更、破坏性修改

---

## 4. 引擎架构

### 4.1 整体架构

```
┌─────────────────────────────────────────────────────────────┐
│                        Web UI Layer                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐ │
│  │ 硬件选择器   │  │ 参数表单    │  │ JSON 预览/导出      │ │
│  └─────────────┘  └─────────────┘  └─────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                      Engine Core                            │
│  ┌───────────────────────────────────────────────────────┐ │
│  │                  Manifest Loader                       │ │
│  │  - 加载设备/场景 Manifest                              │ │
│  │  - 解析 YAML/JSON                                     │ │
│  │  - 验证 Schema                                        │ │
│  └───────────────────────────────────────────────────────┘ │
│                            ↓                                │
│  ┌───────────────────────────────────────────────────────┐ │
│  │                 Parameter Injector                     │ │
│  │  - 用户参数注入                                        │ │
│  │  - 默认值填充                                         │ │
│  │  - 参数校验                                           │ │
│  └───────────────────────────────────────────────────────┘ │
│                            ↓                                │
│  ┌───────────────────────────────────────────────────────┐ │
│  │                   ID Generator                         │ │
│  │  - 全局唯一 ID 生成                                    │ │
│  │  - 前缀命名规范 (oe_<type>_<hex>)                      │ │
│  │  - Config Node 引用解析                                │ │
│  └───────────────────────────────────────────────────────┘ │
│                            ↓                                │
│  ┌───────────────────────────────────────────────────────┐ │
│  │                  Flow Assembler                        │ │
│  │  - Tab 封装                                           │ │
│  │  - 节点连接 (wires)                                   │ │
│  │  - 最佳实践装配（错误处理、状态反馈）                    │ │
│  │  - 版本标记注入                                        │ │
│  └───────────────────────────────────────────────────────┘ │
│                            ↓                                │
│  ┌───────────────────────────────────────────────────────┐ │
│  │                   Output Formatter                     │ │
│  │  - JSON 格式化                                        │ │
│  │  - 压缩/美化选项                                       │ │
│  │  - 文件下载生成                                        │ │
│  └───────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

### 4.2 核心模块职责

| 模块 | 职责 | 输入 | 输出 |
|-----|------|-----|------|
| Manifest Loader | 加载并验证 Manifest | 设备/场景标识 | Manifest 对象 |
| Parameter Injector | 用户参数注入与校验 | Manifest + 用户输入 | 参数化模版 |
| ID Generator | 生成唯一标识符 | 节点类型 | `oe_<type>_<hex>` |
| Flow Assembler | 组装完整 Flow | 参数化模版 | Flow 数组 |
| Output Formatter | 格式化输出 | Flow 数组 | JSON 字符串/文件 |

### 4.3 ID 生成策略

**命名规范**：

```
oe_<type>_<random>

示例：
- oe_tab_a1b2c3d4      (Tab)
- oe_mqbr_e5f6g7h8     (MQTT Broker Config)
- oe_mqin_i9j0k1l2     (MQTT In Node)
- oe_func_m3n4o5p6     (Function Node)
```

**类型缩写表**：

| 节点类型 | 缩写 |
|---------|-----|
| tab | tab |
| mqtt-broker | mqbr |
| mqtt in | mqin |
| mqtt out | mqou |
| function | func |
| switch | swit |
| change | chng |
| http request | http |
| ha-api | haap |
| catch | ctch |
| status | stat |
| comment | cmnt |
| subflow | subf |

**生成算法**：

```
generateId(type):
  prefix = TYPE_ABBREV[type] || type.slice(0,4)
  random = crypto.randomBytes(4).toString('hex')
  return `oe_${prefix}_${random}`
```

### 4.4 Config Node 处理策略

**场景一：新建配置（默认）**

用户不填写 `existing_*_id` 参数时，引擎自动生成完整的 Config Node：

```json
{
  "id": "oe_mqbr_a1b2c3d4",
  "type": "mqtt-broker",
  "name": "[OE] MQTT Broker",
  "broker": "192.168.1.100",
  "port": "1883",
  "z": "oe_tab_e5f6g7h8"
}
```

关键点：Config Node 的 `z` 字段指向 Tab ID，这样删除 Tab 时配置也一并删除。

**场景二：复用已有配置（高级）**

用户填写 `existing_mqtt_broker_id` 参数时，引擎跳过生成 Config Node，直接引用：

```json
{
  "id": "oe_mqin_i9j0k1l2",
  "type": "mqtt in",
  "broker": "user_provided_broker_id",  // 用户提供的已有配置 ID
  "topic": "lorawan/+/up",
  "z": "oe_tab_e5f6g7h8"
}
```

### 4.5 固定 Tab 机制

**设计目标**：实现幂等更新，避免 ID 冲突

**机制说明**：

1. 引擎生成的所有节点都在同一个 Tab 内
2. Tab ID 采用可预测的格式：`oe_tab_<scenario_hash>`
3. 重复导入时，Node-RED 会整体替换该 Tab

**Tab ID 生成**：

```
scenario_hash = md5(device + scenario + key_params).slice(0, 8)
tab_id = `oe_tab_${scenario_hash}`

示例：
  device: "seeed/t1000"
  scenario: "homeassistant"
  key_params: "192.168.1.100:1883"
  
  hash = md5("seeed/t1000_homeassistant_192.168.1.100:1883")
  tab_id = "oe_tab_7f3a2b1c"
```

**版本标记**：

每个生成的 Flow 包含一个 Comment 节点记录元信息：

```json
{
  "id": "oe_cmnt_version",
  "type": "comment",
  "z": "oe_tab_7f3a2b1c",
  "name": "⚙️ 引擎信息",
  "info": "Generated by Orchestration Engine\n\nVersion: 1.2.0\nManifest: seeed/t1000@2.1.0\nScenario: homeassistant\nTimestamp: 2024-01-15T14:30:22Z\nSupported Firmware: >=1.2.0\n\n如需更新，请重新生成并导入（会覆盖此 Tab）"
}
```

---

## 5. 用户界面设计

### 5.1 整体布局

```
┌─────────────────────────────────────────────────────────────┐
│  🔧 IoT Orchestration Engine                    [离线可用]  │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Step 1: 选择硬件                                    │   │
│  │  ┌─────────┐ ┌─────────┐ ┌─────────┐ ┌─────────┐   │   │
│  │  │ 📍      │ │ 🌡️      │ │ 💡      │ │ 📡      │   │   │
│  │  │ T1000-E │ │ SHT40   │ │ Relay   │ │ Gateway │   │   │
│  │  │ Seeed   │ │ Seeed   │ │ Generic │ │ ...     │   │   │
│  │  └─────────┘ └─────────┘ └─────────┘ └─────────┘   │   │
│  │  [更多硬件...]                                       │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Step 2: 选择场景                                    │   │
│  │  ○ 接入 Home Assistant                               │   │
│  │  ○ 存储到 InfluxDB                                   │   │
│  │  ○ Webhook 推送                                      │   │
│  │  ○ MQTT 转发                                         │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Step 3: 填写参数                                    │   │
│  │                                                       │   │
│  │  MQTT Broker *                                        │   │
│  │  ┌─────────────────────────────────────────────┐     │   │
│  │  │ 192.168.1.100                                │     │   │
│  │  └─────────────────────────────────────────────┘     │   │
│  │                                                       │   │
│  │  MQTT 端口                                            │   │
│  │  ┌─────────────────────────────────────────────┐     │   │
│  │  │ 1883                                         │     │   │
│  │  └─────────────────────────────────────────────┘     │   │
│  │                                                       │   │
│  │  订阅 Topic *                                         │   │
│  │  ┌─────────────────────────────────────────────┐     │   │
│  │  │ lorawan/+/up                                 │     │   │
│  │  └─────────────────────────────────────────────┘     │   │
│  │                                                       │   │
│  │  ▶ 高级选项                                           │   │
│  │    复用已有 MQTT Broker ID: [_______________]        │   │
│  │    💡 在 Node-RED 中查看已有配置的 ID                 │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │  Step 4: 生成 & 导出                                  │   │
│  │                                                       │   │
│  │  [🔄 生成预览]                                        │   │
│  │                                                       │   │
│  │  ┌─────────────────────────────────────────────┐     │   │
│  │  │ {                                            │     │   │
│  │  │   "id": "oe_tab_7f3a2b1c",                  │     │   │
│  │  │   "type": "tab",                            │     │   │
│  │  │   "label": "T1000 → HA",                    │     │   │
│  │  │   ...                                       │     │   │
│  │  └─────────────────────────────────────────────┘     │   │
│  │                                                       │   │
│  │  [📋 复制到剪贴板]  [💾 下载 .json 文件]              │   │
│  │                                                       │   │
│  │  ──────────────────────────────────────────────       │   │
│  │  📖 导入指南:                                         │   │
│  │  1. Node-RED 菜单 → Import → Clipboard               │   │
│  │  2. 粘贴 JSON → 选择 "new flow"                       │   │
│  │  3. 点击 Deploy                                       │   │
│  │                                                       │   │
│  │  ⚠️ 首次使用需安装:                                   │   │
│  │  node-red-contrib-home-assistant-websocket           │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

### 5.2 交互细节

**硬件选择**：

- 卡片式展示，支持搜索和筛选
- 显示厂商、型号、简介
- 选中后高亮，自动进入下一步

**场景选择**：

- 根据选中的硬件动态显示可用场景
- 显示场景描述和所需依赖

**参数表单**：

- 根据 Manifest 动态生成
- 必填项标注星号
- 实时校验，错误提示
- 高级选项折叠显示

**JSON 预览**：

- 语法高亮
- 可展开/折叠
- 显示生成的节点数量

**导出操作**：

- 复制按钮：复制到剪贴板，显示成功提示
- 下载按钮：生成 `<device>-<scenario>-<timestamp>.json` 文件
- 导入指南：步骤说明 + 依赖提示

---

## 6. 内部贡献工作流

### 6.1 贡献流程

```
┌─────────────────────────────────────────────────────────────┐
│                    Manifest 贡献流程                         │
│                                                             │
│  ┌─────────┐    ┌─────────┐    ┌─────────┐    ┌─────────┐  │
│  │ 1.开发   │ → │ 2.测试   │ → │ 3.审核   │ → │ 4.发布   │  │
│  └─────────┘    └─────────┘    └─────────┘    └─────────┘  │
│       ↓              ↓              ↓              ↓        │
│   创建分支       本地引擎       PR Review      合并主分支    │
│   编写 Manifest   导入测试       Schema 校验   版本发布      │
│   编写 Decoder   Node-RED 验证   代码审查      更新 CHANGELOG │
└─────────────────────────────────────────────────────────────┘
```

### 6.2 开发规范

**分支命名**：

```
manifest/<vendor>/<device>      # 新设备
manifest/<vendor>/<device>-<scenario>  # 新场景
fix/manifest/<device>-<issue>   # Bug 修复
```

**提交信息**：

```
feat(manifest): add seeed/t1000 device support
fix(decoder): handle t1000 v2.1 firmware payload
docs(manifest): update sht40 output schema
```

**Manifest 校验清单**：

- [ ] YAML 语法正确
- [ ] Schema 符合规范
- [ ] Decoder 所有版本测试通过
- [ ] 输出 Schema 向后兼容
- [ ] 场景模版可正常生成
- [ ] 生成的 Flow 可导入 Node-RED
- [ ] 依赖的 Palette 已声明

### 6.3 本地测试方法

```bash
# 1. 启动本地引擎（开发模式）
npm run dev

# 2. 引擎会自动加载 manifests/ 目录

# 3. 在 UI 中选择新设备/场景，生成 JSON

# 4. 导入本地 Node-RED 测试

# 5. 运行 Manifest 校验
npm run validate-manifest manifests/vendors/seeed/t1000/
```

---

## 7. 技术选型

### 7.1 前端技术栈

| 层级 | 选型 | 理由 |
|-----|------|------|
| 框架 | React + TypeScript | 类型安全，生态成熟 |
| 状态管理 | Zustand | 轻量，适合中等复杂度 |
| UI 组件 | Shadcn/ui | 可定制，无运行时依赖 |
| 表单 | React Hook Form + Zod | 动态表单 + Schema 校验 |
| 样式 | Tailwind CSS | 原子化，打包体积小 |
| 构建 | Vite | 快速，支持离线 PWA |
| YAML 解析 | js-yaml | 纯前端解析 Manifest |

### 7.2 离线支持方案

```
┌─────────────────────────────────────────────────────────────┐
│                       PWA 架构                               │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                   Service Worker                      │   │
│  │  - 缓存静态资源（HTML/JS/CSS）                         │   │
│  │  - 缓存 Manifest 文件                                 │   │
│  │  - 离线优先策略                                       │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                   IndexedDB                           │   │
│  │  - 存储用户配置历史                                    │   │
│  │  - 存储自定义 Manifest（如有）                         │   │
│  └─────────────────────────────────────────────────────┘   │
│                                                             │
│  ┌─────────────────────────────────────────────────────┐   │
│  │                   Manifest Bundle                     │   │
│  │  - 构建时打包所有 Manifest 到 JS                       │   │
│  │  - 或：首次加载后缓存到 IndexedDB                      │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

**构建配置**：

```javascript
// vite.config.js
import { VitePWA } from 'vite-plugin-pwa'

export default {
  plugins: [
    VitePWA({
      registerType: 'autoUpdate',
      workbox: {
        globPatterns: ['**/*.{js,css,html,yaml,json}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/api\.example\.com\/manifests/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'manifests-cache',
              expiration: { maxAgeSeconds: 60 * 60 * 24 * 7 } // 7 days
            }
          }
        ]
      }
    })
  ]
}
```

### 7.3 部署方案

**方案 A：纯静态部署（推荐）**

```
┌─────────────────────────────────────────────────────────────┐
│                    静态文件托管                              │
│                                                             │
│  选项：                                                      │
│  - GitHub Pages（公开）                                      │
│  - Cloudflare Pages（公开/私有）                             │
│  - 内部 Nginx（私有）                                        │
│  - USB 便携版（完全离线）                                    │
│                                                             │
│  构建产物：                                                  │
│  dist/                                                      │
│  ├── index.html                                             │
│  ├── assets/                                                │
│  │   ├── index-[hash].js       # 引擎核心                   │
│  │   ├── manifests-[hash].js   # 打包的 Manifest            │
│  │   └── index-[hash].css                                   │
│  └── sw.js                     # Service Worker             │
└─────────────────────────────────────────────────────────────┘
```

**方案 B：便携式部署**

```bash
# 生成单文件 HTML（所有资源内联）
npm run build:portable

# 产物
dist/
└── orchestration-engine.html   # 单文件，可直接用浏览器打开
```

---

## 8. 项目路线图

### Phase 1: MVP（4 周）

**目标**：验证核心流程，支持 1-2 个设备的链路层交付

| 周次 | 任务 |
|-----|------|
| Week 1 | 引擎核心：Manifest Loader + Parameter Injector + ID Generator |
| Week 2 | 引擎核心：Flow Assembler + Output Formatter |
| Week 3 | Web UI：硬件选择 + 参数表单 + JSON 导出 |
| Week 4 | 集成测试 + 文档 + 内部试用 |

**MVP 范围**：

- 设备：T1000-E
- 场景：Home Assistant、InfluxDB
- 交付层级：链路层
- 导出方式：复制/下载

### Phase 2: 扩展（4 周）

**目标**：覆盖更多设备，支持原子层和系统层

| 周次 | 任务 |
|-----|------|
| Week 5-6 | 扩展设备 Manifest（SHT40、继电器、网关等） |
| Week 7 | 原子层支持：Subflow 生成与导出 |
| Week 8 | 系统层支持：多 Tab 编排、Dashboard 模版 |

### Phase 3: 生产化（4 周）

**目标**：离线支持、贡献工作流、文档完善

| 周次 | 任务 |
|-----|------|
| Week 9-10 | PWA 离线支持 + 便携版构建 |
| Week 11 | 贡献工作流：Manifest 校验工具 + CI/CD |
| Week 12 | 文档站点 + 内部培训 |

---

## 9. 附录

### 9.1 术语表

| 术语 | 定义 |
|-----|------|
| Manifest | 描述设备或场景的元数据文件，包含 Decoder、参数定义、模版等 |
| Decoder | 将原始 Payload（如 LoRa 字节流）解码为结构化数据的逻辑 |
| Scenario | 预定义的业务场景，如"接入 Home Assistant" |
| Flow | Node-RED 的流程定义，本质是 JSON 数组 |
| Subflow | Node-RED 的子流程，可作为黑盒复用的逻辑单元 |
| Config Node | Node-RED 的配置节点，如 MQTT Broker 配置，可被多个节点引用 |
| Tab | Node-RED 的画布/页签，一个 Flow 可包含多个 Tab |
| OE | Orchestration Engine，本引擎的缩写 |

### 9.2 Node-RED JSON 结构参考

```json
[
  {
    "id": "flow_tab_id",
    "type": "tab",
    "label": "Tab Name",
    "disabled": false,
    "info": "Tab description"
  },
  {
    "id": "mqtt_broker_config_id",
    "type": "mqtt-broker",
    "name": "My Broker",
    "broker": "192.168.1.100",
    "port": "1883",
    "clientid": "",
    "autoConnect": true,
    "usetls": false,
    "protocolVersion": "4",
    "keepalive": "60",
    "cleansession": true,
    "z": "flow_tab_id"
  },
  {
    "id": "mqtt_in_node_id",
    "type": "mqtt in",
    "z": "flow_tab_id",
    "name": "LoRa Uplink",
    "topic": "lorawan/+/up",
    "qos": "0",
    "datatype": "json",
    "broker": "mqtt_broker_config_id",
    "x": 150,
    "y": 100,
    "wires": [["next_node_id"]]
  },
  {
    "id": "function_node_id",
    "type": "function",
    "z": "flow_tab_id",
    "name": "Decoder",
    "func": "// Decode logic here\nreturn msg;",
    "outputs": 1,
    "x": 350,
    "y": 100,
    "wires": [["output_node_id"]]
  }
]
```

### 9.3 引擎输出示例

**输入配置**：

```yaml
device: seeed/t1000
scenario: homeassistant
params:
  mqtt_broker: "192.168.1.100"
  mqtt_port: 1883
  mqtt_topic: "lorawan/+/up"
  ha_url: "http://homeassistant.local:8123"
  ha_token: "eyJ0eXAi..."
  device_name: "车载追踪器"
```

**输出 Flow**：

```json
[
  {
    "id": "oe_tab_7f3a2b1c",
    "type": "tab",
    "label": "车载追踪器 → HA",
    "info": "Generated by OE v1.0.0\nManifest: seeed/t1000@1.0.0"
  },
  {
    "id": "oe_cmnt_a1b2c3d4",
    "type": "comment",
    "z": "oe_tab_7f3a2b1c",
    "name": "⚙️ 引擎信息",
    "info": "Version: 1.0.0\nTimestamp: 2024-01-15T14:30:22Z\n..."
  },
  {
    "id": "oe_mqbr_e5f6g7h8",
    "type": "mqtt-broker",
    "z": "oe_tab_7f3a2b1c",
    "name": "[OE] MQTT Broker",
    "broker": "192.168.1.100",
    "port": "1883"
  },
  {
    "id": "oe_mqin_i9j0k1l2",
    "type": "mqtt in",
    "z": "oe_tab_7f3a2b1c",
    "name": "LoRa Uplink",
    "topic": "lorawan/+/up",
    "broker": "oe_mqbr_e5f6g7h8",
    "x": 150,
    "y": 100,
    "wires": [["oe_subf_m3n4o5p6"]]
  }
]
```

---

## 文档信息

| 项目 | 内容 |
|-----|------|
| 文档版本 | v1.0 |
| 创建日期 | 2024-01-15 |
| 作者 | Spencer & Claude |
| 状态 | 初稿 |

---

*End of Document*
