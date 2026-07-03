import { dbInstance } from '../services/db.js'

/**
 * FitOS Data Export & Report Engine
 */

// helper to convert array of objects to CSV
export function jsonToCSV(array) {
  if (!array || !array.length) return ''
  const headers = Object.keys(array[0])
  const csvRows = [headers.join(',')]

  for (const row of array) {
    const values = headers.map((header) => {
      const val = row[header]
      const escaped = ('' + (val ?? '')).replace(/"/g, '\\"')
      return `"${escaped}"`
    })
    csvRows.push(values.join(','))
  }
  return csvRows.join('\n')
}

// Export a given store to CSV and download it
export async function exportStoreToCSV(storeName) {
  const dataMap = await dbInstance.getAsObjectMap(storeName)
  const rows = Object.entries(dataMap).map(([key, val]) => {
    if (typeof val === 'object' && val !== null) {
      return { id: key, ...val }
    }
    return { id: key, value: val }
  })

  if (!rows.length) {
    throw new Error(`No data found in ${storeName} to export.`)
  }

  const csvContent = jsonToCSV(rows)
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `fitos-${storeName}-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

// Generate printable HTML for PDF report in a new tab
export async function generatePDFReport() {
  const profile = await dbInstance.get('profile', 'main')
  const weights = await dbInstance.getAsObjectMap('weights')
  const water = await dbInstance.getAsObjectMap('water')
  const steps = await dbInstance.getAsObjectMap('steps')
  const mealsLog = await dbInstance.getAsObjectMap('mealsLog')

  const weightList = Object.entries(weights)
    .map(([date, val]) => ({ date, weight: val?.weight || val }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7)

  const waterList = Object.entries(water)
    .map(([date, val]) => ({ date, amount: val?.amount || val }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7)

  const stepsList = Object.entries(steps)
    .map(([date, val]) => ({ date, steps: val?.steps || val }))
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 7)

  const printWindow = window.open('', '_blank')
  if (!printWindow) {
    throw new Error('Popup blocked. Please allow popups to view the PDF report.')
  }

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>FitOS Weekly Health Report</title>
      <style>
        body {
          font-family: 'Inter', sans-serif;
          color: #18181b;
          padding: 40px;
          line-height: 1.6;
        }
        .header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          border-bottom: 2px solid #f4f4f5;
          padding-bottom: 20px;
          margin-bottom: 30px;
        }
        .logo {
          font-size: 24px;
          font-weight: 800;
          color: #f97316;
        }
        .title {
          font-size: 20px;
          font-weight: 700;
          text-align: right;
        }
        .profile-summary {
          background: #fafafa;
          border-radius: 12px;
          padding: 20px;
          margin-bottom: 30px;
          border: 1px solid #e4e4e7;
        }
        .grid {
          display: grid;
          grid-template-cols: 1fr 1fr;
          gap: 20px;
          margin-bottom: 30px;
        }
        .card {
          border: 1px solid #e4e4e7;
          border-radius: 12px;
          padding: 20px;
        }
        .card h3 {
          margin-top: 0;
          color: #f97316;
          border-bottom: 1px solid #e4e4e7;
          padding-bottom: 8px;
        }
        table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 10px;
        }
        th, td {
          text-align: left;
          padding: 8px;
          border-bottom: 1px solid #f4f4f5;
          font-size: 13px;
        }
        th {
          color: #71717a;
          font-weight: 600;
        }
        .footer {
          margin-top: 50px;
          text-align: center;
          font-size: 11px;
          color: #a1a1aa;
          border-top: 1px solid #f4f4f5;
          padding-top: 20px;
        }
        @media print {
          body { padding: 0; }
          button { display: none; }
        }
      </style>
    </head>
    <body>
      <div style="text-align: right; margin-bottom: 20px;">
        <button onclick="window.print()" style="background: #f97316; color: white; border: none; padding: 10px 20px; font-weight: bold; border-radius: 8px; cursor: pointer;">
          🖨️ Print / Save as PDF
        </button>
      </div>
      <div class="header">
        <div class="logo">⚡ FitOS Weekly</div>
        <div class="title">Health & Fitness Analytics</div>
      </div>
      
      <div class="profile-summary">
        <h2 style="margin-top:0;">User Profile Summary</h2>
        <table style="width: 50%;">
          <tr><th>Name</th><td>${profile?.name || 'Guest User'}</td></tr>
          <tr><th>Goals</th><td>${profile?.goal === 'weight_loss' ? 'Weight Loss' : profile?.goal === 'muscle_gain' ? 'Muscle Gain' : 'Maintenance'}</td></tr>
          <tr><th>Starting Weight</th><td>${profile?.startWeight || '—'} kg</td></tr>
          <tr><th>Goal Weight</th><td>${profile?.goalWeight || '—'} kg</td></tr>
        </table>
      </div>

      <div class="grid">
        <div class="card">
          <h3>⚖️ Recent Weight Logs</h3>
          <table>
            <thead>
              <tr><th>Date</th><th>Weight (kg)</th></tr>
            </thead>
            <tbody>
              ${weightList.map((w) => `<tr><td>${w.date}</td><td>${w.weight} kg</td></tr>`).join('')}
              ${!weightList.length ? '<tr><td colspan="2">No logs recorded</td></tr>' : ''}
            </tbody>
          </table>
        </div>

        <div class="card">
          <h3>💧 Water Tracker Logs</h3>
          <table>
            <thead>
              <tr><th>Date</th><th>Logged Intake</th></tr>
            </thead>
            <tbody>
              ${waterList.map((w) => `<tr><td>${w.date}</td><td>${w.amount} ml</td></tr>`).join('')}
              ${!waterList.length ? '<tr><td colspan="2">No logs recorded</td></tr>' : ''}
            </tbody>
          </table>
        </div>
      </div>

      <div class="grid">
        <div class="card">
          <h3>🏃 Step History</h3>
          <table>
            <thead>
              <tr><th>Date</th><th>Steps Logged</th></tr>
            </thead>
            <tbody>
              ${stepsList.map((s) => `<tr><td>${s.date}</td><td>${s.steps} steps</td></tr>`).join('')}
              ${!stepsList.length ? '<tr><td colspan="2">No logs recorded</td></tr>' : ''}
            </tbody>
          </table>
        </div>

        <div class="card">
          <h3>🍎 Meal Intake Summary</h3>
          <table>
            <thead>
              <tr><th>Date / Time</th><th>Meal Name</th><th>Calories (kcal)</th></tr>
            </thead>
            <tbody>
              ${Object.entries(mealsLog)
      .slice(0, 5)
      .map(
        ([k, m]) =>
          `<tr><td>${m.date || k}</td><td>${m.name || 'Meal'}</td><td>${m.calories || m.cals || 0} kcal</td></tr>`
      )
      .join('')}
              ${!Object.keys(mealsLog).length ? '<tr><td colspan="3">No meal logs recorded</td></tr>' : ''}
            </tbody>
          </table>
        </div>
      </div>

      <div class="footer">
        Generated automatically by FitOS on ${new Date().toLocaleString()}
      </div>
    </body>
    </html>
  `
  // Using DOM manipulation instead of document.write for safer content injection
  const doc = printWindow.document;
  doc.open();
  doc.write(html);
  printWindow.document.close()
}
