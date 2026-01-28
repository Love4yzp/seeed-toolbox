<script setup lang="ts">
import { useStore } from '@nanostores/vue';
import { watch, onUnmounted, ref, onMounted, nextTick } from 'vue';
import { compile } from '../../../lib/orchestration/compiler';
import { $compileOutput, $manifestData, $params, $selectedScenario } from '../stores/orchestrationStore';

const params = useStore($params);
const scenario = useStore($selectedScenario);
const compileOutput = useStore($compileOutput);
const manifestData = useStore($manifestData);

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
const copySuccess = ref(false);
const viewMode = ref<'visual' | 'json'>('visual');
const rendererContainer = ref<HTMLElement | null>(null);

// Dynamically import FlowRenderer (client-side only)
async function getFlowRenderer() {
  const module = await import('@flowfuse/flow-renderer');
  return module.default;
}

async function renderVisual() {
  if (!compileOutput.value?.success) return;
  
  await nextTick();
  await new Promise(resolve => setTimeout(resolve, 100));
  
  const container = rendererContainer.value;
  if (!container) return;
  
  try {
    const FlowRenderer = await getFlowRenderer();
    
    container.innerHTML = '';
    
    // Filter out config nodes (they have no x/y coordinates and break rendering)
    const visualNodes = compileOutput.value.flow.filter(node => 
      node.type === 'tab' || (node.x !== undefined && node.y !== undefined)
    );
    
    const renderer = new FlowRenderer();
    
    renderer.renderFlows(
      visualNodes,
      {
        container: container,
        gridLines: true,
        zoom: true,
        autoZoom: true,
        autoScroll: true,
        labels: true,
        images: true,
        linkLines: true
      }
    );
  } catch (error) {
    console.error('Failed to render flow visualization:', error);
  }
}

// Watch for flow changes and re-render
watch([params, scenario], () => {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    // Get template from manifestData.templates
    const templateId = scenario.value?.templateId;
    const template = manifestData.value?.templates?.[templateId];
    
    if (scenario.value && template && Object.keys(params.value || {}).length > 0) {
      $compileOutput.set(compile(scenario.value, template, params.value));
    }
  }, 250);
}, { deep: true });

// Re-render when compile output changes or view mode changes
watch([compileOutput, viewMode], async () => {
  if (viewMode.value === 'visual' && compileOutput.value?.success) {
    await nextTick();
    renderVisual();
  }
}, { immediate: true });

onMounted(() => {
  if (viewMode.value === 'visual' && compileOutput.value?.success) {
    renderVisual();
  }
});

onUnmounted(() => {
  if (debounceTimer) clearTimeout(debounceTimer);
});

function copyToClipboard() {
  const output = $compileOutput.get();
  if (output?.success) {
    navigator.clipboard.writeText(JSON.stringify(output.flow, null, 2));
    copySuccess.value = true;
    setTimeout(() => {
      copySuccess.value = false;
    }, 2000);
  }
}

function downloadJson() {
  const output = $compileOutput.get();
  if (output?.success) {
    const blob = new Blob([JSON.stringify(output.flow, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'nodered-flow.json';
    a.click();
    URL.revokeObjectURL(url);
  }
}
</script>

<template>
  <div class="flow-preview-container">
    <!-- Empty state -->
    <div v-if="compileOutput === null" class="empty-state">
      <div class="empty-icon">🔌</div>
      <p>请选择设备和场景</p>
      <p class="empty-hint">配置完成后将自动生成 Node-RED 流程</p>
    </div>

    <!-- Error state -->
    <div v-else-if="!compileOutput.success" class="error-block">
      <h3 class="error-title">⚠️ 编译失败: {{ compileOutput.stage }}</h3>
      <ul class="error-list">
        <li v-for="(err, i) in compileOutput.errors" :key="i" class="error-item">
          <span v-if="err.field" class="error-field">{{ err.field }}:</span>
          <span class="error-message">{{ err.message }}</span>
        </li>
      </ul>
    </div>

    <!-- Success state -->
    <div v-else class="success-block">
      <div class="preview-header">
        <div class="stats">
          <span class="stat-item">
            <span class="stat-icon">📦</span>
            节点数量: {{ compileOutput.nodeCount }}
          </span>
        </div>
        
        <!-- View mode toggle -->
        <div class="view-toggle">
          <button 
            class="toggle-btn" 
            :class="{ active: viewMode === 'visual' }"
            @click="viewMode = 'visual'"
          >
            🎨 可视化
          </button>
          <button 
            class="toggle-btn" 
            :class="{ active: viewMode === 'json' }"
            @click="viewMode = 'json'"
          >
            📄 JSON
          </button>
        </div>
        
        <div class="button-group">
          <button 
            class="btn-copy" 
            @click="copyToClipboard"
            :class="{ 'success': copySuccess }"
          >
            {{ copySuccess ? '✓ 已复制' : '📋 复制' }}
          </button>
          <button class="btn-download" @click="downloadJson">
            📥 下载
          </button>
        </div>
      </div>
      
      <!-- Visual preview -->
      <div v-show="viewMode === 'visual'" class="visual-preview-wrapper">
        <div ref="rendererContainer" class="flow-renderer-canvas"></div>
        <div class="visual-hint">
          <span>💡 滚轮 + Ctrl/⌘ 缩放 | 拖拽平移</span>
        </div>
      </div>
      
      <!-- JSON preview -->
      <pre v-show="viewMode === 'json'" class="json-preview"><code>{{ JSON.stringify(compileOutput.flow, null, 2) }}</code></pre>
    </div>
  </div>
</template>

<style scoped>
.flow-preview-container {
  display: flex;
  flex-direction: column;
  height: 100%;
  background-color: var(--color-bg-secondary, #2a2a2a);
  border-radius: 8px;
  overflow: hidden;
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  color: var(--color-text-secondary, #888);
  text-align: center;
  padding: 40px;
}

.empty-icon {
  font-size: 3rem;
  margin-bottom: 16px;
  opacity: 0.6;
}

.empty-state p {
  margin: 0;
  font-size: 0.95rem;
}

.empty-hint {
  margin-top: 8px !important;
  font-size: 0.85rem !important;
  opacity: 0.7;
}

.error-block {
  display: flex;
  flex-direction: column;
  padding: 20px;
  background-color: rgba(255, 107, 107, 0.1);
  border-left: 4px solid #ff6b6b;
  flex: 1;
  overflow-y: auto;
}

.error-title {
  margin: 0 0 12px 0;
  color: #ff6b6b;
  font-size: 0.95rem;
  font-weight: 600;
}

.error-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.error-item {
  margin-bottom: 8px;
  color: var(--color-text-primary, #d4d4d4);
  font-size: 0.9rem;
  line-height: 1.4;
}

.error-field {
  color: #ff9999;
  font-weight: 500;
  margin-right: 4px;
}

.error-message {
  color: var(--color-text-primary, #d4d4d4);
}

.success-block {
  display: flex;
  flex-direction: column;
  flex: 1;
  overflow: hidden;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background-color: var(--color-bg-primary, #1e1e1e);
  border-bottom: 1px solid var(--color-border, #333);
  gap: 12px;
  flex-wrap: wrap;
}

.stats {
  display: flex;
  gap: 16px;
  align-items: center;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 6px;
  color: var(--color-text-secondary, #888);
  font-size: 0.85rem;
  font-weight: 500;
}

.stat-icon {
  font-size: 1rem;
}

.view-toggle {
  display: flex;
  background-color: var(--color-bg-tertiary, #333);
  border-radius: 6px;
  padding: 2px;
}

.toggle-btn {
  padding: 6px 12px;
  background: transparent;
  border: none;
  color: var(--color-text-secondary, #888);
  font-size: 0.8rem;
  font-weight: 500;
  cursor: pointer;
  border-radius: 4px;
  transition: all 0.2s ease;
}

.toggle-btn:hover {
  color: var(--color-text-primary, #d4d4d4);
}

.toggle-btn.active {
  background-color: var(--color-button-primary, #4CAF50);
  color: white;
}

.button-group {
  display: flex;
  gap: 8px;
}

.btn-copy,
.btn-download {
  padding: 6px 12px;
  background-color: var(--color-input-bg, #333);
  border: 1px solid var(--color-border, #444);
  color: var(--color-text-primary, #d4d4d4);
  border-radius: 4px;
  cursor: pointer;
  font-size: 0.85rem;
  font-weight: 500;
  transition: all 0.2s ease;
}

.btn-copy:hover,
.btn-download:hover {
  background-color: var(--color-border, #444);
  border-color: var(--color-text-secondary, #888);
}

.btn-copy.success {
  background-color: #4caf50;
  border-color: #4caf50;
  color: white;
}

/* Visual preview styles */
.visual-preview-wrapper {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  position: relative;
}

.flow-renderer-canvas {
  flex: 1;
  min-height: 400px;
  background-color: #fff;
  border-radius: 0 0 8px 8px;
}

.visual-hint {
  position: absolute;
  bottom: 12px;
  left: 50%;
  transform: translateX(-50%);
  background-color: rgba(0, 0, 0, 0.7);
  color: #fff;
  padding: 6px 12px;
  border-radius: 4px;
  font-size: 0.75rem;
  opacity: 0.8;
  pointer-events: none;
}

/* JSON preview styles */
.json-preview {
  flex: 1;
  margin: 0;
  padding: 16px;
  background-color: var(--color-bg-primary, #1e1e1e);
  color: #d4d4d4;
  font-family: 'Courier New', Courier, monospace;
  font-size: 0.85rem;
  line-height: 1.5;
  overflow: auto;
  white-space: pre;
  word-break: break-word;
  word-wrap: break-word;
}

.json-preview code {
  background: none;
  padding: 0;
  border-radius: 0;
  color: inherit;
}

/* Responsive adjustments */
@media (max-width: 768px) {
  .preview-header {
    flex-direction: column;
    align-items: stretch;
  }
  
  .view-toggle {
    order: -1;
    align-self: center;
  }
  
  .button-group {
    justify-content: center;
  }
}
</style>
