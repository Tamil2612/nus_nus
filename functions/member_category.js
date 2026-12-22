'use strict';

const ALLOWED_CATEGORIES = new Set([
  'food', 'transport', 'shopping', 'rent', 'bills',
  'entertainment', 'health', 'education', 'other',
]);

function validateMemberCategoryRequest(data) {
  const groupId = typeof data?.groupId === 'string' ? data.groupId.trim() : '';
  const expenseId = typeof data?.expenseId === 'string' ? data.expenseId.trim() : '';
  const categoryId = data?.categoryId == null ? null : data.categoryId;
  if (!groupId || groupId.includes('/') || groupId.length > 200 ||
      !expenseId || expenseId.includes('/') || expenseId.length > 200 ||
      (categoryId !== null &&
        (typeof categoryId !== 'string' || !ALLOWED_CATEGORIES.has(categoryId)))) {
    throw new Error('Invalid category request.');
  }
  return { groupId, expenseId, categoryId };
}

function assertMemberCanCategorize(group, expense, uid) {
  if (!Array.isArray(group?.memberUids) || !group.memberUids.includes(uid)) {
    const error = new Error('You are not a member of this group.');
    error.code = 'permission-denied';
    throw error;
  }
  const member = (Array.isArray(group.members) ? group.members : [])
    .find((person) => person && person.linkedUserId === uid && person.archived !== true);
  const rawShare = member && expense?.splitMap
    ? expense.splitMap[String(member.id)] : undefined;
  const share = Number(rawShare || 0);
  if (!member || !Number.isFinite(share) || share <= 0.005) {
    const error = new Error('You can only categorize an expense when you have an allocated share.');
    error.code = 'permission-denied';
    throw error;
  }
  return member;
}

module.exports = {
  validateMemberCategoryRequest,
  assertMemberCanCategorize,
};
