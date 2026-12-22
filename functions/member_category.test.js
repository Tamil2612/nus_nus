'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const {
  validateMemberCategoryRequest,
  assertMemberCanCategorize,
} = require('./member_category');

test('accepts valid member category and reset requests', () => {
  assert.deepEqual(validateMemberCategoryRequest({
    groupId: 'group-1', expenseId: 'expense-1', categoryId: 'food',
  }), { groupId: 'group-1', expenseId: 'expense-1', categoryId: 'food' });
  assert.deepEqual(validateMemberCategoryRequest({
    groupId: 'group-1', expenseId: 'expense-1', categoryId: null,
  }), { groupId: 'group-1', expenseId: 'expense-1', categoryId: null });
});

test('rejects malformed references and unsupported category ids', () => {
  for (const input of [
    {}, { groupId: 'g/x', expenseId: 'e', categoryId: null },
    { groupId: 'g', expenseId: 'e/x', categoryId: null },
    { groupId: 'g', expenseId: 'e', categoryId: 'unknown' },
    { groupId: 'g', expenseId: 'e', categoryId: 7 },
  ]) assert.throws(() => validateMemberCategoryRequest(input), /Invalid category request/);
});

const group = {
  memberUids: ['uid-me', 'uid-other'],
  members: [
    { id: 1, linkedUserId: 'uid-me', archived: false },
    { id: 2, linkedUserId: 'uid-other', archived: false },
  ],
};
const expense = { splitMap: { '1': 25, '2': 75 } };

test('allows a current member with an allocated positive share', () => {
  assert.equal(assertMemberCanCategorize(group, expense, 'uid-me').id, 1);
});

test('rejects a non-member even if a member record is present', () => {
  assert.throws(
    () => assertMemberCanCategorize(group, expense, 'uid-outsider'),
    (error) => error.code === 'permission-denied',
  );
});

test('rejects archived members', () => {
  const archivedGroup = {
    ...group,
    members: [{ id: 1, linkedUserId: 'uid-me', archived: true }],
  };
  assert.throws(
    () => assertMemberCanCategorize(archivedGroup, expense, 'uid-me'),
    (error) => error.code === 'permission-denied',
  );
});

test('rejects members without a positive allocated share', () => {
  assert.throws(
    () => assertMemberCanCategorize(group, { splitMap: { '1': 0 } }, 'uid-me'),
    (error) => error.code === 'permission-denied',
  );
});
