export const normalizeRole = (role?: unknown): string => {
  return String(role || '').trim().toLowerCase();
};

export const isAdminRole = (role?: unknown): boolean => {
  const r = normalizeRole(role);
  return r === 'администратор' || r === 'admin';
};

export const isCourierRole = (role?: unknown): boolean => {
  const r = normalizeRole(role);
  return r === 'курьер' || r === 'courier';
};

export const isCookRole = (role?: unknown): boolean => {
  const r = normalizeRole(role);
  return r === 'повар' || r === 'cook';
};

export const getRoleHomePath = (role?: unknown): string => {
  if (isAdminRole(role)) return '/admin';
  if (isCourierRole(role)) return '/courier';
  if (isCookRole(role)) return '/cook';
  return '/';
};