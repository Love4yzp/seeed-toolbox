<script setup lang="ts">
import { useStore } from '@nanostores/vue';
import { watch, onUnmounted, ref } from 'vue';
import { $params, $selectedScenario, $compileOutput, $manifestData } from '../stores/orchestrationStore';
import { compile } from '../../../lib/orchestration/compiler';

const params = useStore($params);
const scenario = useStore($selectedScenario);
const compileOutput = useStore($compileOutput);
const manifestData = useStore($manifestData);

let debounceTimer: ReturnType<typeof setTimeout> | null = null;
const copySuccess = ref(false);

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

onUnmounted(() => {
  if (debounceTimer) clearTimeout(debounceTimer);
});

function copyToClipboard() {
  const output = $compileOutput.get();
  if (output && output.success) {
    navigator.clipboard.writeText(JSON.stringify(output.flow, null, 2));
    copySuccess.value = true;
    setTimeout(() => {
      copySuccess.value = false;
    }, 2000);
  }
}

function downloadJson() {
  const output = $compileOutput.get();
  if (output && output.success) {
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
      <p>请选择设备和场景</p>
    </div>

    <!-- Error state -->
    <div v-else-if="!compileOutput.success" class="error-block">
      <h3 class="error-title">编译失败: {{ compileOutput.stage }}</h3>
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
          <span class="stat-item">节点数量: {{ compileOutput.nodeCount }}</span>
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
      <pre class="json-preview"><code>{{ JSON.stringify(compileOutput.flow, null, 2) }}</code></pre>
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
  align-items: center;
  justify-content: center;
  flex: 1;
  color: var(--color-text-secondary, #888);
  font-size: 0.95rem;
  text-align: center;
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
}

.stats {
  display: flex;
  gap: 16px;
  align-items: center;
  flex: 1;
}

.stat-item {
  color: var(--color-text-secondary, #888);
  font-size: 0.85rem;
  font-weight: 500;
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

/* JSON syntax highlighting */
:deep(.json-number) {
  color: #4ec9b0;
}

:deep(.json-string) {
  color: #ce9178;
}

:deep(.json-boolean) {
  color: #569cd6;
}

:deep(.json-null) {
  color: #569cd6;
}

:deep(.json-key) {
  color: #9cdcfe;
}
</style>
