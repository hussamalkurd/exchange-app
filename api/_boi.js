// Official exchange rates from the Bank of Israel public SDMX API.
// Every rate is "ILS per 1 unit" of the currency. SAR and AED are not
// published there, so they are derived from USD using their official pegs.

const BOI_URL =
  'https://edge.boi.org.il/FusionEdgeServer/sdmx/v2/data/dataflow/BOI.STATISTICS/EXR/1.0/' +
  '?c%5BDATA_TYPE%5D=OF00&lastNObservations=1&format=csv'

const WANTED = ['USD', 'EUR', 'GBP', 'JOD', 'EGP']
const USD_PEGS = { SAR: 3.75, AED: 3.6725 } // SAMA and CBUAE official pegs

export async function getOfficialRates() {
  const res = await fetch(BOI_URL, { signal: AbortSignal.timeout(10000) })
  if (!res.ok) throw new Error(`BOI responded ${res.status}`)
  const [header, ...lines] = (await res.text()).trim().split(/\r?\n/)
  const col = Object.fromEntries(header.split(',').map((name, i) => [name, i]))

  const ils = { ILS: 1 }
  let date = ''
  for (const line of lines) {
    const cells = line.split(',')
    const code = cells[col.BASE_CURRENCY]
    if (!WANTED.includes(code)) continue
    const value = Number(cells[col.OBS_VALUE]) / 10 ** Number(cells[col.UNIT_MULT] || 0)
    if (!(value > 0)) continue
    ils[code] = value
    if (cells[col.TIME_PERIOD] > date) date = cells[col.TIME_PERIOD]
  }
  if (!ils.USD) throw new Error('BOI response had no USD rate')
  for (const [code, peg] of Object.entries(USD_PEGS)) ils[code] = ils.USD / peg

  return { source: 'Bank of Israel', date, ils }
}
