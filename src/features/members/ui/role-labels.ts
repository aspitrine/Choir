/** What people read instead of the technical role names. */
export const ROLE_DESCRIPTIONS = {
  member: 'Membre (écoute et consulte)',
  admin: 'Responsable (peut tout modifier)',
}

export const roleLabel = (role: string) => (role === 'member' ? 'Membre' : 'Responsable')
export const roleDescription = (role: string) => ROLE_DESCRIPTIONS[role === 'member' ? 'member' : 'admin']
