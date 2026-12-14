import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cekEmail, normalisasiEmail, jagaKirim, catatKirim } from '../src/shared/email-guard.ts'

test('normalisasi dan format', () => {
  assert.equal(normalisasiEmail('  Guru.Hebat@Gmail.COM '), 'guru.hebat@gmail.com')
  assert.equal(cekEmail('guru@gmail.com'), null)
  assert.equal(cekEmail('guru@sdn1.sch.id'), null)
  assert.match(cekEmail('guru@gmail'), /Format/)
  assert.match(cekEmail('guru..x@gmail.com'), /Format/)
})
test('domain salah ketik dan dummy ditolak', () => {
  assert.match(cekEmail('budi@gmial.com'), /budi@gmail\.com/)
  assert.match(cekEmail('budi@yahoo.co'), /yahoo\.com/)
  assert.match(cekEmail('a@example.com'), /email asli/)
})
test('jeda kirim ulang', () => {
  const store = {}; globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v } }
  assert.equal(jagaKirim('X@gmail.com', 'otp'), 'x@gmail.com')
  catatKirim('x@gmail.com', 'otp')
  assert.throws(() => jagaKirim('x@gmail.com', 'otp'), /Tunggu \d+ detik/)
  assert.equal(jagaKirim('x@gmail.com', 'reset'), 'x@gmail.com')
})
