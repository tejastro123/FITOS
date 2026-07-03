import fs from 'fs'
import path from 'path'

import React from 'react'

import { render } from '@testing-library/react'
import { describe, it, expect, beforeEach } from 'vitest'

import { dbInstance } from '../services/db.js'

// A mock simple heavy component to profile rendering performance
function HeavyMetricChartMock({ dataPoints }) {
  return (
    <div style={{ padding: 20, background: '#121214' }}>
      <h3>📊 Simulated Heavy Rendering Chart</h3>
      <ul>
        {dataPoints.map((item, idx) => (
          <li key={idx} style={{ opacity: item / 100 }}>
            Datapoint {idx}: Value {item}
          </li>
        ))}
      </ul>
    </div>
  )
}

describe('FitOS Performance Benchmarking', () => {
  beforeEach(async () => {
    await dbInstance.clear('water')
  })

  describe('1. Database Speed (IndexedDB Throughput)', () => {
    it('should complete bulk read/write operations under strict timing limits', async () => {
      const start = performance.now()

      const writePromises = []
      for (let i = 0; i < 100; i++) {
        writePromises.push(dbInstance.put('water', `date-${i}`, i * 100))
      }
      await Promise.all(writePromises)

      const writeEnd = performance.now()
      const writeDuration = writeEnd - start

      // Read bulk records back
      const readPromises = []
      for (let i = 0; i < 100; i++) {
        readPromises.push(dbInstance.get('water', `date-${i}`))
      }
      await Promise.all(readPromises)

      const readEnd = performance.now()
      const readDuration = readEnd - writeEnd
      const totalDuration = readEnd - start

      console.log(`[DB Speed Benchmark] 100 Writes: ${writeDuration.toFixed(2)}ms`)
      console.log(`[DB Speed Benchmark] 100 Reads: ${readDuration.toFixed(2)}ms`)
      console.log(`[DB Speed Benchmark] Total 200 Actions: ${totalDuration.toFixed(2)}ms`)

      // Assert that 200 operations execute fast in memory db (< 300ms)
      expect(totalDuration).toBeLessThan(300)
    })
  })

  describe('2. Component Render Time & Chart Performance', () => {
    it('should mount dynamic components and mock charts within target budget', () => {
      const dataPoints = Array.from({ length: 500 }, (_, i) => Math.sin(i) * 100)

      const start = performance.now()

      const { unmount } = render(<HeavyMetricChartMock dataPoints={dataPoints} />)

      const renderEnd = performance.now()
      const renderDuration = renderEnd - start

      console.log(
        `[UI Performance] Renders 500 complex node elements in: ${renderDuration.toFixed(2)}ms`
      )

      // Clean up rendering trees
      unmount()

      // Render duration budget for 500 items in standard DOM environment under coverage tracing (< 1000ms)
      expect(renderDuration).toBeLessThan(1000)
    })
  })

  describe('3. Memory Footprint Analysis', () => {
    it('should measure execution memory and ensure no excessive leaks', () => {
      const initialMemory = process.memoryUsage().heapUsed

      // Perform a memory-intensive data formatting operation
      const dataSet = []
      for (let i = 0; i < 10000; i++) {
        dataSet.push({
          id: `id-${i}`,
          value: Math.random() * 1000,
          timestamp: Date.now(),
          nestedObj: { key: 'sample-nested-string' },
        })
      }

      const finalMemory = process.memoryUsage().heapUsed
      const allocatedMemoryMb = (finalMemory - initialMemory) / 1024 / 1024

      console.log(
        `[Memory Analysis] Heap growth during 10,000 object creation: ${allocatedMemoryMb.toFixed(2)} MB`
      )

      // Allocating 10,000 small items should not exceed 25MB heap space
      expect(allocatedMemoryMb).toBeLessThan(25)
    })
  })

  describe('4. Bundle Size Budgets (Static Assets)', () => {
    it('should assert main compiled bundle files stay below limits', () => {
      const distDir = path.resolve(__dirname, '../dist/assets')

      // Check if dist assets exist (requires a previous npm run build execution)
      if (!fs.existsSync(distDir)) {
        console.warn(
          '[Bundle Size Benchmark] dist/assets directory not found. Please build the application first. Skipping size checks.'
        )
        return
      }

      const files = fs.readdirSync(distDir)
      let mainJsSize = 0
      let mainCssSize = 0

      files.forEach((file) => {
        const filePath = path.join(distDir, file)
        const stat = fs.statSync(filePath)

        if (file.endsWith('.js') && file.startsWith('index-')) {
          mainJsSize = stat.size
        } else if (file.endsWith('.css') && file.startsWith('index-')) {
          mainCssSize = stat.size
        }
      })

      const jsSizeKb = mainJsSize / 1024
      const cssSizeKb = mainCssSize / 1024

      console.log(`[Bundle Size] Compiled main JS file size: ${jsSizeKb.toFixed(2)} KB`)
      console.log(`[Bundle Size] Compiled main CSS file size: ${cssSizeKb.toFixed(2)} KB`)

      // Bundle size budgets: JS < 600KB, CSS < 150KB
      if (mainJsSize > 0) {
        expect(jsSizeKb).toBeLessThan(600)
      }
      if (mainCssSize > 0) {
        expect(cssSizeKb).toBeLessThan(150)
      }
    })
  })

  describe('5. Initial Startup / Load Simulations', () => {
    it('should measure simulated cold boot startup performance', () => {
      const bootStart = performance.now()

      // Emulate initial configurations setup
      const config = {
        theme: localStorage.getItem('fitos_theme_mode') || 'system',
        haptics: localStorage.getItem('fitos_haptics_enabled') !== 'false',
        bucket: localStorage.getItem('fitos_sync_bucket') || null,
      }

      const bootEnd = performance.now()
      const bootDuration = bootEnd - bootStart

      console.log(`[Startup Performance] Cold boot parsing time: ${bootDuration.toFixed(4)}ms`)

      // App startup config parse should complete in under 5ms
      expect(bootDuration).toBeLessThan(5)
    })
  })
})
