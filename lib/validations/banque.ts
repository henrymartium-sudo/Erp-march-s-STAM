import { z } from 'zod'

const champFacultatif = (max: number, libelle: string) =>
  z
    .string()
    .trim()
    .max(max, `${libelle} ne peut pas dépasser ${max} caractères`)
    .optional()
    .nullable()

export const banqueSchema = z.object({
  nom: z
    .string()
    .trim()
    .min(1, 'Le nom de la banque est requis')
    .max(200, 'Le nom de la banque ne peut pas dépasser 200 caractères'),
  gestionnaireNom: champFacultatif(200, 'Le nom du gestionnaire'),
  gestionnaireTelephone: champFacultatif(50, 'Le téléphone'),
  gestionnaireEmail: z
    .string()
    .trim()
    .email('Adresse e-mail invalide')
    .max(200, 'L\'e-mail ne peut pas dépasser 200 caractères')
    .optional()
    .nullable()
    .or(z.literal('')),
})

export const updateBanqueSchema = banqueSchema.extend({
  id: z.string().cuid('Identifiant de banque invalide'),
})

export type BanqueInput = z.input<typeof banqueSchema>
export type UpdateBanqueInput = z.input<typeof updateBanqueSchema>
