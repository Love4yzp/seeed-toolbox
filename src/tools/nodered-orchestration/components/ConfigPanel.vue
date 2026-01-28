<script setup lang="ts">
import { useStore } from '@nanostores/vue';
import { onMounted, watch, computed } from 'vue';
import {
  $manifestData,
  $selectedDevice,
  $selectedScenario,
  $params,
} from '../stores/orchestrationStore';
import type { DeviceManifest, ScenarioManifest, Parameter } from '../../../lib/orchestration/types';

interface Props {
  manifestData: {
    devices: DeviceManifest[];
    scenarios: ScenarioManifest[];
    templates: Record<string, string>;
  };
}

const props = defineProps<Props>();

// Nanostores
const manifestData = useStore($manifestData);
const selectedDevice = useStore($selectedDevice);
const selectedScenario = useStore($selectedScenario);
const params = useStore($params);

// Computed filtered scenarios based on selected device
const availableScenarios = computed(() => {
  if (!selectedDevice.value) return [];
  return manifestData.value.scenarios.filter(
    (s) => s.deviceId === selectedDevice.value?.id
  );
});

// Initialize manifestData in store
onMounted(() => {
  $manifestData.set(props.manifestData);
});

// Handle device selection
function handleDeviceSelect(device: DeviceManifest | null) {
  $selectedDevice.set(device);
  // Clear scenario and params when device changes
  $selectedScenario.set(null);
  $params.set({});
}

// Handle scenario selection
function handleScenarioSelect(scenario: ScenarioManifest | null) {
  $selectedScenario.set(scenario);
  
  if (!scenario) {
    $params.set({});
    return;
  }
  
  // Initialize params with default values from scenario parameters
  const defaults: Record<string, unknown> = {};
  for (const param of scenario.parameters) {
    if (param.default !== undefined) {
      defaults[param.name] = param.default;
    }
  }
  $params.set(defaults);
}

function handleParamInput(
  paramName: string,
  value: string,
  paramType: 'string' | 'number' | 'password' | 'select'
) {
  const current = $params.get();
  
  if (paramType === 'number' && value === '') {
    const { [paramName]: _, ...rest } = current;
    $params.set(rest);
  } else {
    $params.set({ ...current, [paramName]: value });
  }
}

// Get input type for parameter
function getInputType(param: Parameter): string {
  if (param.type === 'password') return 'password';
  if (param.type === 'number') return 'number';
  if (param.type === 'select') return 'select';
  return 'text';
}

// Get current parameter value
function getParamValue(param: Parameter): string | number {
  const current = params.value[param.name];
  
  if (current === undefined) {
    return param.default ?? '';
  }
  
  return current;
}

// Check if parameter is required
function isRequired(param: Parameter): boolean {
  return param.required ?? false;
}
</script>

<template>
  <div class="config-panel">
    <h2>📋 流程配置</h2>
    <p class="description">选择设备和场景，配置参数</p>

    <!-- Device Selection -->
    <div class="form-section">
      <label class="section-label">选择设备</label>
      
      <div v-if="manifestData.devices.length === 0" class="empty-state">
        <p>暂无可用设备</p>
      </div>
      
      <select 
        v-else
        :value="selectedDevice?.id ?? ''"
        @change="e => {
          const deviceId = (e.target as HTMLSelectElement).value;
          const device = manifestData.devices.find(d => d.id === deviceId) || null;
          handleDeviceSelect(device);
        }"
        class="device-select"
      >
        <option value="">-- 选择设备 --</option>
        <option 
          v-for="device in manifestData.devices" 
          :key="device.id"
          :value="device.id"
        >
          {{ device.icon }} {{ device.name }}
        </option>
      </select>

      <p v-if="selectedDevice" class="device-description">
        {{ selectedDevice.description }}
      </p>
    </div>

    <!-- Scenario Selection -->
    <div v-if="selectedDevice" class="form-section">
      <label class="section-label">选择场景</label>
      
      <div v-if="availableScenarios.length === 0" class="empty-state">
        <p>该设备暂无可用场景</p>
      </div>
      
      <select 
        v-else
        :value="selectedScenario?.id ?? ''"
        @change="e => {
          const scenarioId = (e.target as HTMLSelectElement).value;
          const scenario = availableScenarios.find(s => s.id === scenarioId) || null;
          handleScenarioSelect(scenario);
        }"
        class="scenario-select"
      >
        <option value="">-- 选择场景 --</option>
        <option 
          v-for="scenario in availableScenarios" 
          :key="scenario.id"
          :value="scenario.id"
        >
          {{ scenario.name }}
        </option>
      </select>

      <p v-if="selectedScenario" class="scenario-description">
        {{ selectedScenario.description }}
      </p>
    </div>

    <!-- Parameter Form -->
    <div v-if="selectedScenario" class="form-section">
      <label class="section-label">参数配置</label>
      
      <div v-if="selectedScenario.parameters.length === 0" class="empty-state">
        <p>此场景无需配置参数</p>
      </div>
      
      <div v-else class="parameters-form">
        <div 
          v-for="param in selectedScenario.parameters" 
          :key="param.name"
          class="param-group"
        >
          <label class="param-label">
            {{ param.label }}
            <span v-if="isRequired(param)" class="required">*</span>
          </label>
          
          <!-- Select dropdown for enum parameters -->
          <select
            v-if="param.type === 'select' && param.options"
            :value="getParamValue(param)"
            @change="e => handleParamInput(param.name, (e.target as HTMLSelectElement).value, param.type)"
            class="param-select"
          >
            <option value="" disabled>{{ param.placeholder || '请选择...' }}</option>
            <option 
              v-for="opt in param.options" 
              :key="opt.value"
              :value="opt.value"
            >
              {{ opt.label }}
            </option>
          </select>
          
          <!-- Regular input for other types -->
          <input
            v-else
            :type="getInputType(param)"
            :value="getParamValue(param)"
            :placeholder="param.placeholder ?? ''"
            @input="e => handleParamInput(param.name, (e.target as HTMLInputElement).value, param.type)"
            class="param-input"
          />
          
          <p v-if="param.validation" class="param-hint">
            <span v-if="param.validation.pattern">格式: {{ param.validation.pattern }}</span>
            <span v-if="param.validation.min && param.validation.max">
              范围: {{ param.validation.min }} - {{ param.validation.max }}
            </span>
          </p>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.config-panel {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 20px;
  background-color: var(--color-bg-primary, #1e1e1e);
  border-radius: 8px;
  color: var(--color-text-primary, rgba(255, 255, 255, 0.87));
}

h2 {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 600;
}

.description {
  margin: 0;
  font-size: 0.9rem;
  color: var(--color-text-secondary, #aaa);
}

.form-section {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.section-label {
  font-size: 0.95rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--color-text-primary, rgba(255, 255, 255, 0.87));
}

.device-select,
.scenario-select {
  padding: 10px 12px;
  background-color: var(--color-input-bg, #333);
  border: 1px solid var(--color-border, #333);
  border-radius: 6px;
  color: var(--color-text-primary, rgba(255, 255, 255, 0.87));
  font-size: 0.95rem;
  transition: border-color 0.2s;
  cursor: pointer;
}

.device-select:hover,
.scenario-select:hover {
  border-color: var(--color-border-secondary, #444);
}

.device-select:focus,
.scenario-select:focus {
  outline: none;
  border-color: var(--color-button-primary, #4CAF50);
  box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.1);
}

.device-description,
.scenario-description {
  margin: 0;
  font-size: 0.85rem;
  color: var(--color-text-secondary, #aaa);
  font-style: italic;
}

.empty-state {
  padding: 16px;
  background-color: var(--color-bg-tertiary, #2a2a2a);
  border-radius: 6px;
  border-left: 3px solid var(--color-border-secondary, #444);
}

.empty-state p {
  margin: 0;
  font-size: 0.9rem;
  color: var(--color-text-secondary, #aaa);
}

.parameters-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 12px;
  background-color: var(--color-bg-secondary, #1a1a1a);
  border-radius: 6px;
  border: 1px solid var(--color-border, #333);
}

.param-group {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.param-label {
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--color-text-primary, rgba(255, 255, 255, 0.87));
}

.required {
  color: #ff6b6b;
  margin-left: 4px;
}

.param-input {
  padding: 8px 10px;
  background-color: var(--color-input-bg, #333);
  border: 1px solid var(--color-border, #333);
  border-radius: 4px;
  color: var(--color-text-primary, rgba(255, 255, 255, 0.87));
  font-size: 0.9rem;
  transition: border-color 0.2s;
}

.param-input:hover {
  border-color: var(--color-border-secondary, #444);
}

.param-input:focus {
  outline: none;
  border-color: var(--color-button-primary, #4CAF50);
  box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.1);
}

.param-input::placeholder {
  color: rgba(255, 255, 255, 0.4);
}

.param-select {
  padding: 8px 10px;
  background-color: var(--color-input-bg, #333);
  border: 1px solid var(--color-border, #333);
  border-radius: 4px;
  color: var(--color-text-primary, rgba(255, 255, 255, 0.87));
  font-size: 0.9rem;
  transition: border-color 0.2s;
  cursor: pointer;
}

.param-select:hover {
  border-color: var(--color-border-secondary, #444);
}

.param-select:focus {
  outline: none;
  border-color: var(--color-button-primary, #4CAF50);
  box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.1);
}

.param-hint {
  margin: 0;
  font-size: 0.8rem;
  color: var(--color-text-secondary, #aaa);
}

.param-hint span {
  display: block;
}

.param-hint span + span {
  margin-top: 4px;
}
</style>
