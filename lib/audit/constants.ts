export const AUDIT_ACTION = {
  CREATE:          'CREATE',
  UPDATE:          'UPDATE',
  DELETE:          'DELETE',
  LOGIN:           'LOGIN',
  LOGIN_FAILED:    'LOGIN_FAILED',
  CHANGE_PASSWORD: 'CHANGE_PASSWORD',
  EXPORT:          'EXPORT',
  APPROVE_USER:    'APPROVE_USER',
  REJECT_USER:     'REJECT_USER',
  DEACTIVATE_USER: 'DEACTIVATE_USER',
  REACTIVATE_USER: 'REACTIVATE_USER',
} as const

export type AuditAction = typeof AUDIT_ACTION[keyof typeof AUDIT_ACTION]

export const AUDIT_ENTITY = {
  MARCHE:       'MARCHE',
  CAUTION:      'CAUTION',
  VEHICULE:     'VEHICULE',
  DOCUMENT:     'DOCUMENT',
  INTERVENTION: 'INTERVENTION',
  ALERT_RULE:   'ALERT_RULE',
  AUTH:         'AUTH',
  EXPORT:       'EXPORT',
  FACTURE:        'FACTURE',
  OPPORTUNITE:    'OPPORTUNITE',
  DOSSIER_OFFRE:  'DOSSIER_OFFRE',
  USER:           'USER',
  LOT:            'LOT',
  BANQUE:         'BANQUE',
} as const

export type AuditEntity = typeof AUDIT_ENTITY[keyof typeof AUDIT_ENTITY]

export const ENTITY_LABELS: Record<string, string> = {
  MARCHE:       'Marché',
  CAUTION:      'Caution',
  VEHICULE:     'Véhicule',
  DOCUMENT:     'Document',
  INTERVENTION: 'Intervention SAV',
  ALERT_RULE:   'Règle d\'alerte',
  AUTH:         'Authentification',
  EXPORT:       'Export',
  FACTURE:        'Facture',
  OPPORTUNITE:    'Opportunité',
  DOSSIER_OFFRE:  'Dossier d\'offre',
  USER:           'Utilisateur',
  LOT:            'Lot',
  BANQUE:         'Banque',
}

export const ACTION_LABELS: Record<string, string> = {
  CREATE:          'Création',
  UPDATE:          'Modification',
  DELETE:          'Suppression',
  LOGIN:           'Connexion',
  LOGIN_FAILED:    'Connexion échouée',
  CHANGE_PASSWORD: 'Changement MDP',
  EXPORT:          'Export',
  APPROVE_USER:    'Compte approuvé',
  REJECT_USER:     'Compte refusé',
  DEACTIVATE_USER: 'Compte désactivé',
  REACTIVATE_USER: 'Compte réactivé',
}
