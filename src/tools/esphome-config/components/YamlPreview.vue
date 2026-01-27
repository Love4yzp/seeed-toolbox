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
    <div style="padding: 10px; background: #333; color: #888; font-size: 0.8rem; border-bottom: 1px solid #444;">
      实时预览：{{ globalParams.device_name }}.yaml
    </div>
    <pre style="padding: 20px; margin: 0; color: #d4d4d4; font-family: monospace; overflow: auto; height: calc(100% - 40px);">{{ generatedYaml }}</pre>
    <button class="btn-primary" @click="downloadYaml">
      📥 下载 YAML 配置文件
    </button>
  </div>
</template>
