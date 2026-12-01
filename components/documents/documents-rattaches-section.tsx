'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { DocumentCard } from './document-card'
import { DocumentPreview } from './document-preview'
import { DocumentVersionHistory } from './document-version-history'
import { DocumentUpload } from './document-upload'
import { SuppressionDefinitiveDialog } from './suppression-definitive-dialog'
import { Plus, FileText, Loader2 } from 'lucide-react'
import { getDocumentsByMarche, getDocumentsByOpportunite, getSignedUrlForDocument } from '@/lib/actions/documents'
import type { Document } from '@prisma/client'
import { toast } from '@/lib/utils/toast'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'

type Rattachement = { marcheId: string; opportuniteId?: never } | { opportuniteId: string; marcheId?: never }

/**
 * Documents rattachés à un marché ou à une opportunité (un document n'a jamais les deux, ADR 0002).
 */
export function DocumentsRattachesSection({ rattachement, peutDeposer = true }: { rattachement: Rattachement; peutDeposer?: boolean }) {
  const { marcheId, opportuniteId } = rattachement
  const [documents, setDocuments] = useState<Document[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isUploadOpen, setIsUploadOpen] = useState(false)

  // Preview state
  const [previewDocument, setPreviewDocument] = useState<Document | null>(null)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)

  // Versions state
  const [versionsDocument, setVersionsDocument] = useState<Document | null>(null)
  const [isVersionsOpen, setIsVersionsOpen] = useState(false)

  // Delete state
  const [deleteDocumentId, setDeleteDocumentId] = useState<string | null>(null)

  // Charger les documents
  const loadDocuments = async () => {
    setIsLoading(true)
    try {
      const result = marcheId ? await getDocumentsByMarche(marcheId) : await getDocumentsByOpportunite(opportuniteId!)
      if (result.success) {
        setDocuments(result.data)
      } else {
        toast.error(result.error)
      }
    } catch {
      toast.error('Erreur lors du chargement des documents')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadDocuments()
  }, [marcheId, opportuniteId])

  // Gérer la prévisualisation
  const handlePreview = (document: Document) => {
    setPreviewDocument(document)
    setIsPreviewOpen(true)
  }

  // Gérer le téléchargement
  const handleDownload = async (document: Document) => {
    try {
      const result = await getSignedUrlForDocument(document.id)
      if (result.success) {
        window.open(result.data, '_blank')
        toast.success('Téléchargement lancé')
      } else {
        toast.error(result.error)
      }
    } catch {
      toast.error('Erreur lors du téléchargement')
    }
  }

  // Gérer les versions
  const handleViewVersions = (document: Document) => {
    setVersionsDocument(document)
    setIsVersionsOpen(true)
  }

  // Rafraîchir après upload
  const handleUploadSuccess = () => {
    loadDocuments()
    setIsUploadOpen(false)
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Documents associés
              </CardTitle>
              <CardDescription>
                {documents.length} document{documents.length > 1 ? 's' : ''}
              </CardDescription>
            </div>
            {peutDeposer && <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
              <DialogTrigger asChild>
                <Button className="gap-2">
                  <Plus className="h-4 w-4" />
                  Ajouter un document
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Uploader un document</DialogTitle>
                </DialogHeader>
                <DocumentUpload
                  marcheId={marcheId}
                  opportuniteId={opportuniteId}
                  onSuccess={handleUploadSuccess}
                  onCancel={() => setIsUploadOpen(false)}
                />
              </DialogContent>
            </Dialog>}
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : documents.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground mb-4">
                {marcheId ? 'Aucun document associé à ce marché' : 'Aucun document associé à cette opportunité'}
              </p>
              {peutDeposer && (
                <Button onClick={() => setIsUploadOpen(true)} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Ajouter le premier document
                </Button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {documents.map((document) => (
                <DocumentCard
                  key={document.id}
                  document={document}
                  onPreview={handlePreview}
                  onDownload={handleDownload}
                  onDelete={(doc) => setDeleteDocumentId(doc.id)}
                  onViewVersions={handleViewVersions}
                  compact
                />
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog de prévisualisation */}
      <DocumentPreview
        document={previewDocument}
        open={isPreviewOpen}
        onOpenChange={setIsPreviewOpen}
        onDownload={handleDownload}
      />

      {/* Dialog des versions */}
      <DocumentVersionHistory
        document={versionsDocument}
        open={isVersionsOpen}
        onOpenChange={setIsVersionsOpen}
        onPreview={handlePreview}
        onDownload={handleDownload}
      />

      {/* Suppression définitive (fichier effacé du stockage) */}
      <SuppressionDefinitiveDialog
        documentId={deleteDocumentId}
        onClose={() => setDeleteDocumentId(null)}
        onSupprime={(id) => setDocuments((docs) => docs.filter((d) => d.id !== id))}
      />
    </>
  )
}
