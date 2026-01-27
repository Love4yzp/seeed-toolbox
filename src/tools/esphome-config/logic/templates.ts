import type { Template } from './types'

/**
 * Base device templates
 * XIAO ESP32C3 is the primary supported device
 */
export const BASE_TEMPLATES: Template[] = [
  {
    id: 'xiao-esp32c3',
    name: 'XIAO ESP32C3',
    parameters: [
      {
        id: 'device_name',
        label: 'Device Name',
        type: 'text',
        default: 'seeed-xiao-c3'
      },
      {
        id: 'friendly_name',
        label: 'Friendly Name',
        type: 'text',
        default: 'XIAO C3 Smart Hub'
      }
    ],
    yaml: `esphome:
  name: \${device_name}
  friendly_name: \${friendly_name}
  platformio_options:
    board_build.flash_mode: dio

esp32:
  board: seeed_xiao_esp32c3
  variant: esp32c3
  framework:
    type: arduino
    platform_version: 5.4.0

logger:
  hardware_uart: UART0

api:
  encryption:
    key: \${api_key}

ota:
  password: \${ota_password}

wifi:
  ssid: \${wifi_ssid}
  password: \${wifi_password}
  ap:
    ssid: "\${device_name}-fallback"
    password: \${ap_password}

captive_portal:

i2c:
  sda: GPIO6
  scl: GPIO7
  scan: true
`
  }
]

/**
 * Sensor templates
 * Includes BME680 and SHT30 I2C sensors commonly used with XIAO ESP32C3
 */
export const SENSOR_TEMPLATES: Template[] = [
  {
    id: 'bme680-sensor',
    name: 'BME680 (Temperature, Humidity, Pressure, Gas)',
    parameters: [
      {
        id: 'address',
        label: 'I2C Address (hex)',
        type: 'text',
        default: '0x76'
      }
    ],
    yaml: `sensor:
  - platform: bme680
    temperature:
      name: "BME680 Temperature"
      oversampling: 2x
    pressure:
      name: "BME680 Pressure"
      oversampling: 2x
    humidity:
      name: "BME680 Humidity"
      oversampling: 2x
    gas_resistance:
      name: "BME680 Gas Resistance"
    address: \${address}
    update_interval: 10s
`
  },
  {
    id: 'sht30-sensor',
    name: 'SHT30 (Temperature, Humidity)',
    parameters: [
      {
        id: 'update_interval',
        label: 'Update Interval (seconds)',
        type: 'number',
        default: 10
      }
    ],
    yaml: `sensor:
  - platform: sht3xd
    temperature:
      name: "SHT30 Temperature"
    humidity:
      name: "SHT30 Humidity"
    address: 0x44
    update_interval: \${update_interval}s
`
  }
]

/**
 * Actuator templates
 * Currently empty, reserved for future expansion
 */
export const ACTUATOR_TEMPLATES: Template[] = []

/**
 * Industrial/RS485 templates
 * Currently empty, reserved for future expansion
 */
export const INDUSTRIAL_TEMPLATES: Template[] = []
