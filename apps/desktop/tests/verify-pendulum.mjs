// Run after npm test, with the CMake validation probe as the only argument.
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { readTable, sampler } from '../build/tests/data/pendulumPreview.js'
import { gravity, locations } from '../build/tests/locations.js'
import { pendulumParameters } from '../build/tests/pendulum.js'
import { checkOpening } from '../build/tests/pendulumPlayback.js'

const table = readTable(readFileSync('src/data/pendulum.json', 'utf8'))
const probe = process.argv[2]
assert.ok(probe, 'Provide a pendulum_probe path')
let count = 0, worstAngle = 0, worstVelocity = 0
for (const location of locations) {
  for (const [length, angle] of [[.25, 60], [2, -60], [2, 1], [.25, -1], [1, 30], [.85, -37], [1, 0]]) {
    const p = pendulumParameters(length, angle, location)
    const preview = sampler(table, p)
    const input = [length, gravity[location], p.initial_angle_rad].join(' ')
    const call = (args, times = []) => execFileSync(probe, args, {
      encoding: 'utf8', input: input + '\n' + times.join(' ') + '\n', timeout: 15000,
    }).trim()
    const period = call(['--period'])
    const T = angle ? Number(period) : null
    if (angle) assert.ok(Math.abs(T - preview.period_s) < 1e-10)
    else {
      assert.equal(period, 'none')
      assert.equal(preview.period_s, null)
    }
    const times = Array.from({ length: 1250 }, (_, i) => (i + .317) * (T ?? 1) * .0801)
    if (T) for (let i = 1; i <= 4; i++) times.push(T*i/4 - 1e-8, T*i/4, T*i/4 + 1e-8)
    const grid = Array.from({ length: 801 }, (_, i) => i * 20 / 800)
    const [header, ...lines] = call([], [...times, ...grid]).split('\n')
    assert.equal(header, 'time_s,angle_rad,angular_velocity_rad_s')
    assert.equal(lines.length, times.length + grid.length)
    const rows = lines.map(line => {
      const [time_s, angle_rad, angular_velocity_rad_s] = line.split(',').map(Number)
      return { time_s, angle_rad, angular_velocity_rad_s }
    })
    for (const [i, t] of times.entries()) {
      const s = preview.sample(t)
      assert.equal(rows[i].time_s, s.time_s)
      worstAngle = Math.max(worstAngle, Math.abs(s.angle_rad - rows[i].angle_rad))
      worstVelocity = Math.max(worstVelocity, Math.abs(s.angular_velocity_rad_s - rows[i].angular_velocity_rad_s))
      count++
    }
    const version = { run_id: 1, generation: 0, sequence: 0 }
    const samples = rows.slice(times.length)
    checkOpening({
      parameters: p, gravity_m_s2: gravity[location], period_s: T,
      window: { version, start_s: 0, end_s: 20, samples },
      frame: { snapshot: { ...version, ...samples[0] }, playing: false, rate: 1 },
    }, p, false)
  }
}
console.log(count, 'comparisons. Maximum errors', worstAngle, 'rad,', worstVelocity, 'rad/s')
assert.ok(worstAngle < 3e-5 && worstVelocity < 2e-4)
