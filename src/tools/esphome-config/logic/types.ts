/**
 * Template Parameter Definition
 * Defines a single configurable parameter for a template
 */
export interface TemplateParameter {
  id: string
  label: string
  type: 'text' | 'number' | 'password'
  default: string | number
}

/**
 * Template Definition
 * Represents a device or sensor template with optional parameters
 */
export interface Template {
  id: string
  name: string
  parameters?: TemplateParameter[]
  yaml: string
}

/**
 * Global Parameters
 * System-wide configuration shared across all templates
 * These come from the main App.vue configuration form
 */
export interface GlobalParams {
  device_name: string
  friendly_name: string
  wifi_ssid: string
  wifi_password: string
  ap_password: string
  api_key: string
  ota_password: string
}
