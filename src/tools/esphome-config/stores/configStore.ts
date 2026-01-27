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

export { BASE_TEMPLATES, SENSOR_TEMPLATES, ACTUATOR_TEMPLATES, INDUSTRIAL_TEMPLATES };
