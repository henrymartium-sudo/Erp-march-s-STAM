import { z } from 'zod'
import { liberationAutorisee, MESSAGE_LIBERATION_REFUSEE } from '@/lib/cautions/regles'

// ============================================================================
// ENUMS ZOD (alignés avec Prisma)
// ============================================================================

export const typeCautionEnum = z.enum([
  'SOUMISSION',
  'CAPACITE_FINANCIERE',
  'BONNE_EXECUTION',
  'AVANCE_DEMARRAGE',
  'RETENUE_GARANTIE',
])

export const statutCautionEnum = z.enum([
  'ACTIVE',
  'EXPIREE',
  'LIBEREE',
  'APPELEE',
])

/**
 * Niveaux d'alerte calculés (voir getNiveauAlerte dans lib/utils/caution.ts).
 * Ce n'est pas une colonne Prisma : le filtre est traduit en conditions sur
 * `statut` + `dateEcheance` dans getCautions().
 */
export const niveauAlerteEnum = z.enum([
  'AUCUN',
  'INFO',
  'ATTENTION',
  'CRITIQUE',
  'EXPIRE',
])

// ============================================================================
// HELPER POUR PREPROCESSING DES DATES
// ============================================================================

const preprocessDate = (val: unknown) => {
  if (!val || val === null || val === undefined || val === '') return undefined
  if (val instanceof Date) return val
  if (typeof val === 'string') return new Date(val)
  return val
}

// ============================================================================
// SCHÉMA DE VALIDATION CAUTION
// ============================================================================

// Schéma de base sans refinements (pour pouvoir utiliser .partial())
const baseCautionSchema = z.object({
  // Champs requis
  reference: z
    .string()
    .min(1, 'La référence de la caution est requise')
    .max(100, 'La référence ne peut pas dépasser 100 caractères'),

  type: typeCautionEnum,

  montant: z
    .number()
    .positive('Le montant doit être positif')
    .max(999999999999999, 'Le montant est trop élevé'),

  dateEmission: z.date(),

  dateEcheance: z.date(),

  statut: statutCautionEnum.default('ACTIVE'),

  // Banque de la liste fermée (ADR 0001). Le nom libre `banqueNom` n'est plus une entrée :
  // l'action serveur le recopie depuis la banque choisie ; le contact passe sur la fiche banque.
  banqueId: z
    .string()
    .min(1, 'Choisissez une banque')
    .cuid('Banque invalide'),

  // Relation avec le marché (optionnelle - une caution peut être créée sans marché)
  marcheId: z.string().cuid('ID de marché invalide').optional().or(z.literal('')),

  // Rattachement à une opportunité (caution de soumission ou de capacité financière) ; exclusif avec le marché
  opportuniteId: z.string().cuid('ID d\'opportunité invalide').optional().or(z.literal('')),
})

// Schéma avec refinements pour la validation complète
export const cautionSchema = baseCautionSchema.superRefine((data, ctx) => {
  // Validation cross-field : dateEcheance >= dateEmission
  if (data.dateEcheance <= data.dateEmission) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'La date d\'échéance doit être postérieure à la date d\'émission',
      path: ['dateEcheance'],
    })
  }

  // Libération : règle unique (lib/cautions/regles.ts, liberationAutorisee).
  if (data.statut === 'LIBEREE' && !liberationAutorisee(data)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: MESSAGE_LIBERATION_REFUSEE,
      path: ['statut'],
    })
  }

  // Validation : une caution ne peut pas être à la fois EXPIREE et LIBEREE
  if (data.statut === 'EXPIREE' || data.statut === 'LIBEREE') {
    const now = new Date()
    if (data.statut === 'EXPIREE' && data.dateEcheance > now) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Une caution ne peut être marquée comme expirée si sa date d\'échéance n\'est pas dépassée',
        path: ['statut'],
      })
    }
  }
})

// Schéma pour la création (sans id, sans dates auto)
export const createCautionSchema = cautionSchema

// Schéma pour les Server Actions avec preprocess sur les dates (conversion string -> Date)
const preprocessedDateFields = {
  dateEmission: z.preprocess(preprocessDate, z.date()),
  dateEcheance: z.preprocess(preprocessDate, z.date()),
}

// Schéma pour les Server Actions (avec preprocessing des dates)
export const createCautionServerSchema = baseCautionSchema
  .extend(preprocessedDateFields)
  .superRefine((data, ctx) => {
    // Copie des refinements du cautionSchema
    if (data.dateEcheance <= data.dateEmission) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'La date d\'échéance doit être postérieure à la date d\'émission',
        path: ['dateEcheance'],
      })
    }

    if (data.statut === 'LIBEREE' && !liberationAutorisee(data)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: MESSAGE_LIBERATION_REFUSEE,
        path: ['statut'],
      })
    }

    if (data.statut === 'EXPIREE') {
      const now = new Date()
      if (data.dateEcheance > now) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Une caution ne peut être marquée comme expirée si sa date d\'échéance n\'est pas dépassée',
          path: ['statut'],
        })
      }
    }
  })

// Schéma pour la modification (avec id, tous les champs optionnels)
export const updateCautionSchema = baseCautionSchema.partial().extend({
  id: z.string().cuid(),
})

// Schéma pour modification avec preprocessing
export const updateCautionServerSchema = updateCautionSchema.extend(preprocessedDateFields)

// Boutons rapides du rapport par banque (DOMAINE.md, « Démarche en attente »)
export const typeDemarcheEnum = z.enum(['PROROGATION', 'MAINLEVEE'])

export const noterDemarcheSchema = z.object({
  id: z.string().cuid(),
  type: typeDemarcheEnum,
  date: z.preprocess(preprocessDate, z.date({ error: 'La date de la démarche est requise' }))
    .refine((d) => d <= new Date(), 'La date de la démarche ne peut pas être dans le futur'),
})

export const nouvelleEcheanceSchema = z.object({
  id: z.string().cuid(),
  dateEcheance: z.preprocess(preprocessDate, z.date({ error: 'La nouvelle échéance est requise' })),
})

// Schéma pour les filtres
export const cautionFiltersSchema = z.object({
  type: typeCautionEnum.optional(),
  statut: statutCautionEnum.optional(),
  niveauAlerte: niveauAlerteEnum.optional(),
  marcheId: z.string().cuid().optional(),
  dateEmissionDebut: z.date().optional(),
  dateEmissionFin: z.date().optional(),
  dateEcheanceDebut: z.date().optional(),
  dateEcheanceFin: z.date().optional(),
  search: z.string().optional(),
  page: z.number().int().positive().optional(),
  limit: z.number().int().positive().max(100).optional(),
})

// ============================================================================
// TYPES INFÉRÉS
// ============================================================================

export type CautionInput = z.infer<typeof cautionSchema>
export type CreateCautionInput = z.infer<typeof createCautionSchema>
export type UpdateCautionInput = z.infer<typeof updateCautionSchema>
export type CautionFiltersInput = z.input<typeof cautionFiltersSchema>
