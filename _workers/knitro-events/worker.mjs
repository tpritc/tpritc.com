const origin = 'https://tpritc.com'

// Only game-defined labels can enter the dataset.
const tracks = ['Daisy Downs', 'Bobbin Bay', 'Starfall Summit', 'Spoolring GP', 'Treetop Falls', 'Lantern Loop']
const drivers = ['Pip', 'Clover', 'Moss', 'Toast', 'Pebble', 'Miso', 'Tuft', 'Boba']
const modes = ['Single race', 'Knitro Cup', 'Grand Cup', 'Time trial', 'Online race']
const formats = ['Solo', 'Split-screen', 'Private lobby', 'Public lobby']
const levels = ['Easy', 'Classic', 'Expert', 'No AI']
const controls = ['Keyboard', 'Controller', 'Touch', 'Tilt']

function valid(data) {
  if (
    !data ||
    !tracks.includes(data.track) ||
    !drivers.includes(data.driver) ||
    !modes.includes(data.mode) ||
    !formats.includes(data.format) ||
    !levels.includes(data.difficulty) ||
    !controls.includes(data.control) ||
    ![1, 2, 3, 5].includes(data.laps)
  ) return false

  if (data.event === 'Start') return typeof data.gridStart === 'boolean'
  if (data.event !== 'Finish') return false
  if (!Number.isInteger(data.seconds) || data.seconds <= 0 || data.seconds > 86400) return false
  if (data.mode === 'Time trial') return data.place === 0
  return Number.isInteger(data.place) && data.place >= 1 && data.place <= drivers.length
}

export default {
  async fetch(request, env) {
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/')
      return new Response(null, { status: 404 })
    if (request.headers.get('Origin') !== origin) return new Response(null, { status: 403 })

    const headers = { 'Access-Control-Allow-Origin': origin }
    const size = Number(request.headers.get('Content-Length'))
    if (!size || size > 512) return new Response(null, { status: 413, headers })
    const data = await request.json().catch(() => null)
    if (!valid(data)) return new Response(null, { status: 400, headers })

    const { event, track, driver, mode, format, difficulty, control, laps } = data
    // The dashboard addresses these fields by position (blob1, double1, etc).
    const start = event === 'Start'
    env.RACES.writeDataPoint({
      indexes: [track],
      blobs: [event, track, driver, mode, format, difficulty, control],
      doubles: [Number(start && data.gridStart), laps, start ? 0 : data.place, start ? 0 : data.seconds],
    })
    return new Response(null, { status: 204, headers })
  },
}
