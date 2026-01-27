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
    <p style="font-size: 0.8rem; color: #888; margin-bottom: 20px;">
      选择组件，AI 实时生成 ESPHome YAML
    </p>

    <div class="form-group">
      <label>设备基础</label>
      <select :value="selectedBase" @change="e => selectBase(BASE_TEMPLATES.find(b => b.id === (e.target as HTMLSelectElement).value)!)">
        <option v-for="base in BASE_TEMPLATES" :key="base.id" :value="base.id">
          {{ base.name }}
        </option>
      </select>
    </div>

    <div class="form-group">
      <label>全局配置</label>
      <input 
        :value="globalParams.device_name" 
        @input="e => updateGlobalParam('device_name', (e.target as HTMLInputElement).value)"
        placeholder="设备 ID" 
      />
      <input 
        :value="globalParams.friendly_name" 
        @input="e => updateGlobalParam('friendly_name', (e.target as HTMLInputElement).value)"
        placeholder="显示名称" 
        style="margin-top: 8px;" 
      />
      <input 
        :value="globalParams.wifi_ssid" 
        @input="e => updateGlobalParam('wifi_ssid', (e.target as HTMLInputElement).value)"
        placeholder="WiFi 名称" 
        style="margin-top: 8px;" 
      />
      <input 
        :value="globalParams.wifi_password" 
        @input="e => updateGlobalParam('wifi_password', (e.target as HTMLInputElement).value)"
        placeholder="WiFi 密码" 
        type="password" 
        style="margin-top: 8px;" 
      />
    </div>

    <div class="form-group">
      <label>传感器库</label>
      <div 
        v-for="sensor in SENSOR_TEMPLATES" 
        :key="sensor.id"
        class="component-card"
        @click="toggleComponent(sensor)"
        :style="{ borderColor: isSelected(sensor.id) ? '#4CAF50' : '#444' }"
      >
        <h4>{{ sensor.name }}</h4>
        <div v-if="isSelected(sensor.id) && sensor.parameters">
          <div v-for="param in sensor.parameters" :key="param.id" style="margin-top: 5px;">
            <label style="font-size: 0.7rem;">{{ param.label }}</label>
            <input 
              :value="componentParams[sensor.id]?.[param.id] ?? param.default" 
              @input="e => updateComponentParam(sensor.id, param.id, (e.target as HTMLInputElement).value)"
              :type="param.type === 'number' ? 'number' : 'text'"
              @click.stop
            />
          </div>
        </div>
      </div>
    </div>

    <div class="form-group">
      <label>执行器库</label>
      <div 
        v-for="act in ACTUATOR_TEMPLATES" 
        :key="act.id"
        class="component-card"
        @click="toggleComponent(act)"
        :style="{ borderColor: isSelected(act.id) ? '#4CAF50' : '#444' }"
      >
        <h4>{{ act.name }}</h4>
        <div v-if="isSelected(act.id) && act.parameters">
          <div v-for="param in act.parameters" :key="param.id" style="margin-top: 5px;">
            <label style="font-size: 0.7rem;">{{ param.label }}</label>
            <input 
              :value="componentParams[act.id]?.[param.id] ?? param.default" 
              @input="e => updateComponentParam(act.id, param.id, (e.target as HTMLInputElement).value)"
              :type="param.type === 'number' ? 'number' : 'text'"
              @click.stop
            />
          </div>
        </div>
      </div>
    </div>

    <div class="form-group">
      <label>工业/RS485库</label>
      <div 
        v-for="ind in INDUSTRIAL_TEMPLATES" 
        :key="ind.id"
        class="component-card"
        @click="toggleComponent(ind)"
        :style="{ borderColor: isSelected(ind.id) ? '#4CAF50' : '#444' }"
      >
        <h4>{{ ind.name }}</h4>
        <div v-if="isSelected(ind.id) && ind.parameters">
          <div v-for="param in ind.parameters" :key="param.id" style="margin-top: 5px;">
            <label style="font-size: 0.7rem;">{{ param.label }}</label>
            <input 
              :value="componentParams[ind.id]?.[param.id] ?? param.default" 
              @input="e => updateComponentParam(ind.id, param.id, (e.target as HTMLInputElement).value)"
              :type="param.type === 'number' ? 'number' : 'text'"
              @click.stop
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
