const assert = require('node:assert/strict')
const { test } = require('node:test')
const { createNavigator } = require('../src/navigation.js')

function controller() {
  const pad = { buttons: Array.from({ length: 17 }, () => ({ pressed: false })), axes: [0, 0, 0, 0] }
  const navigate = createNavigator()
  return { pad, poll: (seconds = 1 / 60, mode = 'garage') => navigate(pad, seconds, mode) }
}

test('Linker Stick ignoriert Drift und wählt nur eine Achse pro Schritt', () => {
  const { pad, poll } = controller()
  pad.axes = [.48, -.32, 1, 1]
  assert.equal(poll(), 0)
  pad.axes = [.72, -.9]
  assert.equal(poll(), 12)
  pad.axes = [.0, -.49]
  assert.equal(poll(), 0)
  pad.axes[1] = -.77
  assert.equal(poll(), 0)
  pad.axes = [.9, .7]
  assert.equal(poll(), 15)
  pad.axes = [-.9, .08]
  assert.equal(poll(), 14)
  pad.axes = [.18, .86]
  assert.equal(poll(), 13)
})

test('Steuerkreuz hat Vorrang, wiederholt verzögert und stoppt beim Menüwechsel', () => {
  const { pad, poll } = controller()
  pad.axes[0] = -.82
  pad.buttons[13].pressed = true
  assert.equal(poll(), 13)
  assert.equal(poll(.35), 0)
  assert.equal(poll(.04), 13)
  assert.equal(poll(.12), 0)
  assert.equal(poll(.01), 13)
  assert.equal(poll(.5, 'options'), 0)
  assert.equal(poll(.5, 'options'), 0)
  pad.axes[0] = 0
  pad.buttons[13].pressed = false
  assert.equal(poll(.02, 'options'), 0)
  pad.buttons[13].pressed = true
  assert.equal(poll(.02, 'options'), 13)
})

test('Getrennter Controller setzt die Menünavigation zurück', () => {
  const navigate = createNavigator()
  const { pad } = controller()
  pad.buttons[15].pressed = true
  assert.equal(navigate(pad, .016, 'home'), 15)
  assert.equal(navigate(null, .016, 'home'), 0)
  assert.equal(navigate(pad, .016, 'home'), 15)
})
