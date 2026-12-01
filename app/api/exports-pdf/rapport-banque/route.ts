import { NextRequest, NextResponse } from 'next/server'
import { exportRapportBanque } from '@/lib/actions/banques'
import { auth } from '@/lib/auth/auth.config'
import { peutVoirParBanque } from '@/lib/cautions/onglets'

export const dynamic = 'force-dynamic'

/**
 * Rapport gestionnaire d'une banque en PDF (ADMIN, AVANCE).
 * GET /api/exports-pdf/rapport-banque?banque=<id>
 */
export async function GET(request: NextRequest) {
  const session = await auth()
  if (!session?.user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })
  if (!peutVoirParBanque(session.user.role)) return NextResponse.json({ error: 'Réservé aux rôles ADMIN et AVANCE' }, { status: 403 })

  const banqueId = request.nextUrl.searchParams.get('banque')
  if (!banqueId) return NextResponse.json({ error: 'Banque manquante' }, { status: 400 })

  const result = await exportRapportBanque(banqueId, 'gestionnaire', 'pdf')
  if (!result.success) return NextResponse.json({ error: result.error }, { status: 500 })

  return new NextResponse(new Uint8Array(result.data.buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${result.data.filename}"`,
      'Cache-Control': 'no-store, max-age=0',
    },
  })
}
