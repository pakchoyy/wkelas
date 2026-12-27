import { test } from 'node:test'
import assert from 'node:assert/strict'
import { resolveAvatar, initials } from '../src/shared/avatar.ts'

test('pilihan manual menang atas tebakan', () => {
  assert.equal(resolveAvatar('bu'), 'ilustrasi')
  assert.equal(resolveAvatar('lorelei'), 'lorelei')
  assert.equal(resolveAvatar('auto'), 'ilustrasi')
  assert.equal(resolveAvatar('foto'), 'ilustrasi')
  assert.equal(resolveAvatar('foto', 'data:x'), 'foto')
  assert.equal(resolveAvatar(null), 'ilustrasi')
})

test('inisial tanpa gelar', () => {
  assert.equal(initials('Pak Budi Santoso'), 'BS')
  assert.equal(initials(''), 'G')
})
