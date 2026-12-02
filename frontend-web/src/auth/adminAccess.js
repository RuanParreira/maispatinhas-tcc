export function canAccessAdmin(user) {
  return user?.role === "admin" && user.status === "active" && !user.anonymized_at;
}
