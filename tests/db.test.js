import { describe, it, expect, beforeEach } from 'vitest'

import { dbInstance } from '../services/db.js'

describe('IndexedDB CRUD Services', () => {
  beforeEach(async () => {
    // Clear test store before each test run
    await dbInstance.clear('profile')
    await dbInstance.clear('steps')
  })

  it('should successfully put and get data in stores', async () => {
    const testProfile = { name: 'Alex', age: 28, goal: 'weight_loss' }
    await dbInstance.put('profile', 'main', testProfile)

    const retrieved = await dbInstance.get('profile', 'main')
    expect(retrieved).toEqual(testProfile)
  })

  it('should delete a record from a store', async () => {
    await dbInstance.put('steps', '2026-06-30', 8500)

    let stepsVal = await dbInstance.get('steps', '2026-06-30')
    expect(stepsVal).toBe(8500)

    await dbInstance.delete('steps', '2026-06-30')

    stepsVal = await dbInstance.get('steps', '2026-06-30')
    expect(stepsVal).toBeUndefined()
  })

  it('should retrieve all records from a store via getAll', async () => {
    await dbInstance.put('steps', '2026-06-01', 5000)
    await dbInstance.put('steps', '2026-06-02', 12000)

    const allSteps = await dbInstance.getAll('steps')
    expect(allSteps).toContain(5000)
    expect(allSteps).toContain(12000)
    expect(allSteps.length).toBe(2)
  })

  it('should retrieve keys from a store via getKeys', async () => {
    await dbInstance.put('steps', '2026-06-01', 5000)
    await dbInstance.put('steps', '2026-06-02', 12000)

    const keys = await dbInstance.getKeys('steps')
    expect(keys).toContain('2026-06-01')
    expect(keys).toContain('2026-06-02')
  })

  it('should clear all entries in a store', async () => {
    await dbInstance.put('steps', '2026-06-01', 5000)
    await dbInstance.put('steps', '2026-06-02', 12000)

    await dbInstance.clear('steps')
    const allSteps = await dbInstance.getAll('steps')
    expect(allSteps.length).toBe(0)
  })

  it('should run a multi-store transaction successfully', async () => {
    const success = await dbInstance.runTransaction(['steps', 'profile'], 'readwrite', (tx) => {
      tx.objectStore('steps').put(4000, '2026-06-03')
      tx.objectStore('profile').put({ name: 'Bob' }, 'other')
    })
    expect(success).toBe(true)

    const stepsVal = await dbInstance.get('steps', '2026-06-03')
    const profileVal = await dbInstance.get('profile', 'other')
    expect(stepsVal).toBe(4000)
    expect(profileVal).toEqual({ name: 'Bob' })
  })
})
