import type { Template, GlobalParams } from './types'

/**
 * Generator object
 * Produces complete ESPHome YAML configurations by combining base templates
 * with sensor/component selections and replacing parameter placeholders
 */
export const generator = {
  /**
   * Generate complete YAML configuration
   * 
   * @param base - Base device template
   * @param components - Selected sensor/actuator/industrial components
   * @param globalParams - Global system parameters
   * @param componentParams - Component-specific parameter overrides
   * @returns Complete ESPHome YAML as string
   */
  generate(
    base: Template,
    components: Template[],
    globalParams: GlobalParams,
    componentParams: Record<string, Record<string, any>>
  ): string {
    let yaml = base.yaml

    yaml = replaceGlobalParams(yaml, globalParams)

    for (const component of components) {
      yaml += '\n' + component.yaml
      yaml = replaceComponentParams(yaml, component.id, componentParams[component.id] || {})
    }

    return yaml
  }
}

/**
 * Replace global parameter placeholders in YAML string
 * Looks for ${param_name} patterns and replaces with globalParams values
 */
function replaceGlobalParams(yaml: string, globalParams: GlobalParams): string {
  let result = yaml

  result = result.replace(/\$\{device_name\}/g, globalParams.device_name)
  result = result.replace(/\$\{friendly_name\}/g, globalParams.friendly_name)
  result = result.replace(/\$\{wifi_ssid\}/g, globalParams.wifi_ssid)
  result = result.replace(/\$\{wifi_password\}/g, globalParams.wifi_password)
  result = result.replace(/\$\{ap_password\}/g, globalParams.ap_password)
  result = result.replace(/\$\{api_key\}/g, globalParams.api_key)
  result = result.replace(/\$\{ota_password\}/g, globalParams.ota_password)

  return result
}

/**
 * Replace component-specific parameter placeholders in YAML string
 * Looks for ${param_name} patterns and replaces with component parameter values
 */
function replaceComponentParams(
  yaml: string,
  componentId: string,
  params: Record<string, any>
): string {
  let result = yaml

  for (const [key, value] of Object.entries(params)) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    const placeholder = new RegExp(`\\$\\{${escaped}\\}`, 'g')
    result = result.replace(placeholder, String(value))
  }

  return result
}
